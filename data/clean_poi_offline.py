import json
from pathlib import Path

SOURCE = Path(__file__).with_name("puning_poi_grouped_filtered.json")
TARGET = Path(__file__).with_name("puning_poi_offline_clean.json")

SCENIC_BLACKLIST = [
    "有限公司", "公司", "工厂", "工业园", "快递", "宾馆", "酒店", "民宿", "饭店", "餐厅", "商店", "超市", "药店",
    "银行", "学校", "小学", "中学", "幼儿园", "医院", "诊所", "卫生院", "派出所", "加油站", "汽修", "充电站", "维修", "物流", "批发",
    "文化室", "教学", "武道馆", "健身房", "彩票站", "营业厅", "银行网点"
]

FACILITY_KEYWORDS = ["停车场", "厕所", "卫生间", "公共厕所", "洗手间", "游客中心", "服务点"]

MAX_SCENIC_PER_TOWN = 20
MAX_PHOTOS_PER_POI = 4


def hit_blacklist(text: str) -> bool:
    if not text:
        return False
    return any(w in text for w in SCENIC_BLACKLIST)


def scenic_keep(poi: dict) -> bool:
    name = poi.get("name", "")
    if not name:
        return False
    address = poi.get("address", "")
    ptype = poi.get("type", "")
    if hit_blacklist(name) or hit_blacklist(address) or hit_blacklist(ptype):
        return False
    return True


def facility_keep(poi: dict) -> bool:
    text = f"{poi.get('name','')}{poi.get('address','')}{poi.get('type','')}"
    return any(k in text for k in FACILITY_KEYWORDS)


def trim_photos(poi: dict) -> dict:
    photos = poi.get("photos") or []
    poi["photos"] = photos[:MAX_PHOTOS_PER_POI]
    return poi


def main() -> None:
    data = json.loads(SOURCE.read_text(encoding="utf-8"))
    scenic_by_town = data.get("scenic_by_town", {})
    facility_by_town = data.get("facility_by_town", {})

    scenic_out = {}
    for town, items in scenic_by_town.items():
        filtered = [trim_photos(p) for p in items if scenic_keep(p)]
        scenic_out[town] = filtered[:MAX_SCENIC_PER_TOWN]

    facility_out = {}
    for town, items in facility_by_town.items():
        filtered = [trim_photos(p) for p in items if facility_keep(p)]
        facility_out[town] = filtered

    output = {
        "source": data.get("source"),
        "coord_system": data.get("coord_system"),
        "city": data.get("city"),
        "generated_at": data.get("generated_at"),
        "cleaned_at": __import__("time").strftime("%Y-%m-%d %H:%M:%S"),
        "config": {
            "max_scenic_per_town": MAX_SCENIC_PER_TOWN,
            "max_photos_per_poi": MAX_PHOTOS_PER_POI,
        },
        "scenic_by_town": scenic_out,
        "facility_by_town": facility_out,
        "summary": {
            "scenic_total": sum(len(v) for v in scenic_out.values()),
            "facility_total": sum(len(v) for v in facility_out.values()),
        },
    }

    TARGET.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"已生成: {TARGET}")
    print(f"景点总数: {output['summary']['scenic_total']} | 配套总数: {output['summary']['facility_total']}")


if __name__ == "__main__":
    main()
