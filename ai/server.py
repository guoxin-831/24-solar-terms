"""Local web and JSON API. Run python -m ai.server --open from the project."""
import argparse
import json
import mimetypes
import re
import secrets
import shutil
import sys
import webbrowser
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import unquote, urlsplit
from urllib.request import urlopen

from .deepseek import ServiceError
from .engine import Engine
from .knowledge import ROOT
from .prompts import GENERAL, LABELS, PROMPTS
from .storage import pack

WEB = ROOT / "web"
SERVICE = "solar-terms-deepseek"
ID = re.compile("[a-f0-9]{32}")


def required_string(body, key, maximum):
    value = body.get(key)
    if not isinstance(value,str) or not value.strip() or len(value.strip()) > maximum:
        raise ServiceError("invalid_input", "输入为空或超出长度限制。", 400)
    return value.strip()


class Handler(BaseHTTPRequestHandler):
    server_version = "SolarTerms/1"

    @property
    def app(self):
        return self.server.engine

    def do_HEAD(self):
        self.dispatch("HEAD")

    def do_GET(self):
        self.dispatch("GET")

    def do_POST(self):
        self.dispatch("POST")

    def log_message(self, fmt, *args):
        if args and isinstance(args[0], str) and args[0].startswith("GET /api/workbench"):
            return
        super().log_message(fmt,*args)

    def dispatch(self, method):
        self.new_cookie = None
        try:
            port = self.server.server_port
            host = self.headers.get("Host","")
            if host not in (f"127.0.0.1:{port}", f"localhost:{port}"):
                raise ServiceError("host","请从本机启动地址访问。",403)
            path = unquote(urlsplit(self.path).path)
            if path in ("/","/web"):
                self.send_response(302)
                self.send_header("Location","/web/")
                self.end_headers()
                return
            cookie = SimpleCookie()
            cookie.load(self.headers.get("Cookie",""))
            owner = cookie["solar_owner"].value if "solar_owner" in cookie else ""
            if not re.fullmatch("[0-9a-f]{48}", owner):
                owner = secrets.token_hex(24)
                self.new_cookie = owner
            if method == "POST":
                origin = self.headers.get("Origin")
                if origin and origin != "http://" + host:
                    raise ServiceError("origin","请求来源无效。",403)
                if self.headers.get_content_type() != "application/json":
                    raise ServiceError("format","需要 JSON 请求。",415)
                length = int(self.headers.get("Content-Length",0))
                if not 0 < length <= 20000:
                    raise ServiceError("size","请求长度无效。",400)
                body = json.loads(self.rfile.read(length))
                if not isinstance(body,dict):
                    raise ServiceError("format","需要 JSON 对象。",400)
                data = self.post(path,owner,body)
            elif path.startswith("/api/"):
                data = self.get(path,owner)
            elif path.startswith("/web/"):
                self.static(path,method)
                return
            else:
                raise ServiceError("missing","页面不存在。",404)
            self.reply(200,data,method)
        except ServiceError as exc:
            self.reply(exc.status,{"error":exc.code,"message":exc.message},method)
        except (ValueError, UnicodeError):
            self.reply(400,{"error":"invalid","message":"参数格式无效。"},method)
        except (ConnectionError, BrokenPipeError):
            pass
        except Exception:
            import traceback
            traceback.print_exc()
            self.reply(500,{"error":"internal","message":"本地服务异常，请查看服务日志。"},method)

    def headers_for(self, status, mime, size):
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(size))
        self.send_header("Cache-Control", "no-cache" if mime.startswith(("image/","text/css","text/javascript")) else "no-store")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Referrer-Policy","no-referrer")
        if self.new_cookie:
            self.send_header("Set-Cookie", f"solar_owner={self.new_cookie}; Path=/; HttpOnly; SameSite=Strict; Max-Age=31536000")
        self.end_headers()

    def reply(self,status,data,method):
        raw = pack(data).encode()
        self.headers_for(status,"application/json; charset=utf-8",len(raw))
        if method != "HEAD":
            self.wfile.write(raw)

    def static(self,path,method):
        file = (WEB / (path[5:] or "index.html")).resolve()
        if not file.is_relative_to(WEB) or not file.is_file():
            raise ServiceError("missing","页面不存在。",404)
        mime = {".js":"text/javascript",".css":"text/css",".html":"text/html",".json":"application/json"}.get(
            file.suffix, mimetypes.guess_type(file.name)[0] or "application/octet-stream")
        if mime.startswith("text/"):
            mime += "; charset=utf-8"
        self.headers_for(200,mime,file.stat().st_size)
        if method != "HEAD":
            with file.open("rb") as f:
                shutil.copyfileobj(f,self.wfile)

    def status(self):
        return dict(service=SERVICE, model=self.app.model.model, configured=self.app.model.ready(),
                    version=self.app.version, knowledge=self.app.kb.version)

    def get(self,path,owner):
        app,db = self.app,self.app.db
        if path == "/api/status":
            return self.status()
        if path == "/api/knowledge/terms":
            return app.kb.terms
        if path == "/api/knowledge/graph":
            return app.kb.graph
        if path == "/api/knowledge/audit":
            return app.kb.report
        if path.startswith("/api/knowledge/evidence/"):
            record = app.kb.records.get(path.rsplit("/",1)[1])
            if record:
                page = record.get("url") or record.get("related_url")
                return dict(**record, access_url=app.kb.source_pages.get(page,page))
        if path == "/api/prompts":
            return [{"stage":s, "label":LABELS[s], "template":p} for s,p in PROMPTS.items()] + \
                   [{"stage":"general", "label":LABELS["general"], "template":GENERAL}]
        if path == "/api/workbench":
            return dict(status=self.status(), audit=app.kb.report, catalog=db.catalog(app.version),
                        reviews=db.review_list(app.version), job=db.last_job())
        if path == "/api/library":
            from .catalog import bundle
            return bundle(app)
        if path.startswith("/api/library/"):
            tid=path.rsplit("/",1)[1]
            if tid in app.kb.ids:
                return {"item":db.library(app.version,tid).get(tid)}
        if path == "/api/sessions":
            return dict(sessions=db.sessions(owner), preference=db.preference(owner))
        if path.startswith("/api/sessions/"):
            return {"turns":db.history(owner,path.rsplit("/",1)[1])}
        raise ServiceError("missing","接口不存在。",404)

    def post(self,path,owner,body):
        app,db = self.app,self.app.db
        if path == "/api/sessions":
            return {"id":db.new_session(owner)}
        if path == "/api/memory":
            value = body.get("preference")
            if not isinstance(value,str) or len(value) > 600:
                raise ServiceError("invalid_input","个人偏好最多 600 字。",400)
            with app.user_lock(owner):
                return {"preference":db.preference(owner,value.strip())}
        if path == "/api/sessions/delete":
            with app.user_lock(owner):
                db.delete_session(owner,required_string(body,"session",32))
            return {"deleted":True}
        if path == "/api/chat":
            nonce = required_string(body,"request",36)
            if not ID.fullmatch(nonce.replace("-","")):
                raise ServiceError("invalid_input","请求编号无效。",400)
            term = body.get("term")
            if term is not None and (not isinstance(term,str) or term not in app.kb.ids):
                raise ServiceError("invalid_input","节气编号无效。",400)
            return app.chat(owner,required_string(body,"session",32),nonce,required_string(body,"question",1400),term)
        if path == "/api/batch":
            ids = body.get("terms",list(app.kb.ids))
            if not isinstance(ids,list) or not ids or len(ids)>24 or not all(isinstance(t,str) and t in app.kb.ids for t in ids):
                raise ServiceError("invalid_input","节气编号无效。",400)
            regenerate = body.get("regenerate",False)
            if type(regenerate) is not bool:
                raise ServiceError("invalid_input","生成模式无效。",400)
            return app.start_batch(list(dict.fromkeys(ids)),regenerate)
        raise ServiceError("missing","接口不存在。",404)


def serve(port, open_browser):
    url = f"http://127.0.0.1:{port}"
    try:
        server = ThreadingHTTPServer(("127.0.0.1",port),Handler)
    except OSError:
        try:
            with urlopen(url+"/api/status",timeout=2) as response:
                if json.load(response).get("service") == SERVICE:
                    if open_browser:
                        webbrowser.open(url+"/web/")
                    print("本地服务已启动",url+"/web/")
                    return
        except (OSError,ValueError):
            pass
        sys.exit(f"端口 {port} 已被其他服务占用，可运行 python -m ai.server --port 8001 --open")
    with server:
        from .catalog import seed
        server.engine = Engine()
        seed(server.engine)
        server.engine.interrupt_old_job()
        print("节气网站",url+"/web/",flush=True)
        if open_browser:
            webbrowser.open(url+"/web/")
        server.serve_forever()


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--port",type=int,default=8000)
    parser.add_argument("--open",action="store_true")
    args=parser.parse_args()
    serve(args.port,args.open)
