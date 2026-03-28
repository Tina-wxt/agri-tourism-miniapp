import json
import re
from pathlib import Path
from datetime import datetime

SRC = Path(__file__).with_name('puning_poi_final_import.json')
OUT_JSON = Path(__file__).with_name('puning_18town_scenic_curated.json')
OUT_MANIFEST = Path(__file__).with_name('image_download_manifest.json')

TOWNS_18 = [
    '赤岗镇','大坝镇','洪阳镇','南溪镇','广太镇','麒麟镇','南径镇','占陇镇','军埠镇',
    '下架山镇','高埔镇','云落镇','大坪镇','船埔镇','梅林镇','里湖镇','梅塘镇','普侨镇'
]

PREFERRED_NAMES = {
    '赤岗山文化公园','仙洞村生态公园','五福屿党建公园','云石岩','白坑湖','五福堂','德安里','普宁学宫','培风塔','普宁城隍庙','文昌阁',
    '南溪古镇','大港码头','南岩古寺','下尾王节孝坊','十里桃花农业生态园','虎头埔古窑遗址','湖山古寺','五龙宫','樟岗岩','鹭鸶岭伯公','赖氏家庙',
    '朝阳石','杨氏祖祠','狮山文化公园','朴兜文化公园','交丙坛村红色旧址','占陇东厝古村','大长陇陈氏萃涣堂','军老村水塔','双髻峰','珍珠娘庙','百吉岭村',
    '七星洞天','龙堀梅园','山下村殿羽田青梅示范园','百二坵田藏莲寺','云落单丛茶园','中央山生态旅游区','善德梅海','龙坑红色革命文化旅游景区','燕南非茶园','高塘凹水库',
    '吉告村老仙洞梅海','中林净苑','梅田水库','船埔革命烈士纪念碑','盘龙阁','大高田梅园','里湖关帝庙','下营古寨','里湖文化广场','白水岩','浴龙岩','梅峰公学旧址','长美村',
    '麒麟山风景区','普侨茶场观光园','侨文化展示馆'
}

BAD_WORDS = ['小学','中学','幼儿园','武道馆','文化室','医院','诊所','有限公司','工业园','加油站','营业厅']


def norm(name: str) -> str:
    return re.sub(r'[（(].*?[）)]', '', (name or '')).replace('·', '').replace('-', '').strip()


def sanitize_filename(name: str) -> str:
    return re.sub(r'[\\/:*?"<>|]', '_', name)[:80].strip() or 'unknown'


def is_bad(name: str) -> bool:
    return any(w in (name or '') for w in BAD_WORDS)


def is_preferred(name: str) -> bool:
    if name in PREFERRED_NAMES:
        return True
    return any((p in name or name in p) for p in PREFERRED_NAMES)


def scenic_score(item: dict) -> int:
    name = item.get('name', '')
    typ = item.get('type', '')
    score = 0
    if is_preferred(name):
        score += 120
    if any(k in typ for k in ['风景名胜','公园','文物','博物馆','寺庙','旅游景点']):
        score += 25
    if item.get('open_time'):
        score += 8
    score += min(len(item.get('photos') or []), 4) * 2
    if is_bad(name):
        score -= 80
    return score


def build_description(item: dict) -> str:
    name = item.get('name', '')
    typ = item.get('type', '')
    addr = item.get('address', '')
    ot = item.get('open_time', '')
    parts = [f'{name}位于{addr}。']
    if typ:
        parts.append(f'景点类型为{typ}。')
    if ot:
        parts.append(f'开放时间参考：{ot}。')
    parts.append('建议现场以景区公告为准，文明参观并注意安全。')
    return ''.join(parts)


def main():
    data = json.loads(SRC.read_text(encoding='utf-8'))
    scenic_by_town = data.get('scenic_by_town', {})

    final = {
        'source': data.get('source', 'amap_api'),
        'coord_system': data.get('coord_system', 'gcj02'),
        'city': data.get('city', '普宁市'),
        'generated_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
        'towns': {},
        'summary': {}
    }

    manifest = {
        'base_dir': 'images/puning',
        'generated_at': datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
        'items': []
    }

    total_spots = 0

    for town in TOWNS_18:
        items = scenic_by_town.get(town, [])
        unique = {}
        for it in items:
            name_key = norm(it.get('name', ''))
            if not name_key:
                continue
            if is_bad(name_key):
                continue
            old = unique.get(name_key)
            if old is None or scenic_score(it) > scenic_score(old):
                unique[name_key] = it

        ranked = sorted(unique.values(), key=scenic_score, reverse=True)
        preferred = [x for x in ranked if is_preferred(x.get('name', ''))]
        others = [x for x in ranked if not is_preferred(x.get('name', ''))]
        selected = (preferred + others)[:20]

        out_spots = []
        for it in selected:
            name = it.get('name', '')
            photos = (it.get('photos') or [])[:4]
            record = {
                'name': name,
                'poi_id': it.get('poi_id'),
                'longitude': it.get('longitude'),
                'latitude': it.get('latitude'),
                'address': it.get('address'),
                'type': it.get('type'),
                'typecode': it.get('typecode'),
                'open_time': it.get('open_time'),
                'tel': it.get('tel'),
                'description': build_description(it),
                'image_count': len(photos),
                'images': []
            }

            folder = f"{sanitize_filename(town)}/{sanitize_filename(name)}"
            for idx, ph in enumerate(photos, start=1):
                url = ph.get('url') if isinstance(ph, dict) else None
                if not url:
                    continue
                local_rel = f'images/puning/{folder}/{idx}.jpg'
                cloud_key = f'puning/{folder}/{idx}.jpg'
                record['images'].append({'url': url, 'local_path': local_rel, 'cloud_key': cloud_key})
                manifest['items'].append({'town': town, 'spot_name': name, 'url': url, 'local_path': local_rel, 'cloud_key': cloud_key})

            out_spots.append(record)

        final['towns'][town] = out_spots
        total_spots += len(out_spots)

    final['summary'] = {
        'town_count': len(TOWNS_18),
        'scenic_total': total_spots,
        'image_task_total': len(manifest['items'])
    }

    OUT_JSON.write_text(json.dumps(final, ensure_ascii=False, indent=2), encoding='utf-8')
    OUT_MANIFEST.write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')

    print(f'已生成: {OUT_JSON}')
    print(f'已生成: {OUT_MANIFEST}')
    print(json.dumps(final['summary'], ensure_ascii=False))


if __name__ == '__main__':
    main()
