"""Load the final editorial delivery, audit its provenance, and index approved supplements."""
import csv
import hashlib
import json
import re
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DELIVERY = ROOT / "二十四节气智能体_数据与知识交付" / "02_知识工程师最终交付"
NAMES = "立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至 小寒 大寒".split()
FIELDS = {"term_rule": "交节规则", "climate": "气候", "phenology": "三候", "custom": "习俗",
          "food": "食俗", "poem": "诗词", "region": "地域"}
MISSING = "资料未覆盖"


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def digest(data):
    return hashlib.sha256(json.dumps(data, ensure_ascii=False, sort_keys=True).encode()).hexdigest()


class Knowledge:
    def __init__(self):
        table = DELIVERY / "data" / "solar_terms.json"
        self.terms = read_json(table)
        self.graph = read_json(DELIVERY / "kg" / "relations.json")
        self.ids = {f"ST{i:02}": name for i, name in enumerate(NAMES, 1)}
        self.errors = []
        self.check([r["name"] for r in self.terms] == NAMES, "节气名称或次序异常")
        with table.with_suffix(".csv").open(encoding="utf-8-sig", newline="") as f:
            self.check(list(csv.DictReader(f)) == self.terms, "CSV 与 JSON 内容不同")
        raw = table.read_bytes().replace(b"\r\n", b"\n")
        self.check(self.graph["source_sha256"] in {
            hashlib.sha256(raw).hexdigest(), hashlib.sha256(raw.replace(b"\n", b"\r\n")).hexdigest()
        }, "图谱的来源指纹与正式总表不符")
        original_counts = self.graph_counts()
        self.audit_graph()
        self.supplements = {}
        self.add_poems(read_json(ROOT / "ai" / "poems.json"))
        self.records = {}
        self.coverage = []
        for index, row in enumerate(self.terms):
            tid = f"ST{index + 1:02}"
            name = row["name"]
            rule = re.fullmatch(r"太阳黄经 (\d+)°；公历 (\d+) 月 (\d+)[—–-](\d+) 日", row["term_rule"])
            self.check(bool(rule) and int(rule[1]) == (315 + 15 * index) % 360
                       and 1 <= int(rule[2]) <= 12 and 1 <= int(rule[3]) <= int(rule[4]) <= 31,
                       name + "交节规则异常")
            source, url = row["sources"].split("；")[0].rsplit(" ", 1)
            self.check(url.startswith("https://"), name + "缺少来源链接")
            for field, label in FIELDS.items():
                value = row[field]
                valid = value and not any(s in value for s in ("未收录", "篇名待补", "未见记载", MISSING))
                self.check(bool(valid), name + label + "缺项")
                if not valid:
                    continue
                ref = tid + "." + field
                rec = dict(ref=ref, term=tid, name=name, field=field, label=label,
                           text=value, source=source, url=url)
                if field in ("phenology", "term_rule"):
                    prefix = "三候据" if field == "phenology" else "交节时刻据"
                    book = next((s[len(prefix):] for s in row["sources"].split("；") if s.startswith(prefix)), "")
                    self.check(bool(book), name + label + "缺少书目")
                    rec.update(source=book, url=None, related_source=source, related_url=url)
                if field == "poem" and tid in self.supplements:
                    rec.update(self.supplements[tid])
                self.records[ref] = rec
            self.coverage.append({"id": tid, "name": name, "fields": [f for f in FIELDS if tid+"."+f in self.records],
                                  "poem_supplement": tid in self.supplements})
        self.audit_graph()
        self.version = digest([self.records, self.graph["relations"]])
        # Alternate addresses for the same published articles. Original provenance stays in each record.
        self.source_pages = read_json(ROOT / "ai" / "source_pages.json")
        original_pages = {row["sources"].split("；")[0].rsplit(" ",1)[1] for row in self.terms}
        self.check(set(self.source_pages) <= original_pages and all(
            url.startswith("https://www.ihchina.cn/Article/Index/detail?id=") for url in self.source_pages.values()),
            "来源访问地址与正式节气表不符")
        self.graph["source_pages"] = self.source_pages
        self.report = {"valid": not self.errors, "version": self.version, "terms": len(self.terms),
                       "field_names": FIELDS, "field_records": len(self.records), "original": original_counts,
                       "graph": self.graph_counts(), "poems_supplemented": len(self.supplements),
                       "coverage": self.coverage, "errors": self.errors, "alternate_page_count": len(self.source_pages),
                       "limits": "交节为常年公历日期范围。资料涉及的地域是举例，未建立逐年天文时刻、各地逐日天气或全国逐省民俗库。"}
        if self.errors:
            raise ValueError("知识库核验失败：" + "、".join(dict.fromkeys(self.errors)))

    def check(self, ok, error):
        if not ok:
            self.errors.append(error)

    def graph_counts(self):
        return {"nodes": len(self.graph["nodes"]), "relations": len(self.graph["relations"]),
                "types": dict(Counter(r["type"] for r in self.graph["relations"]))}

    def audit_graph(self):
        nodes = {n["id"]: n for n in self.graph["nodes"]}
        edges = self.graph["relations"]
        self.check(len(nodes) == len(self.graph["nodes"]) and len({r["id"] for r in edges}) == len(edges),
                   "图谱有重复标识")
        by_name = {r["name"]: r for r in self.terms}
        for edge in edges:
            start = nodes.get(edge["from"], {})
            end = nodes.get(edge["to"], {})
            row = by_name.get(start.get("name"), {})
            field = edge["source_field"]
            self.check(start.get("type") == "solar_term" and end.get("type") == field
                       and edge["type"] == "has_" + field and row.get("name") == edge["source_record"]
                       and bool(edge["source_value"]) and edge["source_value"] in row.get(field, "")
                       and edge["source_url"] in row.get("sources", ""), edge["id"] + "出处或关联无效")
        for i, (tid, name) in enumerate(self.ids.items()):
            node = nodes.get(tid, {})
            self.check(node.get("name") == name and node.get("season") == "春夏秋冬"[i//6], name + "季节错误")
            ph = sorted((r for r in edges if r["from"] == tid and r["type"] == "has_phenology"),
                        key=lambda r: r.get("order", 0))
            self.check([r["order"] for r in ph] == [1, 2, 3] and
                       [r["source_value"] for r in ph] == by_name.get(name, {}).get("phenology", "").split("；"),
                       name + "三候不完整")

    def add_poems(self, index):
        for entry in index["poems"]:
            i = NAMES.index(entry["term"])
            tid = f"ST{i+1:02}"
            row = self.terms[i]
            self.check(row["poem"] == "未收录" or "篇名待补" in row["poem"], "补录覆盖已有完整条目")
            info = index["heritage"]
            source, url = entry.get("source", info["title"]), entry.get("url", info["url"])
            note = entry.get("note", "")
            if "series" in entry:
                series = index["series"]
                author = series["author"]
                title = "咏廿四气诗·" + entry["series"]
                source, url = series["title"], "https://www.shicile.com/detail/" + entry["page"]
                note = series["note"]
                row["sources"] += "；敦煌研究院藏经洞写本目录 " + series["manuscript"]
            else:
                author, title = entry["author"], entry["title"]
            name = author + "《" + title + "》"
            value = name + "：" + entry["quote"]
            row.update(poem=value, poem_note=note)
            row["sources"] += "；" + source + " " + url
            self.supplements[tid] = dict(source=source, url=url, note=note)
            poem_id = "POEM_SUP_" + tid
            self.graph["nodes"].append(dict(id=poem_id, type="poem", name=name, quote=entry["quote"]))
            self.graph["relations"].append(dict(id="SUP_"+tid, type="has_poem", to=poem_id,
                source_record=row["name"], source_field="poem", source_value=value, source_url=url,
                source_scope="editorial_supplement", display_text=value, **{"from": tid}))

    def retrieve(self, ids, fields):
        selected = set(ids)
        topics = set(fields) or set(FIELDS)
        return [r for r in self.records.values() if r["term"] in selected and r["field"] in topics]

    def entity_matches(self, question):
        nodes = {n["id"]: n["name"] for n in self.graph["nodes"] if n["type"] != "solar_term"}
        return sorted({r["from"] for r in self.graph["relations"] if len(nodes[r["to"]]) >= 2
                       and nodes[r["to"]] in question})
