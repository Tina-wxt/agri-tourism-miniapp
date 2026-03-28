import json
import os
import time
from dataclasses import dataclass
from typing import Dict, List, Optional, Set, Tuple

import requests
from requests.exceptions import RequestException

AMAP_KEY = os.getenv("AMAP_KEY")
if not AMAP_KEY:
    raise SystemExit("缺少环境变量 AMAP_KEY，请先设置后再运行。")

AMAP_BASE = "https://restapi.amap.com/v3"
CITY = "普宁市"
PROVINCE = "广东省"
PREFECTURE = "揭阳市"

FAST_MODE = os.getenv("FAST_MODE", "1") == "1"
MAX_PAGES = int(os.getenv("MAX_PAGES", "2"))
SLEEP_SECONDS = float(os.getenv("SLEEP_SECONDS", "0.15"))
MAX_SCENIC_PER_TOWN = int(os.getenv("MAX_SCENIC_PER_TOWN", "20"))
MAX_PHOTOS_PER_POI = 4
OFFLINE_INPUT = os.getenv("OFFLINE_INPUT", "")

TOWNS = [
    "赤岗镇", "大坝镇", "洪阳镇", "南溪镇", "广太镇", "麒麟镇", "南径镇", "占陇镇", "军埠镇",
    "下架山镇", "高埔镇", "云落镇", "大坪镇", "船埔镇", "梅林镇", "里湖镇", "梅塘镇", "普侨镇"
]

SCENIC_KEYWORDS = [
    "景区", "景点", "公园", "古村", "古寨", "古寺", "寺庙", "宗祠", "纪念馆", "纪念碑",
    "遗址", "博物馆", "文化广场", "森林公园", "湿地", "湖", "水库", "山", "塔"
]
FACILITY_KEYWORDS = ["停车场", "公共厕所", "卫生间", "游客中心", "服务点"]
POI_TYPES = ["风景名胜", "寺庙道观", "文物古迹", "公园广场", "博物馆", "科教文化服务", "旅游服务"]
SCENIC_BLACKLIST = [
    "有限公司", "公司", "工厂", "工业园", "快递", "宾馆", "酒店", "民宿", "饭店", "餐厅", "商店", "超市", "药店",
    "银行", "学校", "小学", "中学", "幼儿园", "医院", "诊所", "卫生院", "派出所", "加油站", "汽修", "充电站", "维修", "物流", "批发",
    "文化室", "教学", "武道馆", "健身房", "彩票站", "营业厅", "银行网点"
]
FACILITY_ALLOW_WORDS = ["停车场", "厕所", "卫生间", "公共厕所", "洗手间", "游客中心", "服务点"]


@dataclass
class PoiItem:
    id: str
    name: str
    type: str
    typecode: str
    location: str
    address: str
    tel: str
    adname: str
    cityname: str
    photos: List[Dict[str, str]]
    open_time: str


def load_preferred_names() -> Set[str]:
    preferred: Set[str] = set()
    path = os.path.join(os.path.dirname(__file__), "import_scenic.json")
    if not os.path.exists(path):
        return preferred
    try:
        with open(path, "r", encoding="utf-8") as f:
            arr = json.load(f)
        for item in arr:
            name = (item.get("name") or "").strip()
            if name:
                preferred.add(name)
    except Exception:
        return preferred
    return preferred


def amap_get(path: str, params: Dict[str, str]) -> Dict:
    params = dict(params)
    params["key"] = AMAP_KEY
    last_error: Optional[Exception] = None
    for attempt in range(1, 4):
        try:
            resp = requests.get(f"{AMAP_BASE}/{path}", params=params, timeout=20)
            resp.raise_for_status()
            data = resp.json()
            if data.get("status") != "1":
                raise RuntimeError(f"高德接口错误: {data}")
            return data
        except RequestException as exc:
            last_error = exc
            print(f"请求失败，重试 {attempt}/3")
            time.sleep(1.2 * attempt)
    raise RuntimeError(f"请求失败：{last_error}")


def parse_photos(photos: List[Dict]) -> List[Dict[str, str]]:
    out: List[Dict[str, str]] = []
    for p in photos or []:
        url = p.get("url")
        if url:
            out.append({"url": url, "title": p.get("title", "")})
        if len(out) >= MAX_PHOTOS_PER_POI:
            break
    return out


def extract_open_time(poi: Dict) -> str:
    biz_ext = poi.get("biz_ext") or {}
    return biz_ext.get("open_time") or ""


def normalize_poi(poi: Dict) -> PoiItem:
    return PoiItem(
        id=poi.get("id", ""),
        name=poi.get("name", ""),
        type=poi.get("type", ""),
        typecode=poi.get("typecode", ""),
        location=poi.get("location", ""),
        address=poi.get("address", ""),
        tel=poi.get("tel", ""),
        adname=poi.get("adname", ""),
        cityname=poi.get("cityname", ""),
        photos=parse_photos(poi.get("photos", [])),
        open_time=extract_open_time(poi),
    )


def split_location(location: str) -> Tuple[Optional[float], Optional[float]]:
    if not location or "," not in location:
        return None, None
    lng, lat = location.split(",", 1)
    try:
        return float(lng), float(lat)
    except ValueError:
        return None, None


def is_in_city(poi: PoiItem) -> bool:
    return (CITY in (poi.cityname or "")) or (CITY in (poi.adname or ""))


def has_blacklist_word(text: str) -> bool:
    return any(w in (text or "") for w in SCENIC_BLACKLIST)


def is_scenic_candidate(poi: PoiItem) -> bool:
    if not poi.name:
        return False

    # 名称、地址、类型任意命中黑名单都剔除
    if has_blacklist_word(poi.name) or has_blacklist_word(poi.address) or has_blacklist_word(poi.type):
        return False

    allowed_type_words = ["风景名胜", "文物", "公园", "博物馆", "寺庙", "道观", "旅游景点"]
    has_allowed_type = any(w in (poi.type or "") for w in allowed_type_words)

    scenic_hint = ["景区", "景点", "公园", "古村", "古寨", "古寺", "寺", "庙", "祠", "阁", "塔", "遗址", "纪念", "文化馆", "博物馆", "湿地", "湖", "水库", "山"]
    has_scenic_name = any(h in poi.name for h in scenic_hint)

    # 至少满足“名称像景点”或“类型像景点”
    if not (has_scenic_name or has_allowed_type):
        return False

    return True


def is_facility_candidate(poi: PoiItem) -> bool:
    target = f"{poi.name}{poi.type}{poi.address}"
    return any(w in target for w in FACILITY_ALLOW_WORDS)


def match_town(poi: PoiItem) -> str:
    for town in TOWNS:
        if town in (poi.adname or "") or town in (poi.address or ""):
            return town
    return "未匹配镇"


def dedupe_pois(pois: List[PoiItem]) -> List[PoiItem]:
    seen = set()
    out = []
    for p in pois:
        key = (p.id or "", p.name, p.location)
        if key in seen:
            continue
        seen.add(key)
        out.append(p)
    return out


def poi_search(query: str, page: int) -> List[Dict]:
    data = amap_get("place/text", {
        "keywords": query,
        "city": CITY,
        "citylimit": "true",
        "types": "|".join(POI_TYPES),
        "offset": "25",
        "page": str(page),
        "extensions": "all",
    })
    return data.get("pois", [])


def poi_detail(poi_id: str) -> Optional[Dict]:
    try:
        data = amap_get("place/detail", {"id": poi_id, "extensions": "all"})
        pois = data.get("pois", [])
        return pois[0] if pois else None
    except Exception:
        return None


def collect_by_keywords(keywords: List[str], label: str) -> List[PoiItem]:
    all_items: List[PoiItem] = []
    for town in TOWNS:
        for kw in keywords:
            print(f"抓取 {label}: {town} - {kw}")
            query = f"{PROVINCE}{PREFECTURE}{CITY}{town}{kw}"
            page = 1
            while True:
                if page > MAX_PAGES:
                    break
                try:
                    pois = poi_search(query, page)
                except Exception as e:
                    print(f"跳过页: {town}-{kw}-p{page}, {e}")
                    break
                if not pois:
                    break
                for raw in pois:
                    poi = normalize_poi(raw)
                    if is_in_city(poi):
                        all_items.append(poi)
                page += 1
                time.sleep(SLEEP_SECONDS)
            time.sleep(SLEEP_SECONDS)
    all_items = dedupe_pois(all_items)
    print(f"{label}原始去重后: {len(all_items)} 条")
    return all_items


def enrich_details(items: List[PoiItem], label: str) -> List[PoiItem]:
    if FAST_MODE:
        print(f"{label}快速模式，跳过详情补充")
        return items
    out: List[PoiItem] = []
    total = len(items)
    for i, item in enumerate(items, start=1):
        if i % 50 == 0:
            print(f"{label}详情进度: {i}/{total}")
        detail = poi_detail(item.id)
        out.append(normalize_poi(detail) if detail else item)
        time.sleep(SLEEP_SECONDS)
    return out


def scenic_score(p: PoiItem, preferred_names: Set[str]) -> int:
    score = 0
    if p.name in preferred_names:
        score += 120
    if any(n in p.name for n in preferred_names):
        score += 40

    # 类型加权：景点类型优先
    if any(w in (p.type or "") for w in ["风景名胜", "公园", "文物", "博物馆", "寺庙", "道观", "旅游景点"]):
        score += 30

    if p.open_time:
        score += 10
    if p.photos:
        score += min(len(p.photos), MAX_PHOTOS_PER_POI) * 2
    if p.tel:
        score += 3

    if any(w in p.name for w in ["景区", "公园", "古", "寺", "庙", "馆", "遗址", "纪念", "山", "湖", "塔"]):
        score += 12

    # 轻微惩罚项
    if any(w in p.name for w in ["武道馆", "文化室", "小学", "中学", "幼儿园"]):
        score -= 25

    return score


def format_poi(p: PoiItem) -> Dict:
    lng, lat = split_location(p.location)
    return {
        "poi_id": p.id,
        "name": p.name,
        "longitude": lng,
        "latitude": lat,
        "address": p.address,
        "adname": p.adname,
        "type": p.type,
        "typecode": p.typecode,
        "tel": p.tel,
        "open_time": p.open_time,
        "photos": p.photos[:MAX_PHOTOS_PER_POI],
    }


def process_items(scenic_source: List[PoiItem], facility_source: List[PoiItem], source_label: str) -> Dict:
    preferred_names = load_preferred_names()

    scenic_filtered = [p for p in scenic_source if is_scenic_candidate(p)]
    facility_filtered = [p for p in facility_source if is_facility_candidate(p)]

    town_scenic: Dict[str, List[PoiItem]] = {t: [] for t in TOWNS}
    town_facility: Dict[str, List[PoiItem]] = {t: [] for t in TOWNS}
    town_scenic["未匹配镇"] = []
    town_facility["未匹配镇"] = []

    for p in scenic_filtered:
        town_scenic[match_town(p)].append(p)
    for p in facility_filtered:
        town_facility[match_town(p)].append(p)

    output = {
        "source": source_label,
        "coord_system": "gcj02",
        "city": CITY,
        "generated_at": time.strftime("%Y-%m-%d %H:%M:%S"),
        "config": {
            "fast_mode": FAST_MODE,
            "max_pages": MAX_PAGES,
            "max_scenic_per_town": MAX_SCENIC_PER_TOWN,
            "max_photos_per_poi": MAX_PHOTOS_PER_POI,
            "offline_input": OFFLINE_INPUT,
        },
        "scenic_by_town": {},
        "facility_by_town": {},
    }

    for town, items in town_scenic.items():
        ranked = sorted(items, key=lambda x: scenic_score(x, preferred_names), reverse=True)
        output["scenic_by_town"][town] = [format_poi(x) for x in ranked[:MAX_SCENIC_PER_TOWN]]

    for town, items in town_facility.items():
        unique = sorted(dedupe_pois(items), key=lambda x: x.name)
        output["facility_by_town"][town] = [format_poi(x) for x in unique]

    output["summary"] = {
        "scenic_total": sum(len(v) for v in output["scenic_by_town"].values()),
        "facility_total": sum(len(v) for v in output["facility_by_town"].values()),
    }
    return output


def load_offline_items(path: str) -> Tuple[List[PoiItem], List[PoiItem]]:
    with open(path, "r", encoding="utf-8") as f:
        data = json.load(f)

    scenic_items: List[PoiItem] = []
    facility_items: List[PoiItem] = []

    # 兼容你已有结构：scenic_by_town / facility_by_town
    scenic_map = data.get("scenic_by_town", {})
    facility_map = data.get("facility_by_town", {})

    def from_dict(x: Dict) -> PoiItem:
        lng = x.get("longitude")
        lat = x.get("latitude")
        location = ""
        if (lng is not None) and (lat is not None):
            location = f"{lng},{lat}"
        return PoiItem(
            id=x.get("poi_id", ""),
            name=x.get("name", ""),
            type=x.get("type", ""),
            typecode=x.get("typecode", ""),
            location=location,
            address=x.get("address", ""),
            tel=x.get("tel", ""),
            adname=x.get("adname", ""),
            cityname=CITY,
            photos=parse_photos(x.get("photos", [])),
            open_time=x.get("open_time", ""),
        )

    for _, arr in scenic_map.items():
        for x in arr:
            scenic_items.append(from_dict(x))

    for _, arr in facility_map.items():
        for x in arr:
            facility_items.append(from_dict(x))

    scenic_items = dedupe_pois(scenic_items)
    facility_items = dedupe_pois(facility_items)
    return scenic_items, facility_items


def run() -> Dict:
    if OFFLINE_INPUT:
        scenic_items, facility_items = load_offline_items(OFFLINE_INPUT)
        print(f"离线模式：读取景点 {len(scenic_items)} 条，配套 {len(facility_items)} 条")
        return process_items(scenic_items, facility_items, "offline_clean")

    scenic_raw = collect_by_keywords(SCENIC_KEYWORDS, "景点")
    facility_raw = collect_by_keywords(FACILITY_KEYWORDS, "配套")

    scenic_enriched = enrich_details(scenic_raw, "景点")
    facility_enriched = enrich_details(facility_raw, "配套")
    return process_items(scenic_enriched, facility_enriched, "amap_api")


def main() -> None:
    print(
        f"开始执行：FAST_MODE={FAST_MODE}, MAX_PAGES={MAX_PAGES}, "
        f"MAX_SCENIC_PER_TOWN={MAX_SCENIC_PER_TOWN}, MAX_PHOTOS_PER_POI={MAX_PHOTOS_PER_POI}"
    )
    output = run()
    out_file = os.path.join(os.path.dirname(__file__), "puning_poi_grouped_filtered.json")
    with open(out_file, "w", encoding="utf-8") as f:
        json.dump(output, f, ensure_ascii=False, indent=2)
    print(f"已生成: {out_file}")
    print(f"景点总数: {output['summary']['scenic_total']} | 配套总数: {output['summary']['facility_total']}")


if __name__ == "__main__":
    main()
