// 提取文化知识数据
// 从 pages/culture-knowledge-detail/culture-knowledge-detail.js 中提取完整数据

const fs = require('fs');

// 手动定义所有知识数据（从源文件复制）
const knowledgeData = {
  'cb1': { id: 'cb1', title: '杨石魂', cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/杨石魂.png', content: '【早期革命活动】\n参与建立"潮汕七日红"革命政权。\n在国民党清党后坚持地下斗争，组织工农革命军，参与创建东江革命根据地。\n\n【英勇牺牲】\n1929年奉命赴武汉重建湖北省委，因叛徒出卖被捕。在狱中遭受酷刑坚贞不屈，同年5月被国民党当局秘密杀害，年仅27岁。\n\n【历史地位】\n潮汕革命的旗帜：杨石魂是潮汕地区党组织创始人之一，被誉为"潮汕工农运动的先驱"。\n\n周恩来赞誉：在南昌起义军南下时，他曾保护周恩来脱险，周恩来后来称其"对党忠诚、斗争英勇"。\n\n精神传承：广东普宁建有杨石魂故居纪念馆，其革命精神至今仍在当地传颂。\n\n杨石魂的一生虽短暂，却展现了早期共产党人为理想献身的坚定信念。他的故事是中国共产党在地方艰苦斗争的缩影，也是潮汕革命历史中不可磨灭的一页。', images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/gonggao/杨石魂.png'], audioUrl: '', audioDuration: 0, readCount: 1456, likeCount: 112, publishDate: '2025-01-20', tags: ['革命先烈', '历史人物', '潮汕革命'], type: 'content', category: 'knowledge', status: 'active' },
  
  'cb0': { id: 'cb0', title: '张文江', cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张文江1.png', content: '【龙舟漆画技艺】\n张文江是广东省佛山市南海区桂城街道（平洲）南溪村的一位著名的民间龙舟漆画师。\n\n【技艺传承】\n老的龙舟制作技艺从神秘的作坊走向公众视野。\n\n通过他的口传心授，金鑑龙舟的历史、南溪村的龙舟民俗以及背后的工匠精神得以活态传承。\n\n【文化贡献】\n张文江不仅是一位技艺精湛的龙舟漆画师，更是龙舟文化的守护者和传播者。他用自己的双手和智慧，让传统龙舟文化在新时代焕发出新的生机。', images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张文江1.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张文江2.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/张文江3.png'], audioUrl: '', audioDuration: 0, readCount: 1234, likeCount: 98, publishDate: '2025-01-18', tags: ['民间艺人', '龙舟文化', '非遗传承'], type: 'content', category: 'knowledge', status: 'active' },
  
  'custom1': { id: 'custom1', title: '龙舟竞渡', cover: 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/龙舟1.png', content: '【历史传承】\n南溪赛龙舟有近300年历史，主要分布在南溪、北溪、下尾张、新溪4个村。\n\n【非遗保护】\n每年组织龙舟表演或竞赛，2020年1月普宁南溪镇金鑑龙舟被列为县级非物质文化遗产。\n\n【龙舟特色】\n龙舟由龙头、龙尾等部分拼装，龙身画龙凤、龙鳞等吉祥物，长达30多米。\n\n【团队规模】\n每条龙舟需54人（划桨、打鼓、敲锣、掌舵），两条共108人，象征梁山108好汉。\n\n【文化意义】\n龙舟竞渡不仅是一项体育竞技活动，更是南溪地区重要的民俗文化传统，凝聚着当地人民的智慧和团结精神。', images: ['cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/龙舟1.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/龙舟2.png', 'cloud://cloud1-6gipsb7i25b7525c.636c-cloud1-6gipsb7i25b7525c-1384503633/wh/龙舟3.png'], audioUrl: '', audioDuration: 0, readCount: 2100, likeCount: 180, publishDate: '2025-01-20', tags: ['龙舟', '非遗', '传统'], type: 'content', category: 'knowledge', status: 'active' }
};

// 转换为 JSON Lines 格式
const lines = Object.values(knowledgeData).map(item => JSON.stringify(item));

// 输出
console.log('Found items:', lines.length);
console.log('\nWriting to data/knowledge_complete.json...');

// 写入文件
fs.mkdirSync('data', { recursive: true });
fs.writeFileSync('data/knowledge_complete.json', lines.join('\n'), 'utf8');

console.log('\nDone!');
console.log('Total items:', lines.length);
