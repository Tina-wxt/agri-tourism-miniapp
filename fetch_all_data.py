import requests
import urllib3
import base64
import json
import time
import ddddocr
from bs4 import BeautifulSoup
import pandas as pd
import os

urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

BASE_URL = "http://172.13.1.32"
USERNAME = "23215120303"
PASSWORD = "807552"

ocr = ddddocr.DdddOcr(show_ad=False)

session = requests.Session()
session.verify = False
session.headers.update({
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
    "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
    "Connection": "keep-alive",
})

def login():
    session.get(f"{BASE_URL}/login!welcome.action", timeout=10)
    session.get(f"{BASE_URL}/login!isNeedVerify.action", timeout=10)
    pwd_b64 = base64.b64encode(PASSWORD.encode()).decode()
    for attempt in range(1, 16):
        timestamp = int(time.time() * 1000)
        captcha_resp = session.get(f"{BASE_URL}/yzm?d={timestamp}", timeout=10)
        captcha_text = ocr.classification(captcha_resp.content).strip()
        login_data = {"account": USERNAME, "pwd": pwd_b64, "verifycode": captcha_text}
        resp = session.post(
            f"{BASE_URL}/login!doLogin.action", data=login_data, timeout=10,
            headers={"X-Requested-With": "XMLHttpRequest", "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8", "Referer": f"{BASE_URL}/login!welcome.action"}
        )
        try:
            result = json.loads(resp.text)
            if result.get("status") == "y":
                redirect_url = result.get("msg", "")
                session.get(f"{BASE_URL}{redirect_url}", timeout=10)
                return True
            if "密码" in result.get("msg", "") or "帐号" in result.get("msg", ""):
                return False
        except:
            pass
        time.sleep(0.3)
    return False

def fetch_all_pages(url, params_base, session, page_size=100):
    all_rows = []
    page = 1
    while True:
        params = params_base.copy()
        params["page"] = page
        params["rows"] = page_size
        r = session.get(f"{BASE_URL}{url}", params=params, timeout=10)
        data = json.loads(r.text)
        rows = data.get("rows", [])
        total = data.get("total", 0)
        all_rows.extend(rows)
        print(f"    第{page}页: 获取 {len(rows)} 条 (共{total}条)")
        if len(all_rows) >= total or not rows:
            break
        page += 1
    return all_rows

if login():
    print("登录成功!\n")

    print("[1] 获取课程成绩数据...")
    grade_rows = fetch_all_pages("/xskccjxx!getDataList.action", {"xnxqdm": ""}, session)
    print(f"  共获取 {len(grade_rows)} 条课程成绩记录\n")

    print("[2] 获取上课任务数据...")
    task_rows = fetch_all_pages("/xskktzd!getDataList.action", {"xnxqdm": ""}, session)
    print(f"  共获取 {len(task_rows)} 条上课任务记录\n")

    print("[3] 获取课表数据...")
    r = session.get(f"{BASE_URL}/xsgrkbcx!getXsgrbkList.action", timeout=10)
    soup = BeautifulSoup(r.text, "lxml")
    schedule_data = []
    for table in soup.find_all("table"):
        rows = table.find_all("tr")
        if len(rows) > 1:
            headers = [cell.get_text(strip=True) for cell in rows[0].find_all(["th", "td"])]
            for row in rows[1:]:
                cells = [cell.get_text(strip=True) for cell in row.find_all(["th", "td"])]
                if cells and any(c for c in cells if c):
                    schedule_data.append(dict(zip(headers, cells)))
    print(f"  共获取 {len(schedule_data)} 条课表记录\n")

    for script in soup.find_all("script"):
        content = script.string or ""
        if "datagrid" in content.lower():
            import re
            url_match = re.search(r"url:\s*'([^']+)'", content)
            if url_match:
                schedule_ajax_url = url_match.group(1)
                print(f"  课表AJAX接口: {schedule_ajax_url}")
                try:
                    schedule_ajax_rows = fetch_all_pages(schedule_ajax_url, {}, session)
                    print(f"  共获取 {len(schedule_ajax_rows)} 条课表AJAX记录")
                    if schedule_ajax_rows:
                        schedule_data = schedule_ajax_rows
                except:
                    pass

    print("[4] 整理数据...")

    grade_df = pd.DataFrame(grade_rows)
    grade_cols = {
        "xnxqmc": "学年学期",
        "kcmc": "课程名称",
        "kcbh": "课程编号",
        "kcdlmc": "课程大类",
        "xf": "学分",
        "zxs": "总学时",
        "zcj": "总成绩",
        "cjjd": "绩点",
        "ksxzmc": "考试性质",
        "xdfsmc": "修读方式",
        "cjfsmc": "成绩方式",
        "kcflmc": "课程分类",
    }
    available_cols = {k: v for k, v in grade_cols.items() if k in grade_df.columns}
    grade_df = grade_df[list(available_cols.keys())].rename(columns=available_cols)
    grade_df = grade_df.sort_values("学年学期")
    print(f"  课程成绩: {len(grade_df)} 条")

    task_df = pd.DataFrame(task_rows)
    task_cols = {
        "xnxqmc": "学年学期",
        "kcmc": "课程名称",
        "kcbh": "课程编号",
        "jxbmc": "教班名称",
        "zxs": "总学时",
        "xf": "学分",
        "kcdlmc": "课程大类",
        "kcflmc": "课程分类",
        "xdfsmc": "修读方式",
        "khfsmc": "考核方式",
    }
    if not task_df.empty:
        available_task_cols = {k: v for k, v in task_cols.items() if k in task_df.columns}
        task_df = task_df[list(available_task_cols.keys())].rename(columns=available_task_cols)
        task_df = task_df.sort_values("学年学期")
    print(f"  上课任务: {len(task_df)} 条")

    if schedule_data and isinstance(schedule_data[0], dict):
        schedule_df = pd.DataFrame(schedule_data)
    elif schedule_data:
        schedule_df = pd.DataFrame(schedule_data, columns=["数据"] if len(schedule_data[0]) == 1 else None)
    else:
        schedule_df = pd.DataFrame()
    print(f"  课表: {len(schedule_df)} 条")

    print("\n[5] 导出Excel...")
    output_file = os.path.join(os.path.dirname(os.path.abspath(__file__)), "课程成绩汇总.xlsx")
    with pd.ExcelWriter(output_file, engine="openpyxl") as writer:
        grade_df.to_excel(writer, sheet_name="课程成绩", index=False)
        if not task_df.empty:
            task_df.to_excel(writer, sheet_name="上课任务", index=False)
        if not schedule_df.empty:
            schedule_df.to_excel(writer, sheet_name="课表", index=False)

    print(f"  文件已保存: {output_file}")

    print("\n" + "=" * 60)
    print("  课程成绩汇总")
    print("=" * 60)
    print(f"\n  姓名: {grade_rows[0].get('xsxm', 'N/A') if grade_rows else 'N/A'}")
    print(f"  学号: {grade_rows[0].get('xsbh', 'N/A') if grade_rows else 'N/A'}")
    print(f"  共修读 {len(grade_df)} 门课程")

    total_xf = grade_df["学分"].astype(float).sum() if "学分" in grade_df.columns else 0
    total_zxs = grade_df["总学时"].astype(float).sum() if "总学时" in grade_df.columns else 0
    print(f"  总学分: {total_xf}")
    print(f"  总学时: {total_zxs}")

    print(f"\n  {'学年学期':<15} {'课程名称':<30} {'学分':<6} {'学时':<6} {'成绩':<6} {'绩点':<6}")
    print(f"  {'-'*70}")
    for _, row in grade_df.iterrows():
        xnxq = str(row.get("学年学期", ""))
        kcmc = str(row.get("课程名称", ""))
        xf = str(row.get("学分", ""))
        zxs = str(row.get("总学时", ""))
        zcj = str(row.get("总成绩", ""))
        cjjd = str(row.get("绩点", ""))
        print(f"  {xnxq:<15} {kcmc:<30} {xf:<6} {zxs:<6} {zcj:<6} {cjjd:<6}")

    print("\n" + "=" * 60)
    print("  完成!")
    print("=" * 60)
