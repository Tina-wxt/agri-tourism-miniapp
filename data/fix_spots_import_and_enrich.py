import json
from pathlib import Path

SRC = Path(__file__).with_name("spots_import.json")
OUT_JSON = Path(__file__).with_name("spots_import_enriched.json")
OUT_JSONL = Path(__file__).with_name("spots_import_enriched.jsonl")


def build_intro(item: dict) -> str:
    name = item.get("name", "该景点")
    town = item.get("town", "普宁市")
    address = item.get("address", "")
    ptype = item.get("type", "")
    open_time = item.get("openTime", "")
    is_free = item.get("isFree", True)

    if "公园" in ptype or "公园" in name:
        scene = "以生态休闲和轻度徒步体验为主，适合亲子与慢游"
    elif any(k in (ptype + name) for k in ["古村", "古镇", "古寨", "府第", "老街"]):
        scene = "以古村肌理和传统民居风貌见长，适合人文摄影与漫步"
    elif any(k in (ptype + name) for k in ["寺", "庙", "宫", "祠", "道观", "佛"]):
        scene = "以宗教人文与在地信俗文化为核心，参观时建议保持安静与礼仪"
    elif any(k in (ptype + name) for k in ["遗址", "文保", "塔", "学宫", "牌坊", "纪念"]):
        scene = "具有较高历史与文化价值，建议结合本地文脉进行深度了解"
    else:
        scene = "兼具地方文化与休闲观光属性，适合安排半日到一日游览"

    fee = "免费开放" if is_free else "可能涉及门票或项目费用，建议提前确认"
    time_tip = f"开放时间参考：{open_time}" if open_time else "开放时间建议以现场公告为准"
    addr_tip = f"位置：{address}。" if address else ""

    return (
        f"{name}位于{town}，{scene}。"
        f"{addr_tip}{time_tip}。{fee}。"
        f"建议优先使用地图导航到达后再步行细逛，避开高温和暴雨时段，文明参观并注意环境保护。"
    )


def normalize_tel(value):
    if isinstance(value, list):
        return ";".join([str(v) for v in value if str(v).strip()])
    return value or ""


def main():
    if not SRC.exists():
        raise FileNotFoundError(f"未找到文件: {SRC}")

    data = json.loads(SRC.read_text(encoding="utf-8"))
    if not isinstance(data, list):
        raise ValueError("spots_import.json 必须是数组格式")

    enriched = []
    for item in data:
        x = dict(item)
        x["tel"] = normalize_tel(x.get("tel"))
        x["intro"] = build_intro(x)

        lng = x.get("longitude")
        lat = x.get("latitude")
        x["location"] = {
            "type": "Point",
            "coordinates": [lng, lat]
        }

        enriched.append(x)

    OUT_JSON.write_text(json.dumps(enriched, ensure_ascii=False, indent=2), encoding="utf-8")

    with OUT_JSONL.open("w", encoding="utf-8") as f:
        for row in enriched:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")

    print(f"已生成: {OUT_JSON}")
    print(f"已生成: {OUT_JSONL}")
    print(f"记录数: {len(enriched)}")


if __name__ == "__main__":
    main()
