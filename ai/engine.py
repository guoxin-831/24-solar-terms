"""Retrieve, generate, review, and publish content backed by verifiable citations."""
import json
import re
import threading
import traceback
import uuid
from concurrent.futures import FIRST_COMPLETED, ThreadPoolExecutor, wait

from .deepseek import DeepSeek, ServiceError
from .knowledge import MISSING, ROOT, Knowledge, digest
from .prompts import CREATE, GENERAL, PROMPTS
from .storage import Storage


class QualityError(ValueError):
    pass


def text_value(value, minimum=1, maximum=2600):
    if not isinstance(value, str) or not minimum <= len(value.strip()) <= maximum:
        raise QualityError("文字缺失或长度越界")
    return value.strip()


def cited_passage(obj, evidence, minimum=2, maximum=2200):
    if not isinstance(obj, dict):
        raise QualityError("段落结构不完整")
    text = text_value(obj.get("text"), minimum, maximum)
    if text == MISSING or not isinstance(obj.get("cites"), list) or not 1 <= len(obj["cites"]) <= 32:
        raise QualityError("段落缺少引文")
    cites = []
    for c in obj["cites"]:
        if not isinstance(c, dict) or not isinstance(c.get("ref"), str):
            raise QualityError("引文编号无效")
        record = evidence.get(c["ref"])
        quote = text_value(c.get("quote"), 2)
        if record is None or quote not in record["text"]:
            raise QualityError("引文须逐字复制该字段的连续原文：" + c["ref"])
        cite = {k:v for k,v in record.items() if k not in ("text", "field", "term", "note")}
        cite["quote"] = quote
        if cite not in cites:
            cites.append(cite)
    return {"text":text, "cites":cites}


def content_package(obj, evidence):
    intro = cited_passage(obj.get("intro"), evidence, 55, 320)
    broadcast = cited_passage(obj.get("broadcast"), evidence, 60, 400)
    if intro["text"] == broadcast["text"]:
        raise QualityError("介绍与口播稿重复")
    questions = obj.get("qa")
    if not isinstance(questions,list) or len(questions) != 3 or not all(isinstance(q,dict) for q in questions):
        raise QualityError("需要三组独立问答")
    qa = [{"question":text_value(q.get("question"), 4, 160), "answer":cited_passage(q.get("answer"), evidence)}
          for q in questions]
    if len({q["question"].strip("？?") for q in qa}) != 3:
        raise QualityError("问题重复")
    return dict(intro=intro, broadcast=broadcast, qa=qa)


def grade(decision):
    scores = {key:decision.get(key) for key in ("faithfulness","relevance","clarity")}
    if not all(type(v) is int and 0 <= v <= 5 for v in scores.values()):
        raise QualityError("复核评分格式有误")
    issues = decision.get("issues")
    if not isinstance(issues,list) or not all(isinstance(i,str) for i in issues):
        raise QualityError("复核意见格式有误")
    passed = scores["faithfulness"] >= 4 and scores["relevance"] >= 4 and scores["clarity"] >= 3
    return dict(passed=passed, scores=scores, issues=issues, citation_check=True)


def model_evidence(records):
    return [{"ref":r["ref"], "name":r["name"], "field":r["label"], "text":r["text"],
             "source":r["source"], **({"note":r["note"]} if r.get("note") else {})} for r in records]


BOOK_PATH = ROOT / "web" / "data" / "book-excerpts.json"
BOOK_CACHE = None


def book_excerpts():
    """《二十四节气百科全书》摘录，只读一次，供问答按节气检索。"""
    global BOOK_CACHE
    if BOOK_CACHE is None:
        try:
            with BOOK_PATH.open(encoding="utf-8") as f:
                BOOK_CACHE = json.load(f)
        except (OSError, ValueError):
            BOOK_CACHE = {"terms": {}, "notes": []}
    return BOOK_CACHE


class Engine:
    def __init__(self, kb=None, db=None, model=None):
        self.kb = kb or Knowledge()
        self.db = db or Storage()
        self.model = model or DeepSeek()
        self.version = digest([self.kb.version, PROMPTS, self.model.model, "review-pipeline-v1"])
        self.user_locks = [threading.Lock() for _ in range(64)]
        self.batch_lock = threading.Lock()

    def user_lock(self, owner):
        return self.user_locks[hash(owner) % len(self.user_locks)]

    def call(self, stage, payload, trace, prompt=None):
        obj, meta = self.model.call(stage, payload, prompt)
        trace.append(meta)
        return obj

    def chat(self, owner, sid, request, question, page_term=None):
        with self.user_lock(owner):
            cached = self.db.replay(owner, sid, request, question)
            if cached is not None:
                return cached
            ctx = self.db.context(owner, sid, question)
            focus, preference, trace = ctx["focus"], None, []
            save = re.fullmatch(r"(?:请|帮我)?记住[：:，,\s]*(.+)", question, re.S)
            if save:
                previous = ctx["preference"]
                preference = (previous + "\n" + save[1].strip()).strip()
                if len(preference) > 600:
                    raise ServiceError("memory_full","个人记忆最多 600 字，可先在页面中编辑。",400)
                answer = dict(text="已记住：" + save[1].strip(), cites=[], kind="memory")
            elif question in ("忘记我的偏好", "清除我的记忆"):
                preference = ""
                answer = dict(text="已清除个人记忆。", cites=[], kind="memory")
            elif question.rstrip("？?。") in ("你记住了什么", "我的偏好是什么", "你记得我的偏好吗"):
                answer = dict(text=ctx["preference"] or "还没有保存个人偏好。", cites=[], kind="memory")
            else:
                answer, focus = self.answer(question, page_term, ctx, trace)
            if trace:
                answer["model"] = trace[-1]["model"]
            self.db.remember(owner, sid, request, question, answer, focus, trace, preference)
            return answer

    def book_material(self, question, page_term):
        """按问题中提到的节气名或当前页面，取书中摘录与解读作为问答知识。"""
        data = book_excerpts()
        terms = data.get("terms") or {}
        picked = []
        page = str(page_term or "").strip()
        if page in terms:
            picked.append(page)
        for tid, item in terms.items():
            name = item.get("name") or ""
            if name and name in question and tid not in picked:
                picked.append(tid)
        material = []
        for tid in picked[:2]:
            item = terms[tid]
            entry = {"term": item.get("name", "")}
            if item.get("explain"):
                entry["explain"] = item["explain"]
            if item.get("climate"):
                entry["climate"] = item["climate"][:2]
            if item.get("proverbs"):
                entry["proverbs"] = item["proverbs"][:3]
            material.append(entry)
        notes = [{"title": n.get("name", ""), "text": n.get("text", "")}
                 for n in (data.get("notes") or [])
                 if (n.get("name") or "") and n["name"] in question][:2]
        if not material and not notes:
            return []
        result = {"terms": material}
        if notes:
            result["notes"] = notes
        return result

    def answer(self, question, page_term, ctx, trace):
        payload = {"question": question, "page_term": page_term, "context": ctx}
        book = self.book_material(question, page_term)
        if book:
            payload["book"] = book
        draft = self.call("general", payload, trace, GENERAL)
        text = draft.get("text") if isinstance(draft, dict) else None
        if not isinstance(text, str) or not text.strip():
            raise ServiceError("model_format", "DeepSeek 未返回可读的回答，请重试。")
        explicit = [tid for tid, name in self.kb.ids.items() if name in question]
        return dict(text=text.strip()[:3200], cites=[], kind="general"), explicit or ctx["focus"]

    def create(self, term_id, kind, note=""):
        """创作台：按节气资料与书中摘录生成指定体裁的成稿。"""
        records = self.kb.retrieve([term_id], [])
        material = [{"field": r["label"], "text": r["text"]} for r in records]
        payload = {
            "term": {"name": self.kb.ids[term_id], "records": material},
            "kind": kind,
            "note": note,
        }
        book = self.book_material("", term_id)
        if book:
            payload["book"] = book
        trace = []
        draft = self.call("general", payload, trace, CREATE)
        text = draft.get("text") if isinstance(draft, dict) else None
        if not isinstance(text, str) or not text.strip():
            raise ServiceError("model_format", "DeepSeek 未返回可读的成稿，请重试。")
        return {
            "text": text.strip()[:4000],
            "term": self.kb.ids[term_id],
            "term_id": term_id,
            "kind": kind,
            "model": trace[-1]["model"] if trace else self.model.model,
        }

    def generate(self, tid):
        records = self.kb.retrieve([tid], [])
        evidence = {r["ref"]:r for r in records}
        material = model_evidence(records)
        task = dict(term=self.kb.ids[tid], evidence=material)
        previous = self.db.library(self.version, tid).get(tid)
        if previous:
            task["previous_edition"] = previous["content"]
            task["feedback"] = previous["evaluation"]["issues"]
        for attempt in range(2):
            trace = []
            try:
                draft = self.call("generate", task, trace)
                content = content_package(draft, evidence)
                review = self.call("review", {"task":"节气内容包","term":self.kb.ids[tid],"draft":draft,
                                             "evidence":material}, trace)
                report = grade(review)
                if review.get("insufficient") is True:
                    report["passed"] = False
            except QualityError as exc:
                report = dict(passed=False, scores={}, issues=[str(exc)], citation_check=False)
                content = None
            report["attempt"] = attempt + 1
            self.db.review(self.version, tid, report, trace, content)
            if report["passed"]:
                return
            task["feedback"] = report["issues"] or ["请逐项对照资料，改善真实性、完整性与口播文体。"]
        raise ServiceError("quality", "本节气两次质检未通过，详见评估记录。", 422)

    def interrupt_old_job(self):
        lease = self.db.acquire_job_file()
        if lease:
            with lease:
                job = self.db.last_job()
                if job and job["state"] == "running":
                    job.update(state="interrupted", current=[])
                    self.db.write_job(job)

    def start_batch(self, ids, regenerate=False):
        if not self.model.ready():
            raise ServiceError("key_missing", "尚未配置 DeepSeek API Key。", 503)
        if not self.batch_lock.acquire(blocking=False):
            raise ServiceError("batch_busy","已有生成任务正在执行。",409)
        lease = None
        try:
            lease = self.db.acquire_job_file()
            if lease is None:
                raise ServiceError("batch_busy","已有生成任务正在执行。",409)
            existing = self.db.library(self.version)
            pending = [tid for tid in ids if regenerate or tid not in existing]
            job = dict(id=uuid.uuid4().hex, state="running" if pending else "complete", total=len(ids),
                       skipped=len(ids)-len(pending), succeeded=[], failures={}, current=[], version=self.version)
            self.db.write_job(job)
            if pending:
                threading.Thread(target=self.run_batch, args=(job.copy(),pending,lease), daemon=True).start()
            else:
                lease.close()
                self.batch_lock.release()
            return job
        except Exception:
            if lease:
                lease.close()
            self.batch_lock.release()
            raise

    def run_batch(self, job, pending, lease):
        try:
            with ThreadPoolExecutor(max_workers=3) as pool:
                active, halted = {}, False
                while active or (pending and not halted):
                    while pending and not halted and len(active) < 3:
                        tid = pending.pop(0)
                        active[pool.submit(self.generate, tid)] = tid
                    job["current"] = list(active.values())
                    self.db.write_job(job)
                    done, _ = wait(active, return_when=FIRST_COMPLETED)
                    for future in done:
                        tid = active.pop(future)
                        try:
                            future.result()
                            job["succeeded"].append(tid)
                        except ServiceError as exc:
                            job["failures"][tid] = exc.message
                            halted = halted or exc.code in ("authentication","permission","balance","key_missing","network","rate_limit","provider")
                        except Exception:
                            job["failures"][tid] = "生成过程异常，请检查服务日志。"
                            traceback.print_exc()
                            halted = True
            job["state"] = "partial" if job["failures"] else "complete"
        except Exception:
            job["state"] = "interrupted"
            traceback.print_exc()
        finally:
            job["current"] = []
            try:
                self.db.write_job(job)
            finally:
                lease.close()
                self.batch_lock.release()
