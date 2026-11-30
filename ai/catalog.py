"""Export and verify the deliverable independently of any particular browser or API key."""
import argparse
import json
import os
from pathlib import Path
from tempfile import NamedTemporaryFile

from .engine import Engine, content_package, grade
from .knowledge import ROOT, digest, read_json
from .prompts import PROMPTS

BUNDLE = ROOT / "ai" / "generated" / "library.json"


def bundle(engine):
    return dict(schema=1, version=engine.version, knowledge=engine.kb.version, model=engine.model.model,
                prompts=digest(PROMPTS), source_pages=engine.kb.source_pages, items=engine.db.library(engine.version))


def verify(data, engine):
    if (data.get("schema") != 1 or data.get("version") != engine.version or data.get("knowledge") != engine.kb.version
            or data.get("prompts") != digest(PROMPTS) or data.get("model") != engine.model.model):
        raise ValueError("生成库与当前知识、Prompt 或模型版本不符")
    if data.get("source_pages") != engine.kb.source_pages:
        raise ValueError("生成库的文章来源访问地址与知识库不符")
    items = data["items"]
    if set(items) != set(engine.kb.ids):
        raise ValueError("生成库尚未覆盖全部 24 个节气")
    passages = references = 0
    ids = set()
    for tid, record in items.items():
        checked = content_package(record["content"],{r["ref"]:r for r in engine.kb.retrieve([tid],[])})
        if checked != record["content"]:
            raise ValueError(tid + "引文的来源或定位与知识库不符")
        review = record["evaluation"]
        result = grade({**review["scores"],"issues":review["issues"]})
        if not (result["passed"] and review["passed"] and review["citation_check"]):
            raise ValueError(tid + "未通过质检")
        calls = record["calls"]
        if [c["stage"] for c in calls] != ["generate","review"]:
            raise ValueError(tid + "缺少独立生成或复核记录")
        for c in calls:
            if not c["model"] or not c["id"] or c["id"] in ids or c["usage"].get("total_tokens",0) <= 0:
                raise ValueError(tid + "模型调用元数据异常")
            ids.add(c["id"])
        parts=[checked["intro"],checked["broadcast"],*(q["answer"] for q in checked["qa"])]
        passages += len(parts)
        references += sum(len(p["cites"]) for p in parts)
    return dict(terms=len(items), intros=len(items), broadcasts=len(items), qa=3*len(items),
                passages=passages, citations=references, model_calls=len(ids))


def seed(engine):
    if not BUNDLE.is_file() or len(engine.db.catalog(engine.version)) == len(engine.kb.ids):
        return
    data = read_json(BUNDLE)
    if data.get("version") != engine.version:
        return
    verify(data,engine)
    existing = engine.db.catalog(engine.version)
    for tid,r in data["items"].items():
        if tid not in existing:
            engine.db.review(engine.version,tid,r["evaluation"],r["calls"],r["content"],created=r["created"])


def main():
    cli=argparse.ArgumentParser()
    cli.add_argument("operation",choices=["audit","export","verify"])
    cli.add_argument("--file",type=Path,default=BUNDLE)
    args=cli.parse_args()
    engine=Engine()
    if args.operation == "audit":
        report=engine.kb.report
    elif args.operation == "verify":
        report=verify(read_json(args.file),engine)
    else:
        data=bundle(engine)
        report=verify(data,engine)
        args.file.parent.mkdir(exist_ok=True,parents=True)
        with NamedTemporaryFile(mode="w",dir=args.file.parent,encoding="utf-8",delete=False) as f:
            json.dump(data,f,ensure_ascii=False,indent=2)
            f.write("\n")
        os.replace(f.name,args.file)
    print(json.dumps(report,ensure_ascii=False,indent=2))


if __name__=="__main__":
    main()
