// tour-planner.js
var DL=['广州','深圳','汕头','潮州','揭阳','汕尾','福建厦门','其他城市']
var PT=[
  {id:'classic',emoji:'🗺',name:'经典路线',on:false,selectedCount:0},
  {id:'food',emoji:'🍜',name:'吃吃喝喝',on:false,selectedCount:0},
  {id:'hidden',emoji:'🔍',name:'小众探索',on:false,selectedCount:0},
  {id:'photo',emoji:'📸',name:'拍照出片',on:false,selectedCount:0},
  {id:'city',emoji:'🏙',name:'城市烟火',on:false,selectedCount:0},
  {id:'nature',emoji:'🌿',name:'自然风光',on:false,selectedCount:0},
  {id:'culture',emoji:'🏛',name:'文艺历史',on:false,selectedCount:0},
  {id:'heritage',emoji:'🥁',name:'非遗体验',on:false,selectedCount:0}
]
var SO=[
  {id:'pref_nanxi',emoji:'🌊',name:'南溪水乡',on:true,refId:''},
  {id:'pref_deanli',emoji:'🏯',name:'德安里古寨',on:true,refId:''},
  {id:'pref_meiyuan',emoji:'🍑',name:'青梅博览园',on:false,refId:''},
  {id:'pref_intangible',emoji:'🧵',name:'非遗工艺坊',on:false,refId:''},
  {id:'pref_hongyang',emoji:'🏛️',name:'洪阳古城',on:false,refId:''},
  {id:'pref_market',emoji:'🛍️',name:'特产集市',on:false,refId:''},
  {id:'pref_night',emoji:'🌙',name:'古榕夜市',on:false,refId:''},
  {id:'pref_yingge',emoji:'🥁',name:'英歌舞演艺',on:false,refId:''},
  {id:'pref_village',emoji:'🏘️',name:'云落古镇',on:false,refId:''}
]
var TO=[
  {mode:'步行',icon:'🚶',dist:'约0.8km',time:'约10分钟'},
  {mode:'骑行',icon:'🚴',dist:'约0.8km',time:'约4分钟'},
  {mode:'驾车',icon:'🚗',dist:'约1.2km',time:'约3分钟'},
  {mode:'公共交通',icon:'🚌',dist:'约1.5km',time:'约12分钟'}
]
var GS=['正在理解你的旅行需求…','正在查询普宁景点数据…','AI正在规划每日行程…','正在生成美食推荐…','正在优化行程路线…','正在生成出行贴士…','专属攻略已生成！']
var TDB={
  classic:[
    {id:'tc1',name:'南溪水乡景区',emoji:'🌊',desc:'岭南水乡风情，荷花池古桥木栈道，最具代表性的生态景区。',type:'景区',duration:'3小时',added:false},
    {id:'tc2',name:'德安里古寨',emoji:'🏯',desc:'全国重点文物保护单位，清代潮汕民居建筑群，共773间房屋。',type:'古迹',duration:'2小时',added:false},
    {id:'tc3',name:'洪阳古城',emoji:'🏛',desc:'普宁历史文化核心，明清建筑保存完好，古井石板路别有韵味。',type:'古城',duration:'2小时',added:false},
    {id:'tc4',name:'云落古镇',emoji:'🏘',desc:'岭南第一侨乡古镇，骑楼建筑林立，历史底蕴深厚。',type:'古镇',duration:'2小时',added:false},
    {id:'tc5',name:'普宁学宫',emoji:'📚',desc:'清代儒家学宫，孔庙与明伦堂格局完整，是普宁文脉所在。',type:'文化',duration:'1小时',added:false}
  ],
  food:[
    {id:'tf1',name:'南溪水街美食区',emoji:'🍜',desc:'普宁豆干煎、糯米猪肠、鲜炸虾饼，阿婆现做现卖，香气扑鼻。',type:'美食',duration:'1.5小时',added:false},
    {id:'tf2',name:'古榕树夜市',emoji:'🌙',desc:'百年古榕下露天夜市，牛肉火锅、卤味拼盘，夜晚人气最旺。',type:'夜市',duration:'2小时',added:false},
    {id:'tf3',name:'青梅博览园',emoji:'🍑',desc:'全国最大青梅产地，品尝青梅酒、蜜饯、青梅茶等产品。',type:'特产',duration:'1.5小时',added:false},
    {id:'tf4',name:'普宁特产集市',emoji:'🛍',desc:'集中售卖豆干、马铃薯粉、潮绣香包等，购买手信最佳地点。',type:'集市',duration:'1小时',added:false}
  ],
  hidden:[
    {id:'th1',name:'大坝水库',emoji:'💧',desc:'鲜少游客知晓的山间水库，碧绿湖水倒映青山，适合远足探秘。',type:'自然',duration:'2小时',added:false},
    {id:'th2',name:'梅林古道',emoji:'🌿',desc:'穿越青梅林的古老山道，春季梅花盛开，幽静清雅。',type:'探险',duration:'2.5小时',added:false},
    {id:'th3',name:'后溪古村',emoji:'🏡',desc:'保存完好的潮汕原生态农村，生活气息浓郁，摄影爱好者天堂。',type:'古村',duration:'1.5小时',added:false},
    {id:'th4',name:'双峰寺',emoji:'⛩',desc:'隐于山间的百年古寺，香火延绵，晨钟暮鼓，远离尘嚣。',type:'寺庙',duration:'1小时',added:false}
  ],
  photo:[
    {id:'tp1',name:'荷花池畔观景台',emoji:'📸',desc:'南溪水乡核心打卡地，日落时分金光洒在水面，倒影如画。',type:'打卡',duration:'1小时',added:false},
    {id:'tp2',name:'德安里俯拍点',emoji:'🏯',desc:'古寨屋顶俯拍视角，百鸟归巢格局尽收眼底，网红必去之地。',type:'打卡',duration:'1小时',added:false},
    {id:'tp3',name:'水上杉林',emoji:'🌲',desc:'水中矗立的杉树群，水面如镜，倒影与实景交融。',type:'自然',duration:'1.5小时',added:false},
    {id:'tp4',name:'英歌舞表演现场',emoji:'🥁',desc:'国家非遗项目，鼓声震天，舞姿威武，动态大片手到擒来。',type:'非遗',duration:'1小时',added:false}
  ],
  city:[
    {id:'tci1',name:'流沙商业步行街',emoji:'🏙',desc:'普宁市区最繁华的商业街区，服装批发、潮牌云集。',type:'商业',duration:'2小时',added:false},
    {id:'tci2',name:'普宁电商直播基地',emoji:'📱',desc:'感受服装之都现代活力，直播电商基地参观体验。',type:'产业',duration:'1小时',added:false},
    {id:'tci3',name:'古榕树广场',emoji:'🌳',desc:'百年古榕庇荫的城市广场，市民休闲聚集地。',type:'休闲',duration:'1小时',added:false}
  ],
  nature:[
    {id:'tn1',name:'南溪水乡湿地',emoji:'🌿',desc:'大面积湿地生态区，白鹭翩飞荷叶连天，难得的自然净土。',type:'湿地',duration:'2小时',added:false},
    {id:'tn2',name:'青梅种植基地',emoji:'🌳',desc:'连片青梅树林，四季皆有不同风貌，春花秋实，心旷神怡。',type:'农业',duration:'1.5小时',added:false},
    {id:'tn3',name:'水上杉林',emoji:'🌲',desc:'水中矗立的杉树群，如天然氧吧，适合漫步静心。',type:'自然',duration:'1小时',added:false}
  ],
  culture:[
    {id:'tcu1',name:'普宁学宫',emoji:'📚',desc:'清代儒家学宫，孔庙与明伦堂格局完整，承载普宁千年文脉。',type:'文化',duration:'1小时',added:false},
    {id:'tcu2',name:'德安里古寨',emoji:'🏯',desc:'清代潮汕民居建筑精华，一步一景皆历史，岭南建筑艺术瑰宝。',type:'古迹',duration:'2小时',added:false},
    {id:'tcu3',name:'双忠古庙',emoji:'⛩',desc:'供奉张巡许远的古庙，潮汕民间信仰中心，建筑精美。',type:'古庙',duration:'1小时',added:false}
  ],
  heritage:[
    {id:'the1',name:'英歌舞广场',emoji:'🥁',desc:'国家级非遗英歌舞定时演出，鼓声激昂，动作威武，震撼人心。',type:'非遗',duration:'1小时',added:false},
    {id:'the2',name:'非遗工艺坊',emoji:'🧵',desc:'体验潮绣、木雕、剪纸等非遗项目，动手制作属于自己的作品。',type:'体验',duration:'2小时',added:false},
    {id:'the3',name:'潮汕功夫茶馆',emoji:'🍵',desc:'体验潮汕工夫茶文化，茶艺师现场表演，感受茶道之美。',type:'体验',duration:'1小时',added:false}
  ]
}
// 本地预设攻略（AI失败时降级使用）
function parseGuide(text){
  var days=[],tips=[]
  var tipReg=/##[\s\S]*?温馨提示[\s\S]*/
  var tipMatch=text.match(tipReg)
  if(tipMatch){
    var tipLines=tipMatch[0].split('\n').slice(1)
    tipLines.forEach(function(l){
      var t=l.replace(/^[\d\-\*\.\s]+/,'').trim()
      if(t.length>4)tips.push(t)
    })
  }
  var ICONS={'上午':'🌅','上半天':'🌅','上午出行':'🌅','中午':'🍜','午餐':'🍜','下午':'☀️','晚上':'🌙','夜晚':'🌙','夜宿':'🌙','打卡':'📸'}
  var dayParts=text.split(/(?=##\s*第)/)
  dayParts.forEach(function(part){
    var dm=part.match(/##\s*第?(\d+|[一二三四五六七])\s*天[\s·\-\s]*(.*)/)
    if(!dm)return
    var dayNum=dm[1].replace(/[一二三四五六七]/,function(c){return'一二三四五六七'.indexOf(c)+1})
    var theme=(dm[2]||'').trim().replace(/\*\*/g,'')
    var lines=part.split('\n').slice(1)
    var blocks=[],curBlock=null
    lines.forEach(function(line){
      var tl=line.trim()
      if(!tl||tl.match(/^##/))return
      var found=false
      var keys=['上午','中午','下午','晚上','夜晚','打卡点','📸']
      keys.forEach(function(k){
        if(!found&&tl.indexOf(k)!==-1&&tl.length<20){
          if(curBlock)blocks.push(curBlock)
          curBlock={time:tl.replace(/\*\*/g,'').replace(/[:\uff1a]/,'').trim(),icon:ICONS[k]||'⭐',content:''}
          found=true
        }
      })
      if(!found&&curBlock){
        var c=tl.replace(/^[-·•\*]+\s*/,'').replace(/\*\*/g,'')
        if(c)curBlock.content+=(curBlock.content?'\n':'')+c
      }
    })
    if(curBlock)blocks.push(curBlock)
    if(blocks.length>0||theme)days.push({day:+dayNum||days.length+1,theme:theme,blocks:blocks})
  })
  return{days:days,tips:tips}
}
function buildFallbackGuide(depart, days, adults, tagNames, spotNames) {
  var d = Math.min(days, 3)
  var guides = [
    '## 第一天 · 南溪水乡 — 岭南水乡初体验\n\n' +
    '**🌅 上午**\n' +
    '· 南溪水乡景区入口（30分钟）：领取免费导览图，欣赏入口非遗文化展示墙\n' +
    '· 南溪古寨（90分钟）：漫步明代潮汕传统民居，四点金与下山虎建筑令人叹为观止，寨内有阿婆售卖手工草编\n' +
    '· 非遗工艺坊（60分钟）：体验潮绣、木雕、英歌舞等非遗项目，潮绣体验课约38元/人\n\n' +
    '**🍜 中午**\n' +
    '· 南溪水街美食区：必尝普宁豆干煎（外酥内嫩，入口即化）、糯米猪肠（香糯可口）、鲜炸虾饼（现炸现卖）\n' +
    '· 推荐：水街阿婆豆干，排队也值得\n\n' +
    '**☀️ 下午**\n' +
    '· 荷花池畔休闲区（90分钟）：沿木栈道漫步，荷叶连天，适合拍摄倒影美照，傍晚光线最佳\n' +
    '· 水上杉林（60分钟）：水中矗立的杉树群，水面如镜，视觉冲击极强\n\n' +
    '**🌙 晚上**\n' +
    '· 古榕树广场夜市（2小时）：百年古榕下的露天夜市，牛肉火锅、卤味拼盘、糖葱薄饼应有尽有\n' +
    '· 夜市约18:30开始，建议提前到场占位\n\n' +
    '**📸 今日打卡点**\n' +
    '· 荷花池日落倒影（最佳时间：17:30-18:30，逆光拍摄效果绝佳）\n' +
    '· 水上杉林镜面反射（上午光线柔和，建议使用广角镜头）\n' +
    '· 古寨石板巷弄（光影交错，适合纪实风格人文摄影）\n',

    '---\n\n## 第二天 · 云落古镇 — 侨乡骑楼探秘\n\n' +
    '**🌅 上午**\n' +
    '· 云落古镇骑楼街（120分钟）：岭南第一侨乡古镇，民国风骑楼连绵成排，斑驳墙壁构成绝美生活画面\n' +
    '· 青梅博览园（90分钟）：全国最大青梅种植基地，品尝青梅酒、蜜饯、青梅茶，3-4月梅花盛开最美\n\n' +
    '**🍜 中午**\n' +
    '· 普宁特产集市：卤鹅饭（普宁招牌美食，鹅肉嫩滑卤香浓郁）、青梅蜜饯（开胃解腻）\n' +
    '· 推荐：集市内手工制作的青梅果冻，特别适合带走送人\n\n' +
    '**☀️ 下午**\n' +
    '· 普宁学宫（60分钟）：建于清代的儒家学宫，孔庙与明伦堂格局完整，文化底蕴深厚，免费参观\n' +
    '· 洪阳古城（90分钟）：明清建筑保存完好，古井石板路别有韵味，感受岁月沉淀\n\n' +
    '**🌙 晚上**\n' +
    '· 洪阳老街晚餐：普宁炸豆腐（香酥外皮，嫩滑豆香）配本地老汤，暖胃暖心\n' +
    '· 饭后可在古城内散步，夜晚灯光映照古建筑，别有一番意境\n\n' +
    '**📸 今日打卡点**\n' +
    '· 云落古镇骑楼街（黄昏时分，暖光打在斑驳骑楼上，极具年代感）\n' +
    '· 洪阳古城门（古城楼与石板路的交汇处，历史感极强）\n',

    '---\n\n## 第三天 · 德安里古寨 — 英歌舞震撼收尾\n\n' +
    '**🌅 上午**\n' +
    '· 德安里古寨（120分钟）：全国重点文物保护单位，清代潮汕民居773间房屋格局壮观，建议参加专业导游讲解（费用约50元）\n' +
    '· 英歌舞广场表演（60分钟）：国家级非遗，10:00和15:00定时演出，提前15分钟就位，鼓声激昂震撼人心\n\n' +
    '**🍜 中午**\n' +
    '· 普宁特产集市午餐：青梅制品礼盒（适合手信）、卤豆腐干（真空包装，可带走）\n' +
    '· 推荐：德安里附近的阿嫲粿汁，古法制作，软糯香滑\n\n' +
    '**☀️ 下午**\n' +
    '· 南溪水乡日落观景台（90分钟）：景区最高处，俯瞰整个南溪水乡全貌，日落时分如诗如画\n' +
    '· 特产购物（60分钟）：青梅干、马铃薯粉、潮绣香包，建议预留300-500元\n\n' +
    '**🌙 晚上**\n' +
    '· 依依惜别，踏上归途；若有时间可在古榕夜市来一顿告别晚餐\n\n' +
    '**📸 今日打卡点**\n' +
    '· 德安里高台俯拍（百鸟归巢格局，建议用长焦压缩画面）\n' +
    '· 英歌舞表演现场（连拍模式抓拍动态，光圈优先模式）\n' +
    '· 日落观景台全景（建议带三脚架，17:00-18:30拍摄最佳）\n'
  ]
  var result = guides.slice(0, d).join('')
  result += '\n---\n\n## 🌿 温馨提示\n\n' +
    '1. 建议穿舒适防滑鞋，南溪古村部分路面为石板路，雨天较滑\n' +
    '2. 4-10月气温较高（28-35℃），建议携带防晒霜、防蚊液、遮阳帽\n' +
    '3. 普宁特产首选青梅制品、豆干、卤鹅，在景区集市购买最新鲜\n' +
    '4. 南溪水乡景区内有共享单车，骑行游览更灵活，约5元/小时\n' +
    '5. 德安里古寨英歌舞演出：10:00 / 15:00，节假日加场，建议提前确认\n' +
    '6. 当地方言为潮汕话，景区工作人员和商户均可用普通话沟通\n'
  return result
}
Page({
  data:{
    currentPage:0,activeTab:0,departList:DL,departIdx:-1,
    form:{depart:'',dest:'普宁',destOnly:true,adults:2,children:0,startDate:'',endDate:'',noBudget:true,budgetMin:'',budgetMax:'',freeText:''},
    formReady:false,freeTextLen:0,pref:{days:3,flexible:false},
    departList:DL,
    departIdx:-1,
    prefTags:PT,spotOptions:[],
    aiAvatar: '',
    generating:false,genStatusText:'',genProgress:0,
    aiGuide:'',aiError:'',showAiResult:false,aiFromFallback:false,aiIsReal:false,
    aiFuncVersion:'',
    guideDays:[],guideTips:[],structuredPlan:null,
    showTransportModal:false,transportOptions:TO,selectedTransport:'步行',activeSpotIdx:0,
    showPosterModal:false,posterImgPath:'',posterSaving:false,
    showTagSpotsModal:false,activeTagData:{},activeTagSpots:[],activeTagSelectedCount:0,
    savedTripId:'',
    feedbackLoading:false,
    fromTrip:false,
    planPoolLoading:false,
    planPoolList:[],
    selectedPlanPoolIds:{},
    selectedPlanPoolCount:0,
    // 新增偏好设置数据
    travelRhythm: 'moderate', // 旅行节奏：leisure, moderate, intensive
    selectedPeople: [], // 出行人群：family, couple, friends, solo, elderly
    selectedPreferences: ['photo', 'culture'], // 旅行偏好：classic, food, hidden, photo, city, nature, culture, heritage
    selectedTowns: ['nanxi'], // 旅行地（18镇）：chigang,daba,hongyang,nanxi,guangtai,qilin,nanjing,zhanlong,junbu,xiajiashan,gaopu,yunluo,daping,chuanbu,meilin,lihu,meitang,puqiao
    selectedPeopleMap:{},
    selectedPreferencesMap:{photo:true,culture:true},
    selectedTownsMap:{nanxi:true}
  },
  _tryParseAiJson(text){
    var raw=String(text||'').trim()
    if(!raw)return null
    try{return JSON.parse(raw)}catch(e){}
    var t=raw.replace(/^```json\s*/i,'').replace(/^```\s*/i,'').replace(/```$/,'').trim()
    try{return JSON.parse(t)}catch(e){}
    var l=t.indexOf('{'),r=t.lastIndexOf('}')
    if(l!==-1&&r>l){
      try{return JSON.parse(t.slice(l,r+1))}catch(e){}
    }
    return null
  },
  normalizeAiResult(r){
    var out=Object.assign({},r||{})
    var parsed=this._tryParseAiJson(out.guide||'')
    if(parsed){
      if(parsed.guide)out.guide=parsed.guide
      if(parsed.days&&Array.isArray(parsed.days)&&(!out.structuredPlan||!Array.isArray(out.structuredPlan.days))){
        out.structuredPlan={days:parsed.days}
      }
    }
    return out
  },
  _normName(s){
    return String(s||'').replace(/[\s·•，。、“”‘’【】\(\)（）\-—_]/g,'').toLowerCase()
  },
  async enrichStructuredPlanImages(plan,selectedPool){
    if(!plan||!Array.isArray(plan.days))return plan
    var nameImgMap={}
    var nameRefMap={}
    var self=this
    ;(Array.isArray(selectedPool)?selectedPool:[]).forEach(function(it){
      var n=self._normName(it&&it.name)
      var img=(it&&it.image)||((it&&Array.isArray(it.images)&&it.images[0])||'')
      var ref=String((it&&(it.refId||it.spotRefId||it.spotId||it.id||it._id))||'')
      if(n&&img&&!nameImgMap[n])nameImgMap[n]=img
      if(n&&ref&&!nameRefMap[n])nameRefMap[n]=ref
    })
    ;(this.data.planPoolList||[]).forEach(function(it){
      var n=self._normName(it&&it.name)
      var img=(it&&it.image)||''
      var ref=String((it&&(it.refId||it.spotRefId||it.spotId||it.id||it._id))||'')
      if(n&&img&&!nameImgMap[n])nameImgMap[n]=img
      if(n&&ref&&!nameRefMap[n])nameRefMap[n]=ref
    })

    var missingNames=[]
    plan.days.forEach(function(d){
      ;(d.items||[]).forEach(function(it){
        var key=self._normName(it&&it.name)
        if(key&&(!it.image&&!nameImgMap[key]||(!it.refId&&!nameRefMap[key])))missingNames.push(it.name)
      })
    })

    if(missingNames.length){
      try{
        var db=wx.cloud.database()
        var uniq=Array.from(new Set(missingNames)).slice(0,50)
        var scenicRes=await db.collection('scenic').where({name:db.command.in(uniq)}).get()
        ;(scenicRes.data||[]).forEach(function(it){
          var n=self._normName(it.name)
          var img=it.image||it.img||it.cover||''
          var ref=String(it._id||it.id||'')
          if(n&&img&&!nameImgMap[n])nameImgMap[n]=img
          if(n&&ref&&!nameRefMap[n])nameRefMap[n]=ref
        })
      }catch(e){}
      try{
        var db2=wx.cloud.database()
        var uniq2=Array.from(new Set(missingNames)).slice(0,50)
        var actRes=await db2.collection('activities').where({name:db2.command.in(uniq2)}).get()
        ;(actRes.data||[]).forEach(function(it){
          var n=self._normName(it.name)
          var img=it.img||it.image||it.cover||''
          var ref=String(it._id||it.id||'')
          if(n&&img&&!nameImgMap[n])nameImgMap[n]=img
          if(n&&ref&&!nameRefMap[n])nameRefMap[n]=ref
        })
      }catch(e){}
    }

    var nextDays=plan.days.map(function(d){
      var nextItems=(d.items||[]).map(function(it){
        var key=self._normName(it.name)
        var img=it.image||nameImgMap[key]||''
        var ref=it.refId||nameRefMap[key]||''
        return Object.assign({},it,{image:img,refId:ref})
      })
      return Object.assign({},d,{items:nextItems})
    })
    return Object.assign({},plan,{days:nextDays})
  },
  buildTripPayload(){
    var sp=(this.data.structuredPlan&&this.data.structuredPlan.days)?this.data.structuredPlan.days:[]
    var days
    if(sp.length){
      days=sp.map(function(day){
        var items=(day.items||[]).map(function(it){
          var sum=(it.summary||'').trim()
          if(sum.length>65)sum=sum.slice(0,65)
          return {
            refId:it.refId||it.id||'',
            name:it.name||'',
            period:it.period||'上午',
            durationText:it.durationText||'60分钟',
            type:it.type==='activity'?'activity':'spot',
            image:it.image||'',
            summary:sum,
            recommendation:it.recommendation||'',
            time:it.period||'上午'
          }
        })
        return {
          day: day.day,
          title: day.theme || ('第'+day.day+'天'),
          tips: day.tips || [],
          items: items
        }
      })
    }else{
      days=(this.data.guideDays||[]).map(function(day){
        var items=[]
        if(day.blocks&&day.blocks.length){
          day.blocks.forEach(function(blk){
            var lines=(blk.content||'').split('\n').map(function(l){return l.trim()}).filter(Boolean)
            lines.forEach(function(name){
              items.push({
                refId:'',
                name:name,
                period:blk.time,
                durationText:'60分钟',
                type:'spot',
                image:'',
                summary:'',
                recommendation:'',
                time:blk.time
              })
            })
          })
        }
        return {
          day: day.day,
          title: day.theme || ('第'+day.day+'天'),
          tips: [],
          items: items
        }
      })
    }
    return {
      title: (this.data.form.depart || '普宁') + '行程',
      source: 'ai',
      date: this.data.form.startDate || '',
      status: 'active',
      createdAt: new Date(),
      days: days,
      rawGuide: this.data.aiGuide || '',
      structuredPlan: this.data.structuredPlan || null,
      meta: {
        adults: this.data.form.adults,
        children: this.data.form.children,
        budgetMin: this.data.form.budgetMin,
        budgetMax: this.data.form.budgetMax,
        depart: this.data.form.depart,
        dest: this.data.form.dest
      }
    }
  },
  async markSelectedPoolItemsPlannedInTrip(tripId){
    var selected=Object.values(this.data.selectedPlanPoolIds||{})
    if(!selected.length)return
    var db=wx.cloud.database()
    var tasks=selected.map(function(it){
      var docId=String((it&&it.id)||'').trim()
      if(!docId)return null
      return db.collection('trip_plans').doc(docId).update({
        data:{
          status:'planned_in_trip',
          linkedTripId:tripId||'',
          updatedAt:new Date()
        }
      }).catch(function(e){
        console.warn('更新trip_plans状态失败',docId,e)
      })
    }).filter(Boolean)
    if(tasks.length)await Promise.all(tasks)
  },
  saveTripToPlan(){
    var self=this
    if(!this.data.showAiResult){
      wx.showToast({title:'请先生成行程',icon:'none'})
      return
    }
    var db=wx.cloud.database()
    var payload=this.buildTripPayload()
    var day0Items=(payload&&payload.days&&payload.days[0]&&payload.days[0].items)?payload.days[0].items:[]
    if(!Array.isArray(day0Items)||day0Items.length===0){
      wx.showToast({title:'本次行程结构化失败，请重新生成',icon:'none',duration:2200})
      return
    }
    wx.showLoading({title:'保存行程中...'} )
    db.collection('trips').where({status:'active'}).update({data:{status:'draft',updatedAt:new Date()}}).catch(function(){})
    db.collection('trips').add({data:payload}).then(async function(res){
      var newTripId=res._id||''
      self.setData({savedTripId:newTripId})
      await self.markSelectedPoolItemsPlannedInTrip(newTripId)
      var selectedIds=Object.keys(self.data.selectedPlanPoolIds||{})
      if(selectedIds.length){
        var nextList=(self.data.planPoolList||[]).filter(function(it){
          return selectedIds.indexOf(String(it.id||''))===-1
        })
        self.setData({planPoolList:nextList,selectedPlanPoolIds:{},selectedPlanPoolCount:0})
      }
      try{
        var app=getApp&&getApp()
        if(app&&app.globalData){
          app.globalData.currentTripId=newTripId
          app.globalData.tripPlanSelectedPool=[]
          app.globalData.tripPlanSelectedPoolIds={}
        }
        wx.setStorageSync('currentTripId',newTripId)
        wx.setStorageSync('latestGeneratedTripId',newTripId)
      }catch(e){}
      wx.hideLoading()
      wx.showLoading({title:'正在切换行程...',mask:true})
      setTimeout(function(){
        wx.hideLoading()
        wx.switchTab({url:'/pages/trip/trip'})
      },500)
    }).catch(function(err){
      console.error('保存行程失败',err)
      wx.hideLoading()
      wx.showToast({title:'保存失败',icon:'none'})
    })
  },
  onLoad(options){
    var opt=options||{}
    var startPage=Number(opt.startPage)
    var fromTrip=String(opt.from||'')==='trip'
    var fromPage=String(opt.from||'')
    var directPref=String(opt.entryMode||'')==='directPref'&&startPage===1
    var nextData={fromTrip:fromTrip,fromPage:fromPage,directPrefEntry:directPref}
    if(!Number.isNaN(startPage)&&startPage>=0&&startPage<=4){
      nextData.currentPage=startPage
    }
    this.setData(nextData)
    if(Number.isNaN(startPage)||startPage===0){
      this.loadPlanPoolFromDb()
    }
    try {
      const { XI_XIAOYOU_IMAGES } = require('../../utils/xiXiaoyouConfig')
      this.setData({ aiAvatar: XI_XIAOYOU_IMAGES.welcome || XI_XIAOYOU_IMAGES.avatar })
    } catch (e) {
      this.setData({ aiAvatar: '' })
    }
  },
  async loadPlanPoolFromDb(){
    this.setData({planPoolLoading:true})
    try{
      var db=wx.cloud.database()
      var cmd=db.command
      var res=await db.collection('trip_plans').where({status:cmd.in(['active','planned'])}).orderBy('createdAt','desc').limit(200).get()
      var list=(res.data||[]).map(function(p,idx){
        return {
          id:p._id,
          refId:String(p.spotRefId||p.spotId||''),
          name:p.name||'未命名项目',
          type:p.type||'spot',
          town:p.town||'',
          description:p.intro||p.description||'',
          image:(Array.isArray(p.images)&&p.images[0])||p.cover||p.image||'',
          createdAt:p.createdAt||'',
          _sort:idx
        }
      }).filter(function(it){
        var rid=String(it.refId||'')
        return !!rid && !/^\d+_\d+_/.test(rid)
      })
      var spotsFromPool=list.slice(0,12).map(function(it,idx){
        var em='🧭'
        if((it.type||'')==='activity') em='🎯'
        if((it.type||'')==='hotel') em='🏨'
        return {
          id:it.refId||it.id||('pool_spot_'+idx),
          emoji:em,
          name:it.name||'未命名项目',
          on:idx<2,
          refId:it.refId||''
        }
      })
      this.setData({
        planPoolList:list,
        planPoolLoading:false,
        spotOptions:spotsFromPool.length?spotsFromPool:this.data.spotOptions
      })
    }catch(e){
      console.error('加载trip_plans失败',e)
      this.setData({planPoolLoading:false,planPoolList:[]})
      wx.showToast({title:'加载计划失败',icon:'none'})
    }
  },
  togglePlanPoolSelect(e){
    var id=e.currentTarget.dataset.id
    var item=e.currentTarget.dataset.item
    var ids=Object.assign({},this.data.selectedPlanPoolIds||{})
    if(ids[id]) delete ids[id]
    else ids[id]=item
    this.setData({selectedPlanPoolIds:ids,selectedPlanPoolCount:Object.keys(ids).length})
  },
  goPlanPool(){
    if(!this.data.formReady)return
    this.setData({currentPage:4})
  },
  confirmPlanPool(){
    if(!this.data.selectedPlanPoolCount){
      wx.showToast({title:'请选择至少1个项目',icon:'none'})
      return
    }
    var selected=Object.values(this.data.selectedPlanPoolIds||{})
    var selectedIds={}
    selected.forEach(function(it){selectedIds[it.id]=true})
    var spots=(this.data.spotOptions||[]).map(function(s){
      var hit=selected.find(function(it){return it.name===s.name})
      return hit?Object.assign({},s,{on:true}):s
    })
    this.setData({spotOptions:spots})
    var app=getApp()
    app.globalData.tripPlanSelectedPool=selected
    app.globalData.tripPlanSelectedPoolIds=selectedIds
    this.startGenerate()
  },
  _checkFormReady(){
    var f=this.data.form,t=this.data.activeTab
    var r=t===0?(!!f.depart&&!!f.startDate&&!!f.endDate):((f.freeText||'').trim().length>5)
    this.setData({formReady:r})
  },
  switchTab(e){this.setData({activeTab:+e.currentTarget.dataset.i},()=>this._checkFormReady())},
  onDepart(e){var i=+e.detail.value;this.setData({departIdx:i,'form.depart':DL[i]},()=>this._checkFormReady())},
  onDepartRegionChange(e){
    var v=(e&&e.detail&&e.detail.value)||[]
    var txt=v.filter(Boolean).join(' · ')
    this.setData({'form.departRegion':v,'form.depart':txt,departIdx:-1},()=>this._checkFormReady())
  },
  onDepartDetailInput(e){
    this.setData({'form.departDetail':(e&&e.detail&&e.detail.value)||''})
  },
  useLocation(){
    var self=this
    wx.getLocation({
      type:'gcj02',
      success:function(res){
        wx.request({
          url:'https://apis.map.qq.com/ws/geocoder/v1/',
          data:{location:res.latitude+','+res.longitude,key:'YOUR_TENCENT_MAP_KEY'},
          success:function(r){
            var city=(r.data&&r.data.result&&r.data.result.address_component&&r.data.result.address_component.city)||'当前城市'
            self.setData({'form.depart':city,departIdx:-1})
            self._checkFormReady()
            wx.showToast({title:'已定位出发地',icon:'success'})
          },
          fail:function(){
            self.setData({'form.depart':'当前位置',departIdx:-1})
            self._checkFormReady()
            wx.showToast({title:'已定位出发地',icon:'success'})
          }
        })
      },
      fail:function(){
        wx.showToast({title:'定位失败',icon:'none'})
      }
    })
  },
  toggleDestOnly(){this.setData({'form.destOnly':!this.data.form.destOnly})},
  incAdult(){this.setData({'form.adults':this.data.form.adults+1})},
  decAdult(){if(this.data.form.adults>1)this.setData({'form.adults':this.data.form.adults-1})},
  incChild(){this.setData({'form.children':this.data.form.children+1})},
  decChild(){if(this.data.form.children>0)this.setData({'form.children':this.data.form.children-1})},
  onStartDate(e){this.setData({'form.startDate':e.detail.value},()=>this._checkFormReady())},
  onEndDate(e){this.setData({'form.endDate':e.detail.value},()=>this._checkFormReady())},
  toggleNoBudget(){this.setData({'form.noBudget':!this.data.form.noBudget})},
  onBudgetMin(e){this.setData({'form.budgetMin':e.detail.value})},
  onBudgetMax(e){this.setData({'form.budgetMax':e.detail.value})},
  onFreeText(e){this.setData({'form.freeText':e.detail.value,freeTextLen:(e.detail.value||'').length},()=>this._checkFormReady())},
  goPref(){
    if(!this.data.formReady)return
    var s=this.data.form.startDate,e=this.data.form.endDate,d=this.data.pref.days
    if(s&&e){var n=Math.round((new Date(e)-new Date(s))/86400000);if(n>0)d=n}
    var selectedCount=((this.data.spotOptions||[]).filter(function(x){return x&&x.on}).length)||0
    var poolCount=(Object.keys(this.data.selectedPlanPoolIds||{}).length)||0
    if((selectedCount+poolCount)>=6&&d<2){
      d=2
      wx.showToast({title:'已自动调整为2天，避免行程过于拥挤',icon:'none',duration:2200})
    }
    this.setData({'pref.days':d})
    this.goPlanPool()
  },
  goTripManage(){
    wx.switchTab({url:'/pages/trip/trip'})
  },
  goBack(){
    var p=this.data.currentPage
    var fromPage=this.data.fromPage||''
    var directPrefEntry=!!this.data.directPrefEntry

    if(directPrefEntry&&p===1){
      if(fromPage==='index'){
        wx.switchTab({url:'/pages/index/index'})
      }else if(fromPage==='guide'){
        wx.switchTab({url:'/pages/guide/guide'})
      }else if(fromPage==='trip'){
        wx.switchTab({url:'/pages/trip/trip'})
      }else{
        wx.navigateBack({delta:1})
      }
      return
    }

    if(this.data.fromTrip&&p===1){
      wx.switchTab({url:'/pages/trip/trip'})
      return
    }
    if(p===4){
      this.setData({currentPage:0})
      return
    }
    if(p>0){
      this.setData({currentPage:p-1})
      return
    }
    if(this.data.fromTrip){
      wx.switchTab({url:'/pages/trip/trip'})
      return
    }
  },
  decDays(){if(this.data.pref.days>1)this.setData({'pref.days':this.data.pref.days-1})},
  incDays(){if(this.data.pref.days<7)this.setData({'pref.days':this.data.pref.days+1})},
  toggleFlex(){this.setData({'pref.flexible':!this.data.pref.flexible})},
  toggleSpot(e){
    var id=e.currentTarget.dataset.id
    this.setData({spotOptions:this.data.spotOptions.map(s=>s.id===id?Object.assign({},s,{on:!s.on}):s)})
  },
  noop(){},
  openTagSpots(e){
    var id=e.currentTarget.dataset.id
    var tag=this.data.prefTags.find(t=>t.id===id)||{}
    var spots=(TDB[id]||[]).map(s=>Object.assign({},s,{added:false}))
    this.setData({showTagSpotsModal:true,activeTagData:tag,activeTagSpots:spots,activeTagSelectedCount:0})
  },
  closeTagSpotsModal(){this.setData({showTagSpotsModal:false})},
  toggleTagSpot(e){
    var id=e.currentTarget.dataset.id
    var spots=this.data.activeTagSpots.map(s=>s.id===id?Object.assign({},s,{added:!s.added}):s)
    var cnt=spots.filter(s=>s.added).length
    this.setData({activeTagSpots:spots,activeTagSelectedCount:cnt})
  },
  // 新增偏好设置方法
  setTravelRhythm(e){
    var rhythm=e.currentTarget.dataset.rhythm
    this.setData({travelRhythm:rhythm})
  },
  _toggleKeyInMap(mapObj,key){
    var map=Object.assign({},mapObj||{})
    if(map[key])delete map[key]
    else map[key]=true
    return map
  },
  _keysFromMap(mapObj){
    return Object.keys(mapObj||{})
  },
  togglePeople(e){
    var key=(e.currentTarget&&e.currentTarget.dataset&&e.currentTarget.dataset.people)||''
    if(!key)return
    var map=this._toggleKeyInMap(this.data.selectedPeopleMap,key)
    var on=!!map[key]
    this.setData({selectedPeopleMap:map,selectedPeople:this._keysFromMap(map)})
  },
  togglePreference(e){
    var key=(e.currentTarget&&e.currentTarget.dataset&&e.currentTarget.dataset.preference)||''
    if(!key)return
    var map=this._toggleKeyInMap(this.data.selectedPreferencesMap,key)
    this.setData({selectedPreferencesMap:map,selectedPreferences:this._keysFromMap(map)})
  },
  toggleTown(e){
    var key=(e.currentTarget&&e.currentTarget.dataset&&e.currentTarget.dataset.town)||''
    if(!key)return
    var map=this._toggleKeyInMap(this.data.selectedTownsMap,key)
    this.setData({selectedTownsMap:map,selectedTowns:this._keysFromMap(map)})
  },
  _townKeyToName(key){
    var map={
      chigang:'赤岗镇',
      daba:'大坝镇',
      hongyang:'洪阳镇',
      nanxi:'南溪镇',
      guangtai:'广太镇',
      qilin:'麒麟镇',
      nanjing:'南径镇',
      zhanlong:'占陇镇',
      junbu:'军埠镇',
      xiajiashan:'下架山镇',
      gaopu:'高埔镇',
      yunluo:'云落镇',
      daping:'大坪镇',
      chuanbu:'船埔镇',
      meilin:'梅林镇',
      lihu:'里湖镇',
      meitang:'梅塘镇',
      puqiao:'普侨镇'
    }
    return map[key]||''
  },
  _selectedTownNames(){
    var self=this
    return (this.data.selectedTowns||[]).map(function(k){return self._townKeyToName(k)}).filter(Boolean)
  },
  confirmTagSpots(){
    var id=this.data.activeTagData.id
    var cnt=this.data.activeTagSelectedCount
    var tags=this.data.prefTags.map(t=>t.id===id?Object.assign({},t,{on:cnt>0,selectedCount:cnt}):t)
    this.setData({prefTags:tags,showTagSpotsModal:false})
    if(cnt>0)wx.showToast({title:'已添加'+cnt+'个景点',icon:'success',duration:1200})
  },
  async startGenerate(){
    var self=this
    this.setData({currentPage:2,generating:true,genStatusText:GS[0],genProgress:0,aiGuide:'',aiError:'',showAiResult:false})
    var step=0
    var stepTimer=setInterval(function(){
      step++
      if(step<GS.length-1)self.setData({genStatusText:GS[step],genProgress:Math.round(step/(GS.length-1)*80)})
    },1200)
    var form=this.data.form,pref=this.data.pref
    var selectedPlanPool=Object.values(this.data.selectedPlanPoolIds||{})
    var spotsForAi=this.data.spotOptions
    if(selectedPlanPool&&selectedPlanPool.length){
      // 优先使用候选池里的真实项目，避免偏好页静态名称与数据库不一致
      spotsForAi=selectedPlanPool.map(function(it,idx){
        return {
          id:it.refId||it.id||('pool_'+idx),
          name:it.name||'未命名项目',
          on:true,
          type:it.type||'spot',
          refId:it.refId||it.id||''
        }
      })
    }
    var requestPayload={
      depart:form.depart||'外地',
      dest:form.dest||'普宁',
      days:pref.days,
      adults:form.adults,
      children:form.children,
      noBudget:form.noBudget,
      budgetMin:form.budgetMin,
      budgetMax:form.budgetMax,
      prefTags:this.data.prefTags,
      spots:spotsForAi,
      selectedPlanPool:selectedPlanPool,
      freeText:form.freeText,
      // 新增偏好设置数据
      travelRhythm: this.data.travelRhythm,
      selectedPeople: this.data.selectedPeople,
      selectedPreferences: this.data.selectedPreferences,
      selectedTowns: this.data.selectedTowns,
      selectedTownNames:this._selectedTownNames()
    }
    console.log('[tour-planner] startGenerate payload',{
      depart:requestPayload.depart,
      days:requestPayload.days,
      prefTagCount:(requestPayload.prefTags||[]).filter(function(t){return t.on}).length,
      spotCount:(requestPayload.spots||[]).filter(function(s){return s.on}).length,
      planPoolCount:(requestPayload.selectedPlanPool||[]).length,
      townCount:(requestPayload.selectedTownNames||[]).length
    })
    wx.cloud.callFunction({
      name:'aiGenerateGuide',
      data:requestPayload,
      success:function(res){
        var raw=res&&res.result?res.result:{}
        var norm=self.normalizeAiResult(raw)
        console.log('[tour-planner] aiGenerateGuide result',{success:norm.success,funcVersion:norm.funcVersion||'',selectedPoolCount:norm.selectedPoolCount||0,hasGuide:!!norm.guide,guideLen:(norm.guide||'').length,hasStructuredPlan:!!(norm.structuredPlan&&Array.isArray(norm.structuredPlan.days)),structuredDaysCount:(norm.structuredPlan&&norm.structuredPlan.days?norm.structuredPlan.days.length:0),error:norm.error||''})
        var r=norm
        if(!r||!r.success||!(r.guide||r.prompt)){
          clearInterval(stepTimer)
          var fallback=buildFallbackGuide(form.depart||'外地',pref.days,form.adults,'','')
          self.setData({generating:false,genProgress:100,genStatusText:'行程规划完成！',aiGuide:fallback,showAiResult:true,aiFromFallback:true,aiIsReal:false})
          return
        }
        clearInterval(stepTimer)
        var guideText=r.guide||''
        if(guideText){
          var parsed=parseGuide(guideText)
          if(r.structuredPlan&&Array.isArray(r.structuredPlan.days)){
            Promise.resolve(self.enrichStructuredPlanImages(r.structuredPlan,selectedPlanPool)).then(function(enrichedPlan){
              var spDays=(enrichedPlan.days||[]).map(function(d){
                var blocks=[]
                ;(d.items||[]).forEach(function(it){
                  blocks.push({
                    time:it.period||'上午',
                    icon:(it.period||'').indexOf('晚')!==-1?'🌙':(it.period||'').indexOf('中')!==-1?'🍜':(it.period||'').indexOf('下')!==-1?'☀️':'🌅',
                    content:[it.name||'',it.durationText?('建议停留'+it.durationText):'',it.summary||''].filter(Boolean).join(' · ')
                  })
                })
                return {day:d.day||1,theme:d.theme||'',blocks:blocks}
              })
              var spTips=[]
              ;(enrichedPlan.days||[]).forEach(function(d){
                ;(d.tips||[]).forEach(function(t){if(t)spTips.push(t)})
              })
              self.setData({generating:false,genProgress:100,genStatusText:'专属攻略已生成！',aiGuide:guideText,aiFuncVersion:r.funcVersion||'',guideDays:spDays.length?spDays:parsed.days,guideTips:spTips.length?spTips:parsed.tips,structuredPlan:enrichedPlan,showAiResult:true,aiFromFallback:false,aiIsReal:true})
            }).catch(function(){
              self.setData({generating:false,genProgress:100,genStatusText:'专属攻略已生成！',aiGuide:guideText,aiFuncVersion:r.funcVersion||'',guideDays:parsed.days,guideTips:parsed.tips,structuredPlan:r.structuredPlan,showAiResult:true,aiFromFallback:false,aiIsReal:true})
            })
          }else{
            self.setData({generating:false,genProgress:100,genStatusText:'专属攻略已生成！',aiGuide:guideText,aiFuncVersion:r.funcVersion||'',guideDays:parsed.days,guideTips:parsed.tips,structuredPlan:null,showAiResult:true,aiFromFallback:false,aiIsReal:true})
          }
        }else if(r.prompt){
          console.warn('[tour-planner] 云函数返回了prompt但没有guide，疑似仍在旧版本')
          wx.showToast({title:'云函数未部署新版，请重新部署',icon:'none',duration:2500})
          var fallback=buildFallbackGuide(form.depart||'外地',pref.days,form.adults,'','')
          var fp=parseGuide(fallback)
          self.setData({generating:false,genProgress:100,genStatusText:'行程规划完成！',aiGuide:fallback,guideDays:fp.days,guideTips:fp.tips,showAiResult:true,aiFromFallback:true,aiIsReal:false})
        }else{
          var fallback=buildFallbackGuide(form.depart||'外地',pref.days,form.adults,'','')
          var fp=parseGuide(fallback)
          self.setData({generating:false,genProgress:100,genStatusText:'行程规划完成！',aiGuide:fallback,guideDays:fp.days,guideTips:fp.tips,showAiResult:true,aiFromFallback:true,aiIsReal:false})
        }
      },
      fail:function(err){
        clearInterval(stepTimer)
        console.error('云函数失败',err)
        var fallback=buildFallbackGuide(form.depart||'外地',pref.days,form.adults,'','')
        var fp=parseGuide(fallback)
        self.setData({generating:false,genProgress:100,genStatusText:'行程规划完成！',aiGuide:fallback,guideDays:fp.days,guideTips:fp.tips,showAiResult:true,aiFromFallback:true,aiIsReal:false})
      }
    })
  },
  retryGenerate(){this.setData({aiError:''});this.startGenerate()},
  onShare(){wx.showToast({title:'长按图片可分享',icon:'none'})},
  showTransportModal(e){var i=+e.currentTarget.dataset.idx;if(i===0)return;this.setData({showTransportModal:true,activeSpotIdx:i,selectedTransport:'步行'})},
  closeTransportModal(){this.setData({showTransportModal:false})},
  selectTransport(e){this.setData({selectedTransport:e.currentTarget.dataset.mode})},
  confirmTransport(){this.setData({showTransportModal:false});wx.showToast({title:'交通方式已更新',icon:'success',duration:1200})},
  submitAiFeedback(e){
    var self=this
    var rating=(e&&e.currentTarget&&e.currentTarget.dataset&&e.currentTarget.dataset.rating)||''
    if(!rating||this.data.feedbackLoading)return
    var payload={
      rating:rating,
      funcVersion:this.data.aiFuncVersion||'',
      guide:(this.data.aiGuide||'').slice(0,4000),
      structuredPlan:this.data.structuredPlan||null,
      fromPage:'tour-planner'
    }
    this.setData({feedbackLoading:true})
    wx.cloud.callFunction({
      name:'submitAiFeedback',
      data:payload
    }).then(function(){
      self.setData({feedbackLoading:false})
      wx.showToast({title:rating==='like'?'感谢点赞':'已记录反馈',icon:'success'})
    }).catch(function(err){
      console.error('反馈失败',err)
      self.setData({feedbackLoading:false})
      wx.showToast({title:'反馈失败，请稍后重试',icon:'none'})
    })
  },
  copyAiGuide(){

    var txt=(this.data.aiGuide||'').trim()
    if(!txt){
      wx.showToast({title:'暂无可复制内容',icon:'none'})
      return
    }
    wx.setClipboardData({
      data:txt,
      success:function(){
        wx.showToast({title:'已复制攻略',icon:'success'})
      },
      fail:function(){
        wx.showToast({title:'复制失败',icon:'none'})
      }
    })
  },
  generatePoster(){
    var self=this
    if(!this.data.aiGuide){wx.showToast({title:'请先生成攻略',icon:'none'});return}
    this.setData({showPosterModal:true,posterSaving:false,posterImgPath:''})
    setTimeout(function(){self._drawPoster()},400)
  },
  _drawPoster(){
    var self=this
    var pref=this.data.pref
    var guide=this.data.aiGuide
    var tags=this.data.prefTags.filter(t=>t.on).map(t=>t.name).join(' ')||'定制旅行'
    var lines=guide.split('\n').filter(function(l){return l.trim()}).slice(0,14)
    var ctx=wx.createCanvasContext('posterCanvas',this)
    var w=375,h=580
    var grd=ctx.createLinearGradient(0,0,0,h)
    grd.addColorStop(0,'#1a4016')
    grd.addColorStop(0.5,'#2D5B27')
    grd.addColorStop(1,'#0d2b0a')
    ctx.setFillStyle(grd);ctx.fillRect(0,0,w,h)
    ctx.setFillStyle('rgba(255,255,255,0.04)');ctx.beginPath();ctx.arc(310,70,130,0,Math.PI*2);ctx.fill()
    ctx.setFillStyle('rgba(255,255,255,0.04)');ctx.beginPath();ctx.arc(50,480,90,0,Math.PI*2);ctx.fill()
    ctx.setFillStyle('#fff');ctx.setFontSize(20);ctx.setTextAlign('center')
    ctx.fillText('🌿 梦里南溪 · 专属旅行攻略',w/2,50)
    ctx.setFontSize(12);ctx.setFillStyle('rgba(255,255,255,0.65)')
    ctx.fillText(pref.days+'天行程  '+tags,w/2,74)
    ctx.setStrokeStyle('rgba(255,255,255,0.25)');ctx.setLineWidth(1)
    ctx.beginPath();ctx.moveTo(32,88);ctx.lineTo(w-32,88);ctx.stroke()
    ctx.setTextAlign('left');ctx.setFontSize(12);ctx.setFillStyle('rgba(255,255,255,0.88)')
    var y=110
    lines.forEach(function(line){
      var txt=line.replace(/##\s*/g,'').replace(/\*\*/g,'').trim()
      if(!txt)return
      if(txt.length>30)txt=txt.slice(0,30)+'…'
      ctx.fillText(txt,32,y);y+=22
    })
    ctx.setFillStyle('rgba(0,0,0,0.25)');ctx.fillRect(0,h-60,w,60)
    ctx.setFillStyle('#fff');ctx.setFontSize(13);ctx.setTextAlign('center')
    ctx.fillText('梦里南溪 · 普宁旅游小程序',w/2,h-32)
    ctx.setFontSize(10);ctx.setFillStyle('rgba(255,255,255,0.5)')
    ctx.fillText('扫码获取完整个性化攻略',w/2,h-12)
    ctx.draw(true,function(){
      setTimeout(function(){
        wx.canvasToTempFilePath({
          canvasId:'posterCanvas',x:0,y:0,width:w,height:h,
          destWidth:w*2,destHeight:h*2,fileType:'jpg',quality:0.9,
          success:function(res){self.setData({posterImgPath:res.tempFilePath})},
          fail:function(e){console.error(e);wx.showToast({title:'生成失败请重试',icon:'none'})}
        },self)
      },600)
    })
  },
  savePoster(){
    var self=this
    if(!this.data.posterImgPath){wx.showToast({title:'请等待海报生成完毕',icon:'none'});return}
    this.setData({posterSaving:true})
    wx.saveImageToPhotosAlbum({
      filePath:this.data.posterImgPath,
      success:function(){self.setData({posterSaving:false});wx.showToast({title:'已保存到相册',icon:'success'})},
      fail:function(e){
        self.setData({posterSaving:false})
        if(e.errMsg&&e.errMsg.indexOf('auth')!==-1){
          wx.openSetting({success:function(r){if(r.authSetting['scope.writePhotosAlbum']){self.savePoster()}}})
        } else{wx.showToast({title:'保存失败，请重试',icon:'none'})}
      }
    })
  },
  closePosterModal(){this.setData({showPosterModal:false,posterImgPath:''})},
  onRestart(){this.setData({currentPage:1,aiGuide:'',aiError:'',showAiResult:false,generating:false,guideDays:[],guideTips:[],structuredPlan:null,aiFromFallback:false,aiIsReal:false})},
  goBackHome(){
    if(this.data.fromTrip){
      wx.switchTab({url:'/pages/trip/trip'})
      return
    }
    wx.switchTab({url:'/pages/index/index'})
  },
})
