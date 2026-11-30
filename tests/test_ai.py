import copy
import tempfile
import threading
import unittest
import uuid
from pathlib import Path
from unittest.mock import patch

from ai.catalog import BUNDLE, seed, verify
from ai.deepseek import DeepSeek, ServiceError
from ai.engine import Engine, QualityError, cited_passage
from ai.knowledge import Knowledge, read_json
from ai.storage import Storage


class SolarTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.kb = Knowledge()
        cls.bundle = read_json(BUNDLE)

    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.db = Storage(Path(self.tmp.name) / "test.sqlite")
        self.app = Engine(self.kb,self.db)
        self.sid = self.db.new_session("teacher")

    def test_release_valid_and_portable(self):
        counts = verify(self.bundle,self.app)
        self.assertEqual((counts["terms"],counts["qa"],counts["model_calls"]),(24,72,48))
        seed(self.app)
        seed(self.app)
        self.assertEqual(self.db.library(self.app.version),self.bundle["items"])
        self.assertEqual(len(self.db.review_list(self.app.version)),24)
        with patch.object(self.app.model,"ready",return_value=True), patch.object(self.app.model,"call",side_effect=AssertionError):
            job = self.app.start_batch(list(self.kb.ids))
        self.assertEqual((job["skipped"],job["state"]),(24,"complete"))

    def test_unverifiable_quote_and_cross_term(self):
        sample = self.bundle["items"]["ST01"]["content"]["intro"]
        bad = copy.deepcopy(sample)
        bad["cites"][0]["quote"] = "不在该条目里的引文"
        with self.assertRaises(QualityError):
            cited_passage(bad,self.kb.records)
        with self.assertRaises(QualityError):
            cited_passage(sample,{r["ref"]:r for r in self.kb.retrieve(["ST02"],[])})

    def test_quality_rejection_preserves_published_edition(self):
        seed(self.app)
        before = self.db.library(self.app.version,"ST01")
        with patch.object(self.app.model,"call",return_value=({},{"stage":"generate"})), self.assertRaises(ServiceError) as e:
            self.app.generate("ST01")
        self.assertEqual(e.exception.code,"quality")
        self.assertEqual(before,self.db.library(self.app.version,"ST01"))
        self.assertFalse(self.db.review_list(self.app.version)[0]["report"]["passed"])

    def test_conversation_isolation_and_personal_memory(self):
        with self.assertRaises(ServiceError):
            self.db.history("another person",self.sid)
        question="请记住：我喜欢短句"
        request=uuid.uuid4().hex
        reply=self.app.chat("teacher",self.sid,request,question)
        self.assertEqual(reply,self.app.chat("teacher",self.sid,request,question))
        self.assertEqual(len(self.db.history("teacher",self.sid)),1)
        with self.assertRaises(ServiceError):
            self.app.chat("teacher",self.sid,request,"不同的提问")
        second=self.db.new_session("teacher")
        reopened=Storage(self.db.path)
        self.assertIn("我喜欢短句",reopened.context("teacher",second,"立春")["preference"])
        self.assertEqual(reopened.history("teacher",second),[])
        self.assertEqual(reopened.preference("another person"),"")
        reopened.preference("teacher","")
        self.assertEqual(reopened.context("teacher",self.sid,"立春")["recent"],[])
        self.assertEqual(reopened.preference("teacher"),"")

    def test_bounded_context_and_older_recall(self):
        questions=["立春那场迎春活动","雨水","惊蛰","春分","清明","谷雨","立夏","小满"]
        for q in questions:
            self.db.remember("teacher",self.sid,uuid.uuid4().hex,q,
                             {"text":q,"kind":"answer","cites":[]},["ST01"],[])
        ctx=self.db.context("teacher",self.sid,"提起过的迎春活动呢")
        self.assertEqual(len(ctx["recent"]),5)
        self.assertEqual(ctx["focus"],["ST01"])
        self.assertEqual(ctx["recall"][0]["question"],questions[0])
        self.db.delete_session("teacher",self.sid)
        with self.assertRaises(ServiceError):
            self.db.history("teacher",self.sid)

    def test_provider_failure_distinct_from_no_evidence(self):
        with patch("ai.deepseek.api_key",return_value=""), self.assertRaises(ServiceError) as e:
            DeepSeek().call("route",{})
        self.assertEqual(e.exception.code,"key_missing")
        with patch.object(self.app.model,"call",side_effect=ServiceError("balance","账户余额不足")):
            with self.assertRaises(ServiceError):
                self.app.chat("teacher",self.sid,uuid.uuid4().hex,"冬至的气温？")
        self.assertEqual(self.db.history("teacher",self.sid),[])

    def test_batch_after_interruption(self):
        seed(self.app)
        with self.db.db() as conn:
            conn.execute("DELETE FROM library WHERE term='ST01'")
        stale=dict(id="stale",state="running",current=["ST01"],succeeded=[],failures={})
        self.db.write_job(stale)
        self.app.interrupt_old_job()
        self.assertEqual(self.db.last_job()["state"],"interrupted")
        with patch.object(self.app.model,"ready",return_value=True), patch.object(self.app,"generate") as generate:
            job=self.app.start_batch(list(self.kb.ids))
            self.assertTrue(self.app.batch_lock.acquire(timeout=5))
            self.app.batch_lock.release()
        self.assertEqual(job["skipped"],23)
        generate.assert_called_once_with("ST01")

    def test_concurrent_servers_share_one_job(self):
        second = Engine(self.kb,Storage(self.db.path))
        entered, finish = threading.Event(), threading.Event()
        def hold(_tid):
            entered.set()
            finish.wait(timeout=5)
        with patch.object(self.app.model,"ready",return_value=True), patch.object(second.model,"ready",return_value=True), \
                patch.object(self.app,"generate",side_effect=hold):
            self.app.start_batch(["ST01"])
            try:
                self.assertTrue(entered.wait(3))
                second.interrupt_old_job()
                self.assertEqual(second.db.last_job()["state"],"running")
                with self.assertRaises(ServiceError) as e:
                    second.start_batch(["ST01"])
                self.assertEqual(e.exception.code,"batch_busy")
            finally:
                finish.set()
                self.assertTrue(self.app.batch_lock.acquire(timeout=5))
                self.app.batch_lock.release()


if __name__ == "__main__":
    unittest.main()
