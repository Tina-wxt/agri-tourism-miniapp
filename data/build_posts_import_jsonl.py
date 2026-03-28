import json
from pathlib import Path

SRC = Path(__file__).with_name("spots_import_enriched.json")
OUT = Path(__file__).with_name("posts_import_min.jsonl")


def to_line_obj(item: dict) -> dict:
    images = item.get("images") or []
    if not isinstance(images, list):
        images = []

    return {
        "_id": str(item.get("_id") or ""),
        "type": "spot",
        "name": str(item.get("name") or ""),
        "town": str(item.get("town") or ""),
        "address": str(item.get("address") or ""),
        "latitude": float(item.get("latitude") or 0),
        "longitude": float(item.get("longitude") or 0),
        "poiId": str(item.get("poiId") or ""),
        "category": str(item.get("type") or ""),
        "description": str(item.get("description") or ""),
        "intro": str(item.get("intro") or ""),
        "openTime": str(item.get("openTime") or ""),
        "tel": str(item.get("tel") or ""),
        "images": [str(x) for x in images[:4]],
        "cover": str(item.get("cover") or ""),
        "isFree": bool(item.get("isFree", True)),
        "source": str(item.get("source") or "amap_offline_clean"),
        "dataVersion": str(item.get("dataVersion") or ""),
        "isActive": bool(item.get("isActive", True)),
        "createdAt": int(item.get("createdAt") or 0),
        "updatedAt": int(item.get("updatedAt") or 0)
    }


def main() -> None:
    data = json.loads(SRC.read_text(encoding="utf-8"))
    if not isinstance(data, list):
        raise ValueError("spots_import_enriched.json 必须是数组")

    with OUT.open("w", encoding="utf-8") as f:
        for row in data:
            obj = to_line_obj(row)
            f.write(json.dumps(obj, ensure_ascii=False) + "\n")

    print(f"已生成: {OUT}")
    print(f"记录数: {len(data)}")


if __name__ == "__main__":
    main()
