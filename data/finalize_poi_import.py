import json
import re
from pathlib import Path
from datetime import datetime

SRC = Path(__file__).with_name("puning_poi_offline_clean.json")
OUT = Path(__file__).with_name("puning_poi_final_import.json")
REPORT = Path(__file__).with_name("puning_poi_final_report.json")

PREFERRED_NAMES = {
    "赤岗山文化公园", "仙洞村生态公园", "五福屿党建公园",
    "云石岩", "白坑湖", "五福堂",
    "德安里", "普宁学宫", "培风塔", "普宁城隍庙", "文昌阁",
    "南溪古镇", "大港码头", "南岩古寺", "下尾王节孝坊", "十里桃花农业生态园",
    "虎头埔古窑遗址", "湖山古寺", "五龙宫",
    "樟岗岩", "鹭鸶岭伯公", "赖氏家庙",
    "朝阳石", "杨氏祖祠", "狮山文化公园",
    "朴兜文化公园", "交丙坛村红色旧址", "占陇东厝古村",
    "大长陇陈氏萃涣堂", "军老村水塔",
    "双髻峰", "珍珠娘庙", "百吉岭村",
    "七星洞天", "龙堀梅园", "山下村殿羽田青梅示范园",
    "百二坵田藏莲寺", "云落单丛茶园", "中央山生态旅游区",
    "善德梅海", "龙坑红色革命文化旅游景区", "燕南非茶园", "高塘凹水库",
    "吉告村老仙洞梅海", "中林净苑", "梅田水库", "船埔革命烈士纪念碑",
    "盘龙阁", "大高田梅园",
    "里湖关帝庙", "下营古寨", "里湖文化广场",
    "白水岩", "浴龙岩", "梅峰公学旧址", "长美村",
    "麒麟山风景区", "普侨茶场观光园", "侨文化展示馆"
}

BLACKLIST_RE = re.compile(r"(武道馆|小学|中学|幼儿园|医院|诊所|有限公司|工业园|加油站|银行|营业厅|文化室)")


def likely_preferred(name: str) -> bool:
    if name in PREFERRED_NAMES:
        return True
    for p in PREFERRED_NAMES:
        if p in name or name in p:
            return True
    return False


def scenic_score(item: dict) -> int:
    name = item.get("name", "")
    typ = item.get("type", "")
    score = 0
    if likely_preferred(name):
        score += 100
    if any(k in typ for k in ["风景名胜", "公园", "文物", "博物馆", "寺庙", "旅游景点"]):
        score += 30
    if item.get("open_time"):
        score += 8
    score += min(len(item.get("photos", []) or []), 4) * 2
    if BLACKLIST_RE.search(name):
        score -= 60
    return score


def norm_name(name: str) -> str:
    return re.sub(r"[（(].*?[）)]", "", name).replace("·", "").replace("-", "").strip()


def coord_ok(lng, lat):
    if lng is None or lat is None:
        return False
    return 115.6 <= lng <= 116.6 and 22.9 <= lat <= 23.8


def main():
    data = json.loads(SRC.read_text(encoding="utf-8"))
    scenic = data.get("scenic_by_town", {})
    facility = data.get("facility_by_town", {})

    final_scenic = {}
    anomalies = []

    for town, items in scenic.items():
        dedup = {}
        for it in items:
            n = norm_name(it.get("name", ""))
            if not n:
                continue
            if BLACKLIST_RE.search(it.get("name", "")):
                continue
            old = dedup.get(n)
            if old is None or scenic_score(it) > scenic_score(old):
                dedup[n] = it

        kept = sorted(dedup.values(), key=scenic_score, reverse=True)[:20]
        out_items = []
        for it in kept:
            it = dict(it)
            it["photos"] = (it.get("photos") or [])[:4]
            it["name_match_preferred"] = likely_preferred(it.get("name", ""))
            if not coord_ok(it.get("longitude"), it.get("latitude")):
                anomalies.append({"town": town, "name": it.get("name"), "reason": "坐标疑似越界", "lng": it.get("longitude"), "lat": it.get("latitude")})
            out_items.append(it)
        final_scenic[town] = out_items

    final_facility = {}
    for town, items in facility.items():
        arr = []
        seen = set()
        for it in items:
            text = f"{it.get('name','')}{it.get('type','')}"
            if not any(k in text for k in ["停车场", "厕所", "卫生间", "公共厕所", "洗手间", "游客中心", "服务点"]):
                continue
            key = (norm_name(it.get("name", "")), it.get("longitude"), it.get("latitude"))
            if key in seen:
                continue
            seen.add(key)
            x = dict(it)
            x["photos"] = (x.get("photos") or [])[:4]
            arr.append(x)
        final_facility[town] = arr

    output = {
        "source": data.get("source", "amap_api"),
        "coord_system": data.get("coord_system", "gcj02"),
        "city": data.get("city", "普宁市"),
        "generated_at": datetime.now().strftime("%Y-%m-%d %H:%M:%S"),
        "scenic_by_town": final_scenic,
        "facility_by_town": final_facility,
        "summary": {
            "scenic_total": sum(len(v) for v in final_scenic.values()),
            "facility_total": sum(len(v) for v in final_facility.values()),
            "towns": len(final_scenic),
            "coord_anomaly_count": len(anomalies)
        }
    }

    report = {
        "summary": output["summary"],
        "coord_anomalies": anomalies[:200]
    }

    OUT.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")
    REPORT.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"已生成: {OUT}")
    print(f"已生成: {REPORT}")
    print(json.dumps(output["summary"], ensure_ascii=False))


if __name__ == "__main__":
    main()
