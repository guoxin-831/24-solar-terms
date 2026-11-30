"""Private SQLite storage for conversations, editorial reviews and resumable generation."""
from contextlib import contextmanager
from datetime import datetime, timezone
import errno
import json
import os
import sqlite3
import uuid

from .credentials import state_dir
from .deepseek import ServiceError


def now():
    return datetime.now(timezone.utc).isoformat(timespec="seconds")


def pack(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":"))


class Storage:
    def __init__(self, path=None):
        self.path = path or state_dir() / "solar-terms.sqlite3"
        self.path.parent.mkdir(mode=0o700, exist_ok=True, parents=True)
        with self.db() as db:
            db.executescript("""
                PRAGMA journal_mode=WAL;
                CREATE TABLE IF NOT EXISTS profiles(owner TEXT PRIMARY KEY, preference TEXT NOT NULL DEFAULT '');
                CREATE TABLE IF NOT EXISTS sessions(id TEXT PRIMARY KEY, owner TEXT, created TEXT, focus TEXT DEFAULT '[]');
                CREATE INDEX IF NOT EXISTS owned ON sessions(owner,created);
                CREATE TABLE IF NOT EXISTS turns(seq INTEGER PRIMARY KEY, sid TEXT, request TEXT, question TEXT,
                    answer TEXT, focus TEXT, created TEXT, trace TEXT, UNIQUE(sid,request));
                CREATE INDEX IF NOT EXISTS chronology ON turns(sid,seq);
                CREATE TABLE IF NOT EXISTS reviews(id INTEGER PRIMARY KEY, version TEXT, term TEXT,
                    created TEXT, passed INTEGER, report TEXT, trace TEXT);
                CREATE TABLE IF NOT EXISTS library(version TEXT, term TEXT, created TEXT, record TEXT,
                    review_id INTEGER, PRIMARY KEY(version,term));
                CREATE TABLE IF NOT EXISTS jobs(id TEXT PRIMARY KEY, state TEXT, payload TEXT, updated TEXT);
            """)

    @contextmanager
    def db(self):
        db = sqlite3.connect(self.path, timeout=12, isolation_level="IMMEDIATE")
        db.row_factory = sqlite3.Row
        try:
            with db:
                yield db
        finally:
            db.close()

    def new_session(self, owner):
        sid = uuid.uuid4().hex
        with self.db() as db:
            db.execute("INSERT OR IGNORE INTO profiles(owner) VALUES (?)", (owner,))
            db.execute("INSERT INTO sessions(id,owner,created) VALUES(?,?,?)", (sid, owner, now()))
        return sid

    def owned(self, db, owner, sid):
        session = db.execute("SELECT * FROM sessions WHERE id=? AND owner=?", (sid, owner)).fetchone()
        if session is None:
            raise ServiceError("session_missing", "未找到此对话，请新建对话。", 404)
        return session

    def sessions(self, owner):
        with self.db() as db:
            return [dict(r) for r in db.execute("""SELECT s.id,s.created,
                COALESCE((SELECT substr(question,1,32) FROM turns WHERE sid=s.id ORDER BY seq LIMIT 1),'新对话') AS title
                FROM sessions AS s WHERE owner=? ORDER BY s.rowid DESC LIMIT 100""", (owner,))]

    def preference(self, owner, value=None):
        with self.db() as db:
            if value is not None:
                db.execute("INSERT INTO profiles(owner,preference) VALUES(?,?) ON CONFLICT(owner) DO UPDATE SET preference=excluded.preference",
                           (owner, value))
            row = db.execute("SELECT preference FROM profiles WHERE owner=?", (owner,)).fetchone()
            return row[0] if row else ""

    def history(self, owner, sid):
        with self.db() as db:
            self.owned(db, owner, sid)
            return [{"question": r["question"], "answer": json.loads(r["answer"]), "created": r["created"]}
                    for r in db.execute("SELECT question,answer,created FROM turns WHERE sid=? ORDER BY seq", (sid,))]

    def context(self, owner, sid, question):
        with self.db() as db:
            session = self.owned(db, owner, sid)
            rows = db.execute("""SELECT seq,question,answer,focus FROM turns WHERE sid=?
                AND json_extract(answer,'$.kind')!='memory' ORDER BY seq DESC LIMIT 5""", (sid,)).fetchall()
            older = db.execute("""SELECT seq,question,focus FROM turns WHERE sid=? AND seq<?
                AND json_extract(answer,'$.kind')!='memory' ORDER BY seq DESC""",
                               (sid, rows[-1]["seq"] if rows else 0)).fetchall()
            def grams(s):
                return {s[i:i+2] for i in range(max(1, len(s)-1))}
            tokens = grams(question)
            # Keep a bounded topic summary and retrieve older relevant questions separately.
            ranked = sorted(older, key=lambda r: len(tokens & grams(r["question"])), reverse=True)
            earlier = [{"question":r["question"][:140], "terms":json.loads(r["focus"])} for r in older[:6]]
            recall = []
            for row in ranked[:3]:
                if tokens & grams(row["question"]):
                    data = db.execute("SELECT answer FROM turns WHERE seq=?", (row["seq"],)).fetchone()
                    recall.append({"question":row["question"][:180], "answer":json.loads(data[0])["text"][:220]})
            return {"focus":json.loads(session["focus"]), "recent":[{"question":r["question"][:350],
                    "answer":json.loads(r["answer"])["text"][:500]} for r in reversed(rows)],
                    "earlier_topics":earlier, "recall":recall, "preference":self.preference(owner)}

    def replay(self, owner, sid, request, question):
        with self.db() as db:
            self.owned(db, owner, sid)
            r = db.execute("SELECT question,answer FROM turns WHERE sid=? AND request=?", (sid, request)).fetchone()
            if r and r["question"] != question:
                raise ServiceError("duplicate", "同一请求编号对应了不同问题。", 409)
            return json.loads(r["answer"]) if r else None

    def remember(self, owner, sid, request, question, answer, focus, trace, preference=None):
        with self.db() as db:
            self.owned(db, owner, sid)
            db.execute("INSERT INTO turns(sid,request,question,answer,focus,created,trace) VALUES(?,?,?,?,?,?,?)",
                       (sid, request, question, pack(answer), pack(focus), now(), pack(trace)))
            db.execute("UPDATE sessions SET focus=? WHERE id=?", (pack(focus), sid))
            if preference is not None:
                db.execute("UPDATE profiles SET preference=? WHERE owner=?", (preference, owner))

    def delete_session(self, owner, sid):
        with self.db() as db:
            self.owned(db, owner, sid)
            db.execute("DELETE FROM turns WHERE sid=?", (sid,))
            db.execute("DELETE FROM sessions WHERE id=?", (sid,))

    def review(self, version, term, score, trace, record=None, created=None):
        stamp = created or now()
        with self.db() as db:
            cur = db.execute("INSERT INTO reviews(version,term,created,passed,report,trace) VALUES(?,?,?,?,?,?)",
                             (version,term,stamp,int(score["passed"]),pack(score),pack(trace)))
            if record is not None and score["passed"]:
                db.execute("INSERT OR REPLACE INTO library VALUES(?,?,?,?,?)",
                           (version, term, stamp, pack(record), cur.lastrowid))

    def library(self, version, term=None):
        with self.db() as db:
            rows = db.execute("""SELECT l.term,l.created,l.record,r.report,r.trace FROM library l
                JOIN reviews r ON l.review_id=r.id WHERE l.version=? AND (? IS NULL OR l.term=?) ORDER BY l.term""",
                              (version,term,term))
            return {r["term"]:dict(content=json.loads(r["record"]), created=r["created"],
                     evaluation=json.loads(r["report"]), calls=json.loads(r["trace"])) for r in rows}

    def catalog(self, version):
        with self.db() as db:
            rows = db.execute("""SELECT l.term,l.created,r.report FROM library l JOIN reviews r
                ON l.review_id=r.id WHERE l.version=? ORDER BY l.term""", (version,))
            return {r["term"]:dict(created=r["created"], scores=json.loads(r["report"])["scores"]) for r in rows}

    def review_list(self, version):
        with self.db() as db:
            return [dict(id=r["id"],term=r["term"],created=r["created"],report=json.loads(r["report"]))
                    for r in db.execute("SELECT * FROM reviews WHERE version=? ORDER BY id DESC LIMIT 72", (version,))]

    def write_job(self, job):
        with self.db() as db:
            db.execute("INSERT OR REPLACE INTO jobs VALUES(?,?,?,?)", (job["id"], job["state"], pack(job), now()))

    def acquire_job_file(self):
        """Keep the handle open for the job. A process exit releases the operating-system lock."""
        handle = self.path.with_suffix(".batch.lock").open("a+b")
        try:
            if not handle.tell():
                handle.write(b"0")
                handle.flush()
            handle.seek(0)
            if os.name == "nt":
                import msvcrt
                msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(handle.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
            return handle
        except OSError as exc:
            handle.close()
            if exc.errno in (errno.EACCES, errno.EAGAIN, errno.EDEADLK):
                return None
            raise

    def last_job(self):
        with self.db() as db:
            row = db.execute("SELECT payload FROM jobs ORDER BY updated DESC,rowid DESC LIMIT 1").fetchone()
            return json.loads(row[0]) if row else None
