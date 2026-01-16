#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
提取文化知识数据脚本
从 culture-knowledge-detail.js 提取完整的 knowledgeData 并转换为 JSON Lines 格式
"""

import re
import json

# 读取源文件
with open('pages/culture-knowledge-detail/culture-knowledge-detail.js', 'r', encoding='utf-8') as f:
    content = f.read()

# 提取 knowledgeData 对象
match = re.search(r'const knowledgeData\s*=\s*(\{[\s\S]*?\n\s{4}\});', content)
if not match:
    print("❌ 未找到 knowledgeData 对象")
    exit(1)

knowledge_data_str = match.group(1)

# 解析每个知识条目
# 匹配模式：'id': { ... },
pattern = r"'([^']+)':\s*\{([^}]+(?:\{[^}]*\}[^}]*)*)\},"

matches = re.finditer(pattern, knowledge_data_str, re.DOTALL)

json_lines = []
count = 0

for match in matches:
    knowledge_id = match.group(1)
    
    # 跳过 default 条目
    if knowledge_id == 'default':
        continue
    
    count += 1
    
    # 提取各个字段
    content_block = match.group(2)
    
    # 提取字段值的函数
    def extract_field(field_name):
        # 处理字符串字段
        field_pattern = rf"{field_name}:\s*'([^']*(?:\\'[^']*)*)'|{field_name}:\s*\"([^\"]*)\""
        field_match = re.search(field_pattern, content_block, re.DOTALL)
        if field_match:
            return field_match.group(1) or field_match.group(2)
        
        # 处理数组字段
        if field_name in ['images', 'tags']:
            array_pattern = rf"{field_name}:\s*\[(.*?)\]"
            array_match = re.search(array_pattern, content_block, re.DOTALL)
            if array_match:
                items_str = array_match.group(1)
                items = re.findall(r"'([^']*)'", items_str)
                return items
        
        # 处理数字字段
        if field_name in ['readCount', 'likeCount', 'audioDuration']:
            num_pattern = rf"{field_name}:\s*(\d+)"
            num_match = re.search(num_pattern, content_block)
            if num_match:
                return int(num_match.group(1))
        
        return ''
    
    # 构建数据对象
    data_obj = {
        'id': knowledge_id,
        'title': extract_field('title'),
        'cover': extract_field('cover'),
        'content': extract_field('content').replace('\\n', '\n'),
        'richContent': extract_field('richContent'),
        'images': extract_field('images'),
        'audioUrl': extract_field('audioUrl'),
        'audioDuration': extract_field('audioDuration'),
        'readCount': extract_field('readCount'),
        'likeCount': extract_field('likeCount'),
        'publishDate': extract_field('publishDate'),
        'tags': extract_field('tags'),
        'type': extract_field('type') or 'content',
        'category': 'knowledge',
        'status': 'active'
    }
    
    json_lines.append(json.dumps(data_obj, ensure_ascii=False, separators=(',', ':')))

# 写入 JSON Lines 文件
output_file = 'data/knowledge_complete.json'
with open(output_file, 'w', encoding='utf-8') as f:
    f.write('\n'.join(json_lines))

print(f"✅ 成功提取 {count} 条文化知识数据")
print(f"📄 输出文件：{output_file}")
print("\n提取的数据：")
for i, line in enumerate(json_lines, 1):
    obj = json.loads(line)
    print(f"  {i}. {obj['id']} - {obj['title']} ({len(obj.get('images', []))} 张图片)")
