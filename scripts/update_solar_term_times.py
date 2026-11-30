"""Update the local UTC+08:00 timetable from the Hong Kong Observatory's annual XML."""
import argparse
import json
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from pathlib import Path
from tempfile import NamedTemporaryFile
from urllib.error import URLError
from urllib.request import urlopen


SOURCE = "https://www.hko.gov.hk/en/gts/astronomy/"
OUTPUT = Path(__file__).resolve().parents[1] / "web" / "data" / "solar-term-times.json"
BEIJING = timezone(timedelta(hours=8))
# HKO labels its XML rows in Gregorian order, beginning with Moderate Cold in January.
NAMES = "小寒 大寒 立春 雨水 惊蛰 春分 清明 谷雨 立夏 小满 芒种 夏至 小暑 大暑 立秋 处暑 白露 秋分 寒露 霜降 立冬 小雪 大雪 冬至".split()


def read_year(year):
    url = f"{SOURCE}data/files/24SolarTerms_{year}.xml"
    try:
        with urlopen(url, timeout=15) as response:
            root = ET.fromstring(response.read())
    except (URLError, TimeoutError, ET.ParseError) as exc:
        raise ValueError(f"无法读取 {year} 年节气表（{url}）: {exc}") from exc
    rows = root.findall("Data")
    if root.tag != f"SolarTerms_{year}" or len(rows) != len(NAMES):
        raise ValueError(f"{year} 年节气表不完整：{url}")

    times = {}
    previous = None
    for index, (name, row) in enumerate(zip(NAMES, rows)):
        stamp = f"{year}-{row.findtext('M')}-{row.findtext('D')} {row.findtext('hm')}"
        start = datetime.strptime(stamp, "%Y-%m-%d %H:%M").replace(tzinfo=BEIJING)
        if start.month != index // 2 + 1 or (previous and start <= previous):
            raise ValueError(f"{year} 年{name}的日期或次序异常")
        times[name] = start.isoformat(timespec="minutes")
        previous = start
    return times


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("first_year", type=int)
    parser.add_argument("last_year", type=int, nargs="?")
    args = parser.parse_args()
    end = args.last_year if args.last_year is not None else args.first_year
    if not 2 <= args.first_year <= end <= 9998:
        parser.error("需提供有效的起止年份")

    calendar = json.loads(OUTPUT.read_text(encoding="utf-8")) if OUTPUT.exists() else {"years": {}}
    existing = calendar["years"]
    first = min([args.first_year, *map(int, existing)])
    last = max([end, *map(int, existing)])
    try:
        if str(first) not in existing:
            calendar["precedingWinterSolstice"] = read_year(first - 1)["冬至"]
        # Fetch requested years and fill gaps, retaining previously published historical data.
        updated = {}
        for y in range(first, last + 1):
            key = str(y)
            if args.first_year <= y <= end or key not in existing:
                updated[key] = read_year(y)
            else:
                updated[key] = existing[key]
        calendar["years"] = updated
    except ValueError as exc:
        parser.exit(1, str(exc) + "\n")
    calendar["source"] = SOURCE + "Solar_Term.htm"
    # Publish only after every requested year's 24 entries have been checked.
    with NamedTemporaryFile(dir=OUTPUT.parent, mode="w", encoding="utf-8", newline="\n", delete=False) as tmp:
        json.dump(calendar, tmp, indent=2, ensure_ascii=False)
        tmp.write("\n")
    Path(tmp.name).replace(OUTPUT)
    print(f"{first}–{last} · {len(calendar['years']) * 24} 个交节时刻")


if __name__ == "__main__":
    main()
