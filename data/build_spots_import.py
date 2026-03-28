import json
import time
import uuid
from pathlib import Path

SRC = Path(__file__).with_name("puning_poi_18town_with_desc_cloud.json")
OUT = Path(__file__).with_name("spots_import.json")

DATA_VERSION = time.strftime("%Y-%m-%d") + "-v1"


def normalize_images(paths):
    arr = paths or []
    return [p for p in arr if isinstance(p, str) and p.strip()][:4]


def infer_free(open_time: str, fee_text: str = "") -> bool:
    text = f"{open_time or ''} {fee_text or ''}"
    if "免费" in text:
        return True
    if "收费" in text or "¥" in text:
        return False
    return True


def build_record(town: str, item: dict) -> dict:
    images = normalize_images(item.get("image_local_paths"))
    open_time = item.get("open_time") or ""
    fee_text = item.get("feeText") or ""

    return {
        "_id": f"spot_{uuid.uuid4().hex[:24]}",
        "name": item.get("name") or "",
        "town": town,
        "address": item.get("address") or "",
        "latitude": item.get("latitude"),
        "longitude": item.get("longitude"),
        "location": {
            "type": "Point",
            "coordinates": [item.get("longitude"), item.get("latitude")]
        },
        "type": item.get("type") or "",
        "typecode": item.get("typecode") or "",
        "poiId": item.get("poi_id") or "",
        "description": item.get("description") or "",
        "openTime": open_time,
        "tel": item.get("tel") or "",
        "images": images,
        "cover": images[0] if images else "",
        "isFree": infer_free(open_time, fee_text),
        "nameMatchPreferred": bool(item.get("name_match_preferred")),
        "source": "amap_offline_clean",
        "dataVersion": DATA_VERSION,
        "isActive": True,
        "createdAt": int(time.time() * 1000),
        "updatedAt": int(time.time() * 1000)
    }


def main():
    data = json.loads(SRC.read_text(encoding="utf-8"))
    towns = data.get("towns", {})

    records = []
    for town, group in towns.items():
        scenic = group.get("scenic", [])
        for item in scenic:
            records.append(build_record(town, item))

    OUT.write_text(json.dumps(records, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"已生成: {OUT}")
    print(f"可导入记录数: {len(records)}")


if __name__ == "__main__":
    main()
