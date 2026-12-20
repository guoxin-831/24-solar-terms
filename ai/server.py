"""Local web and JSON API. Run python -m ai.server --open from the project."""
import argparse
import json
import mimetypes
import re
import secrets
import shutil
import sys
import time
import webbrowser
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import parse_qs, unquote, urlsplit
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


# 天气预报：Open-Meteo 免密钥接口，按坐标缓存十分钟，避免频繁外呼
WEATHER_TTL = 600
WEATHER_CACHE = {}

# 全国天气地图：每省取一个代表城市，一次批量查询当前气温与天气现象
WEATHER_MAP_POINTS = [
    ("北京", "北京", 39.90, 116.41), ("天津", "天津", 39.13, 117.20),
    ("河北", "石家庄", 38.04, 114.51), ("山西", "太原", 37.87, 112.55),
    ("内蒙古", "呼和浩特", 40.84, 111.75), ("辽宁", "沈阳", 41.80, 123.43),
    ("吉林", "长春", 43.82, 125.32), ("黑龙江", "哈尔滨", 45.80, 126.53),
    ("上海", "上海", 31.23, 121.47), ("江苏", "南京", 32.06, 118.80),
    ("浙江", "杭州", 30.27, 120.15), ("安徽", "合肥", 31.82, 117.23),
    ("福建", "福州", 26.08, 119.30), ("江西", "南昌", 28.68, 115.86),
    ("山东", "济南", 36.65, 117.12), ("河南", "郑州", 34.75, 113.63),
    ("湖北", "武汉", 30.60, 114.30), ("湖南", "长沙", 28.23, 112.94),
    ("广东", "广州", 23.13, 113.26), ("广西", "南宁", 22.82, 108.37),
    ("海南", "海口", 20.04, 110.20), ("重庆", "重庆", 29.56, 106.55),
    ("四川", "成都", 30.57, 104.07), ("贵州", "贵阳", 26.65, 106.63),
    ("云南", "昆明", 25.04, 102.71), ("西藏", "拉萨", 29.65, 91.11),
    ("陕西", "西安", 34.34, 108.94), ("甘肃", "兰州", 36.06, 103.83),
    ("青海", "西宁", 36.62, 101.78), ("宁夏", "银川", 38.49, 106.23),
    ("新疆", "乌鲁木齐", 43.82, 87.62), ("台湾", "台北", 25.03, 121.56),
    ("香港", "香港", 22.32, 114.17), ("澳门", "澳门", 22.20, 113.54),
]


def read_weather_map():
    """一次请求取回全国代表城市的当前气温、天气现象与今日高低温。"""
    now = time.time()
    cached = WEATHER_CACHE.get("map")
    if cached and now - cached[0] < WEATHER_TTL:
        return cached[1]
    lats = ",".join(f"{p[2]:.2f}" for p in WEATHER_MAP_POINTS)
    lons = ",".join(f"{p[3]:.2f}" for p in WEATHER_MAP_POINTS)
    url = (
        "https://api.open-meteo.com/v1/forecast"
        f"?latitude={lats}&longitude={lons}"
        "&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m"
        "&daily=temperature_2m_max,temperature_2m_min&forecast_days=1&timezone=Asia%2FShanghai"
    )
    try:
        with urlopen(url, timeout=10) as response:
            raw = json.load(response)
        if isinstance(raw, dict):
            raw = [raw]
        cities = []
        for (province, city, lat, lon), item in zip(WEATHER_MAP_POINTS, raw):
            cur = item.get("current", {})
            daily = item.get("daily", {})
            cities.append({
                "province": province,
                "city": city,
                "lat": lat,
                "lon": lon,
                "temp": cur.get("temperature_2m"),
                "feels": cur.get("apparent_temperature"),
                "humidity": cur.get("relative_humidity_2m"),
                "wind": cur.get("wind_speed_10m"),
                "code": cur.get("weather_code"),
                "max": (daily.get("temperature_2m_max") or [None])[0],
                "min": (daily.get("temperature_2m_min") or [None])[0],
            })
        data = {"cities": cities, "source": "Open-Meteo", "fetched": int(now)}
    except (OSError, ValueError, KeyError, TypeError):
        raise ServiceError("weather", "天气服务暂时不可用，请稍后再试。", 502)
    WEATHER_CACHE["map"] = (now, data)
    return data


def read_weather(lat, lon):
    key = (round(lat, 2), round(lon, 2))
    now = time.time()
    cached = WEATHER_CACHE.get(key)
    if cached and now - cached[0] < WEATHER_TTL:
        return cached[1]
    url = (
        "https://api.open-meteo.com/v1/forecast"
        f"?latitude={lat:.4f}&longitude={lon:.4f}"
        "&current=temperature_2m,relative_humidity_2m,apparent_temperature,"
        "weather_code,wind_speed_10m,is_day"
        "&daily=weather_code,temperature_2m_max,temperature_2m_min"
        "&forecast_days=3&timezone=Asia%2FShanghai"
    )
    try:
        with urlopen(url, timeout=6) as response:
            raw = json.load(response)
        data = {
            "lat": lat,
            "lon": lon,
            "current": {
                "time": raw["current"]["time"],
                "temp": raw["current"]["temperature_2m"],
                "feels": raw["current"]["apparent_temperature"],
                "humidity": raw["current"]["relative_humidity_2m"],
                "wind": raw["current"]["wind_speed_10m"],
                "code": raw["current"]["weather_code"],
                "isDay": bool(raw["current"]["is_day"]),
            },
            "daily": [
                {"date": day, "code": code, "max": high, "min": low}
                for day, code, high, low in zip(
                    raw["daily"]["time"], raw["daily"]["weather_code"],
                    raw["daily"]["temperature_2m_max"], raw["daily"]["temperature_2m_min"])
            ],
            "source": "Open-Meteo",
            "fetched": int(now),
        }
    except (OSError, ValueError, KeyError, TypeError):
        raise ServiceError("weather", "天气服务暂时不可用，请稍后再试。", 502)
    WEATHER_CACHE[key] = (now, data)
    return data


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
            parsed = urlsplit(self.path)
            path = unquote(parsed.path)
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
                data = self.get(path,owner,parsed.query)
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

    def get(self,path,owner,query=""):
        app,db = self.app,self.app.db
        if path == "/api/status":
            return self.status()
        if path == "/api/weather/map":
            return read_weather_map()
        if path == "/api/weather":
            params = parse_qs(query)
            try:
                lat = float(params.get("lat", ["30.27"])[0])
                lon = float(params.get("lon", ["120.15"])[0])
            except ValueError:
                raise ServiceError("invalid_input", "坐标格式无效。", 400)
            if not (-90 <= lat <= 90 and -180 <= lon <= 180):
                raise ServiceError("invalid_input", "坐标超出范围。", 400)
            return read_weather(lat, lon)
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
        if path == "/api/create":
            term = required_string(body, "term", 4)
            if term not in app.kb.ids:
                raise ServiceError("invalid_input", "节气编号无效。", 400)
            kind = required_string(body, "kind", 20)
            if kind not in ("moments", "broadcast", "article", "poster", "poem"):
                raise ServiceError("invalid_input", "创作体裁无效。", 400)
            note = body.get("note", "")
            if not isinstance(note, str) or len(note) > 300:
                raise ServiceError("invalid_input", "补充要求最多 300 字。", 400)
            return app.create(term, kind, note.strip())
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
