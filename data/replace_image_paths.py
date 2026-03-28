import json
from pathlib import Path

SRC = Path(__file__).with_name("puning_poi_18town_with_desc.json")
OUT = Path(__file__).with_name("puning_poi_18town_with_desc_cloud.json")

LOCAL_PREFIX = "data/poi_images/"
CLOUD_PREFIX = "cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/images/poi_images/"


def to_cloud(path: str) -> str:
    norm = path.replace("\\", "/")
    idx = norm.find(LOCAL_PREFIX)
    if idx >= 0:
        return CLOUD_PREFIX + norm[idx + len(LOCAL_PREFIX):]
    if "/poi_images/" in norm:
        return CLOUD_PREFIX + norm.split("/poi_images/", 1)[1]
    return norm


def main() -> None:
    data = json.loads(SRC.read_text(encoding="utf-8"))
    for town in data.get("towns", {}):
        scenic = data["towns"][town].get("scenic", [])
        for item in scenic:
            paths = item.get("image_local_paths", [])
            item["image_local_paths"] = [to_cloud(p) for p in paths]
            # 兼容旧字段，确保最终只保留一个路径字段
            if "image_cloud_paths" in item:
                item.pop("image_cloud_paths", None)
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"已生成: {OUT}")


if __name__ == "__main__":
    main()
