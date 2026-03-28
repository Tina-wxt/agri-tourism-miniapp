import json
import re
from pathlib import Path
from typing import Dict, List
from urllib.parse import urlparse

import requests

BASE_DIR = Path(__file__).parent
SRC_FILE = BASE_DIR / "puning_poi_final_import.json"
OUT_FILE = BASE_DIR / "puning_poi_18town_with_desc.json"
IMAGE_ROOT = BASE_DIR / "poi_images"

TOWNS_18 = [
    "赤岗镇", "大坝镇", "洪阳镇", "南溪镇", "广太镇", "麒麟镇", "南径镇", "占陇镇", "军埠镇",
    "下架山镇", "高埔镇", "云落镇", "大坪镇", "船埔镇", "梅林镇", "里湖镇", "梅塘镇", "普侨镇"
]


def safe_name(name: str) -> str:
    if not name:
        return "unknown"
    name = re.sub(r'[\\/:*?"<>|]+', "_", name)
    name = re.sub(r"\s+", "", name)
    return name[:80]


def ext_from_url(url: str) -> str:
    path = urlparse(url).path.lower()
    if path.endswith(".png"):
        return ".png"
    if path.endswith(".webp"):
        return ".webp"
    return ".jpg"


def build_description(item: Dict, town: str) -> str:
    name = item.get("name", "")
    typ = item.get("type", "")
    address = item.get("address", "")
    open_time = item.get("open_time", "")

    parts = [f"{name}位于普宁市{town}"]
    if address:
        parts.append(f"具体位置在{address}")
    if typ:
        parts.append(f"类型为{typ}，兼具在地文化与休闲观光属性")
    else:
        parts.append("为当地具有代表性的文旅点位，适合打卡与日常游览")

    if open_time:
        parts.append(f"开放时间参考为{open_time}")
    else:
        parts.append("开放时间建议以现场公告为准")

    parts.append("建议出行前结合天气与导航规划路线，文明参观并注意环境保护")
    return "。".join(parts) + "。"


def download_images(item: Dict, town: str, session: requests.Session) -> List[str]:
    photos = item.get("photos") or []
    scenic_name = safe_name(item.get("name", "unknown"))
    town_name = safe_name(town)

    scenic_dir = IMAGE_ROOT / town_name / scenic_name
    scenic_dir.mkdir(parents=True, exist_ok=True)

    saved_paths: List[str] = []

    for idx, p in enumerate(photos[:4], start=1):
        url = p.get("url") if isinstance(p, dict) else None
        if not url:
            continue

        file_name = f"{scenic_name}_{idx:02d}{ext_from_url(url)}"
        file_path = scenic_dir / file_name

        try:
            resp = session.get(url, timeout=20)
            if resp.status_code == 200 and resp.content:
                file_path.write_bytes(resp.content)
                saved_paths.append(str(file_path).replace("\\", "/"))
        except Exception:
            continue

    return saved_paths


def process() -> None:
    if not SRC_FILE.exists():
        raise FileNotFoundError(f"未找到输入文件: {SRC_FILE}")

    data = json.loads(SRC_FILE.read_text(encoding="utf-8"))
    scenic_by_town = data.get("scenic_by_town", {})
    facility_by_town = data.get("facility_by_town", {})

    output = {
        "source": data.get("source", "amap_api"),
        "coord_system": data.get("coord_system", "gcj02"),
        "city": data.get("city", "普宁市"),
        "towns": {},
        "summary": {
            "town_count": 18,
            "scenic_total": 0,
            "facility_total": 0,
            "downloaded_image_total": 0
        }
    }

    IMAGE_ROOT.mkdir(parents=True, exist_ok=True)

    with requests.Session() as session:
        for town in TOWNS_18:
            scenic_items = scenic_by_town.get(town, [])
            facility_items = facility_by_town.get(town, [])

            new_scenic = []
            for item in scenic_items:
                image_paths = download_images(item, town, session)

                new_item = dict(item)
                new_item["description"] = build_description(item, town)
                new_item["image_local_paths"] = image_paths
                new_scenic.append(new_item)

                output["summary"]["downloaded_image_total"] += len(image_paths)

            output["towns"][town] = {
                "scenic": new_scenic,
                "facility": facility_items
            }

            output["summary"]["scenic_total"] += len(new_scenic)
            output["summary"]["facility_total"] += len(facility_items)

    OUT_FILE.write_text(json.dumps(output, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"已生成JSON: {OUT_FILE}")
    print(f"图片目录: {IMAGE_ROOT}")
    print(json.dumps(output["summary"], ensure_ascii=False))


if __name__ == "__main__":
    process()
