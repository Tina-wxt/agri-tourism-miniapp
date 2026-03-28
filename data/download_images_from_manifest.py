import json
import time
from pathlib import Path

import requests

MANIFEST = Path(__file__).with_name('image_download_manifest.json')


def download(url: str, target: Path) -> bool:
    target.parent.mkdir(parents=True, exist_ok=True)
    try:
        r = requests.get(url, timeout=20)
        r.raise_for_status()
        target.write_bytes(r.content)
        return True
    except Exception:
        return False


def main():
    data = json.loads(MANIFEST.read_text(encoding='utf-8'))
    items = data.get('items', [])
    ok = 0
    fail = 0

    for idx, it in enumerate(items, start=1):
        local_path = Path(it['local_path'])
        if download(it['url'], local_path):
            ok += 1
        else:
            fail += 1
        if idx % 50 == 0:
            print(f'进度: {idx}/{len(items)} 成功:{ok} 失败:{fail}')
        time.sleep(0.05)

    print(f'下载完成，总数:{len(items)} 成功:{ok} 失败:{fail}')


if __name__ == '__main__':
    main()
