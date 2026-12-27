/* ============================================
   app.js — 全屏滚动翻页（苹果风格）
   板块：封面 → 春 → 夏 → 秋 → 冬 → 探索 → 数据
   数据全部来自最终交付的节气表与知识关系
   ============================================ */

let store = {
  terms: null, kg: null, termTimes: null, glossary: { customs: {}, foods: {} },
  bookExcerpts: {}, bookNotes: [], houNotes: {}, foodRecipes: {},
  regionKnowledge: { note: '', fields: [], regions: {} },
  termTravel: {},
  provinceLisi: { note: '', fields: [], terms: [], provinces: {} },
  kgExtra: { farming: {}, similarity: [] },
  problems: [], counts: { terms: 0, relations: 0, nodes: 0 }
};

const SEASONS = [
  { key: 'spring', cn: '春', en: 'SPRING' },
  { key: 'summer', cn: '夏', en: 'SUMMER' },
  { key: 'autumn', cn: '秋', en: 'AUTUMN' },
  { key: 'winter', cn: '冬', en: 'WINTER' }
];

const REL_GROUPS = [
  { key: 'phenology', label: '物候' },
  { key: 'custom',    label: '习俗' },
  { key: 'food',      label: '食俗' },
  { key: 'poem',      label: '诗词' }
];

const HOU_LABELS = ['一候', '二候', '三候'];

/* 版图取点：先从交付资料的 region 字段里找具体地点，找不到再退到省域中心 */
const MAP_CITIES = [
  ['衢州', '浙江衢州', 118.87, 28.94], ['石阡', '贵州石阡', 108.23, 27.51],
  ['铜川', '陕西铜川', 109.07, 34.90], ['内乡', '河南内乡', 111.85, 33.05],
  ['宁波', '浙江宁波', 121.55, 29.87], ['荣成', '山东荣成', 122.42, 37.16],
  ['海宁', '浙江海宁', 120.68, 30.51], ['绍兴', '浙江绍兴', 120.58, 30.00],
  ['临沂', '山东临沂', 118.35, 35.05], ['台州', '浙江台州', 121.42, 28.66],
  ['杭州', '浙江杭州', 120.15, 30.27], ['象山', '浙江象山', 121.87, 29.48],
  ['舟山', '浙江舟山', 122.20, 30.00], ['太湖', '江苏太湖', 120.20, 31.20],
  ['资兴', '湖南资兴', 113.24, 25.98], ['高明', '广东高明', 112.90, 22.90],
  ['烟台', '山东烟台', 121.40, 37.50], ['三门', '浙江三门', 121.40, 29.10],
  ['潮汕', '广东潮汕', 116.60, 23.60], ['姑苏', '江苏苏州', 120.60, 31.30],
  ['嘉兴', '浙江嘉兴', 120.75, 30.75], ['佛山', '广东佛山', 113.12, 23.02],
  ['安庆', '安徽安庆', 117.05, 30.53], ['无锡', '江苏无锡', 120.30, 31.57],
  ['莆田', '福建莆田', 119.01, 25.45], ['南京', '江苏南京', 118.80, 32.06],
  ['苏州', '江苏苏州', 120.58, 31.30], ['常熟', '江苏常熟', 120.75, 31.65],
  ['北京', '北京', 116.43, 39.92], ['天津', '天津', 117.20, 39.13],
  ['上海', '上海', 121.47, 31.23], ['哈尔滨', '黑龙江哈尔滨', 126.53, 45.80],
  ['武汉', '湖北武汉', 114.30, 30.60], ['广州', '广东广州', 113.26, 23.13],
  ['漠河', '黑龙江漠河', 122.50, 53.40], ['台湾', '台湾', 120.90, 23.60]
];

/* 台湾暂无市级边界数据，用主要城市散点补足 */
const TAIWAN_CITIES = [
  ['台北', 121.56, 25.03], ['新北', 121.46, 25.01], ['台中', 120.68, 24.14],
  ['台南', 120.21, 22.99], ['高雄', 120.31, 22.62], ['花莲', 121.60, 23.98],
  ['台东', 121.15, 22.76], ['宜兰', 121.75, 24.75], ['南投', 120.68, 23.91],
  ['屏东', 120.49, 22.67]
];

/* 地区泛称（川西、皖南…）优先度低于具体城市，避免与气候描述错位 */
const MAP_REGIONS = [
  ['川西', '川西', 102.60, 31.00], ['皖南', '皖南', 118.30, 30.00],
  ['闽南', '闽南', 117.60, 24.90], ['苏南', '苏南', 120.30, 31.60],
  ['鲁南', '鲁南', 118.10, 35.10], ['粤东南', '粤东南', 115.80, 23.40],
  ['湘中湘北', '湘中湘北', 112.30, 28.20], ['黄河流域', '黄河流域', 113.60, 34.80]
];

const MAP_PROVINCES = [
  ['浙江', 120.20, 29.20], ['江苏', 119.50, 33.00], ['安徽', 117.30, 31.80],
  ['山东', 118.00, 36.30], ['河南', 113.60, 34.00], ['河北', 114.50, 38.00],
  ['山西', 112.30, 37.60], ['陕西', 108.90, 34.30], ['甘肃', 103.80, 36.00],
  ['湖北', 112.30, 30.90], ['湖南', 111.70, 27.60], ['江西', 115.90, 27.60],
  ['福建', 118.30, 26.10], ['广东', 113.40, 23.40], ['广西', 108.30, 23.80],
  ['四川', 102.70, 30.60], ['贵州', 106.70, 26.80], ['云南', 101.50, 25.00],
  ['黑龙江', 128.00, 47.50], ['吉林', 125.30, 43.90], ['辽宁', 123.40, 41.80],
  ['内蒙古', 111.70, 40.80], ['新疆', 85.60, 42.00], ['西藏', 88.40, 31.10],
  ['青海', 96.00, 35.60], ['宁夏', 106.20, 37.30], ['海南', 109.80, 19.20],
  ['重庆', 107.90, 29.60], ['香港', 114.20, 22.30], ['澳门', 113.50, 22.20]
];

const MAP_SEASON_COLOR = {
  spring: '#6f8b57', summer: '#3e7c99', autumn: '#b06e39', winter: '#5b6b7f'
};

/* 四季地理特征：分带着色 + 关键气候界线 + 季节现场。
   依据中国气候常识整理：一月零度等温线沿秦岭—淮河、夏季雨带自南向北推进、
   华西秋雨、初霜冻自北向南、青藏高原夏季凉爽等。 */
/* 景色符号：决定季节景观点在 3D 地图上的形状与颜色 */
const MAP_SCENE_STYLE = {
  bloom:    { label: '花开新绿', color: '#d98a9c', symbol: 'circle',   size: 10 },
  rain:     { label: '烟雨雨带', color: '#3e7c99', symbol: 'triangle', size: 11 },
  drought:  { label: '春旱风沙', color: '#b98d55', symbol: 'circle',   size: 10 },
  thaw:     { label: '残雪消融', color: '#9fc0d6', symbol: 'diamond',  size: 10 },
  heat:     { label: '烈日暑热', color: '#c1442e', symbol: 'pin',      size: 16 },
  storm:    { label: '台风风暴', color: '#2f6f7e', symbol: 'arrow',    size: 14 },
  cool:     { label: '高原清凉', color: '#6fa5b8', symbol: 'diamond',  size: 10 },
  gold:     { label: '金秋红叶', color: '#d08a2e', symbol: 'diamond',  size: 11 },
  frost:    { label: '初霜降临', color: '#a9c4d8', symbol: 'triangle', size: 10 },
  snow:     { label: '冰雪封冻', color: '#e8f0f7', symbol: 'diamond',  size: 12 },
  freeze:   { label: '零度分界', color: '#7d97ad', symbol: 'circle',   size: 10 },
  mild:     { label: '暖冬花开', color: '#e0b84f', symbol: 'circle',   size: 10 },
  coldwave: { label: '寒潮南下', color: '#5b6b7f', symbol: 'arrow',    size: 14 }
};

/* 每个物候意象对应独立图片，避免不同地点共用同一张图 */
const SCENE_IMAGES = {
  '江南春雨': 'spring-hangzhou-rain', '回南天': 'spring-guangzhou-huinan',
  '婺源花海': 'spring-wuyuan-bloom', '林芝桃花': 'spring-nyingchi-peach',
  '华北春旱': 'spring-beijing-drought', '东北迟春': 'spring-harbin-thaw',
  '江淮梅雨': 'summer-nanjing-plum-rain', '火洲吐鲁番': 'summer-turpan-heat',
  '高原清凉': 'summer-lhasa-cool', '台风登陆': 'summer-fuzhou-typhoon',
  '华北雨季': 'summer-beijing-rain', '呼伦贝尔草原': 'summer-hulunbuir-grass',
  '喀纳斯秋色': 'autumn-kanas-gold', '九寨沟彩林': 'autumn-jiuzhaigou',
  '华西秋雨': 'autumn-chengdu-rain', '秋高气爽': 'autumn-beijing-clear',
  '初霜': 'autumn-urumqi-frost', '寒露风': 'autumn-changsha-wind',
  '秋老虎': 'autumn-guangzhou-tiger',
  '漠河极寒': 'winter-mohe-extreme', '哈尔滨冰雪': 'winter-harbin-ice',
  '坝上雪原': 'winter-bashang-snow', '零度分界': 'winter-bengbu-freeze',
  '西湖探梅': 'winter-hangzhou-plum', '昆明暖冬': 'winter-kunming-warm',
  '海南避寒': 'winter-sanya-coast', '寒潮南下': 'winter-wuhan-coldwave'
};

const MAP_SEASONS = {
  spring: {
    cn: '春', en: 'SPRING', range: '三月—五月', fx: 'petal',
    light: { main: { color: '#fff3df', intensity: 1.0 }, ambient: { intensity: .68 } },
    climate: '春意自南向北展开。江南春雨润茶芽，华北柳色渐新，东北江河开始解冻。',
    phenology: '桃始华、仓庚鸣、玄鸟至。江南茶芽初展，华北柳色新黄，东北残雪未消。',
    bands: [
      { label: '华南春早 · 繁花', color: '#8da98f', height: 4.2, provinces: ['海南', '广东', '广西', '台湾', '香港', '澳门', '福建', '云南'] },
      { label: '江南春雨 · 新绿', color: '#b8c7a5', height: 3.6, provinces: ['浙江', '江西', '湖南', '湖北', '安徽', '江苏', '上海', '贵州', '重庆', '四川'] },
      { label: '华北回暖 · 柳黄', color: '#d3c7a5', height: 2.6, provinces: ['北京', '天津', '河北', '山东', '河南', '山西', '陕西', '宁夏', '甘肃'] },
      { label: '东北西北 · 残雪', color: '#c6d5d2', height: 1.7, provinces: ['黑龙江', '吉林', '辽宁', '内蒙古', '新疆', '青海', '西藏'] }
    ],
    lines: [
      { label: '华南前汛期雨带', color: '#3e7c99', coords: [[110.3, 25.3], [113.6, 24.8], [114.9, 25.8], [117.0, 25.1], [118.1, 24.5]] }
    ],
    marks: [
      { name: '江南春雨', place: '浙江杭州', lng: 120.15, lat: 30.27, scene: 'rain', desc: '三月至五月阴雨连绵，空气湿润，茶树抽芽，正是明前茶的时节。' },
      { name: '回南天', place: '广东广州', lng: 113.26, lat: 23.13, scene: 'rain', desc: '华南二三月回暖，冷空气退去后墙壁地面返潮出水，人称回南天。' },
      { name: '婺源花海', place: '江西婺源', lng: 117.86, lat: 29.25, scene: 'bloom', desc: '三月中下旬万亩油菜花开，白墙黛瓦间一片金黄，是江南春日标志。' },
      { name: '林芝桃花', place: '西藏林芝', lng: 94.36, lat: 29.65, scene: 'bloom', desc: '三月底至四月，高原河谷野桃盛开，雪山衬桃花，人称藏地江南。' },
      { name: '华北春旱', place: '北京', lng: 116.43, lat: 39.92, scene: 'drought', desc: '升温快、降水少，有十年九春旱之说，多风沙天气。' },
      { name: '东北迟春', place: '黑龙江哈尔滨', lng: 126.53, lat: 45.80, scene: 'thaw', desc: '四月仍见残雪，江河解冻流凌，五月丁香才开，春天比江南晚两个月。' }
    ]
  },
  summer: {
    cn: '夏', en: 'SUMMER', range: '六月—八月', fx: 'rain',
    light: { main: { color: '#fff0cf', intensity: 1.22 }, ambient: { intensity: .55 } },
    climate: '雨带向北移动，江淮梅熟，华北麦收。湿热平原与清凉高原，呈现不同的盛夏景象。',
    phenology: '蝉鸣蛙噪，荷开稻长。江南梅熟，华北麦收，岭南荔枝红透。',
    bands: [
      { label: '火炉湿热 · 浓荫', color: '#6c9991', height: 4.4, provinces: ['重庆', '湖北', '湖南', '江西', '安徽', '江苏', '浙江', '上海', '福建', '广东', '广西', '海南', '台湾', '香港', '澳门', '四川'] },
      { label: '雨季北国 · 麦浪', color: '#a5b8a0', height: 3.4, provinces: ['北京', '天津', '河北', '山东', '河南', '山西', '陕西', '辽宁', '吉林', '黑龙江', '内蒙古'] },
      { label: '西北干热 · 戈壁', color: '#d3c59f', height: 2.2, provinces: ['新疆', '甘肃', '宁夏'] },
      { label: '高原清凉 · 草甸', color: '#b2cdd0', height: 2.4, provinces: ['西藏', '青海', '云南', '贵州'] }
    ],
    lines: [
      { label: '江淮梅雨带', color: '#3e7c99', coords: [[106.5, 29.6], [111.3, 30.7], [114.3, 30.6], [116.0, 29.7], [118.8, 32.1], [121.5, 31.2]] }
    ],
    marks: [
      { name: '江淮梅雨', place: '江苏南京', lng: 118.80, lat: 32.06, scene: 'rain', desc: '六月中下旬入梅，阴雨近一月，湿度大、衣物易霉，出梅后转为伏旱。' },
      { name: '火洲吐鲁番', place: '新疆吐鲁番', lng: 89.19, lat: 42.95, scene: 'heat', desc: '夏日盆地干燥炎热，戈壁与绿洲相邻，阳光在大地上留下鲜明的明暗。' },
      { name: '高原清凉', place: '西藏拉萨', lng: 91.11, lat: 29.65, scene: 'cool', desc: '高原夏日昼暖夜凉，河谷草木生长，远山仍可见积雪。' },
      { name: '台风登陆', place: '福建福州', lng: 119.30, lat: 26.08, scene: 'storm', desc: '夏秋之际，台风可能影响东南沿海，带来明显的风雨变化。' },
      { name: '华北雨季', place: '北京', lng: 116.43, lat: 39.92, scene: 'rain', desc: '盛夏进入主汛期，午后雷雨渐多，雨水滋润华北平原的田野。' },
      { name: '呼伦贝尔草原', place: '内蒙古呼伦贝尔', lng: 119.77, lat: 49.22, scene: 'cool', desc: '盛夏草原碧绿铺展，风吹草浪，北国牧场迎来一年中的繁茂时节。' }
    ]
  },
  autumn: {
    cn: '秋', en: 'AUTUMN', range: '九月—十一月', fx: 'leaf',
    light: { main: { color: '#ffd9a4', intensity: 1.05 }, ambient: { intensity: .62 } },
    climate: '冷空气渐次南下，北方层林转色，华西秋雨绵绵，江南桂香与岭南余暑相遇。',
    phenology: '鸿雁南飞，草木黄落。华北柿红梨熟，江南桂子飘香，东北层林尽染。',
    bands: [
      { label: '秋高气爽 · 红叶', color: '#caa679', height: 4.0, provinces: ['北京', '天津', '河北', '山东', '山西', '陕西', '河南', '辽宁', '吉林', '黑龙江', '内蒙古', '宁夏', '甘肃', '新疆'] },
      { label: '华西秋雨 · 烟岚', color: '#aeb6a2', height: 3.0, provinces: ['四川', '重庆', '贵州', '云南'] },
      { label: '江南迟秋 · 桂香', color: '#d9bc89', height: 3.2, provinces: ['江苏', '浙江', '安徽', '江西', '湖南', '湖北', '上海'] },
      { label: '华南余暑 · 常绿', color: '#b7b392', height: 2.8, provinces: ['广东', '广西', '海南', '台湾', '香港', '澳门', '福建'] }
    ],
    lines: [
      { label: '华西秋雨带', color: '#3e7c99', coords: [[104.1, 30.7], [105.8, 32.4], [107.0, 33.1], [108.9, 34.3]] },
      { label: '初霜冻线', color: '#5b6b7f', coords: [[123.4, 41.8], [116.4, 39.9], [114.5, 38.0], [112.5, 37.9], [106.3, 38.5], [98.5, 39.7]] }
    ],
    marks: [
      { name: '喀纳斯秋色', place: '新疆喀纳斯', lng: 87.02, lat: 48.70, scene: 'gold', desc: '入秋之后，白桦与山林渐次转色，金黄树叶映衬湖水与远山。' },
      { name: '九寨沟彩林', place: '四川九寨沟', lng: 103.92, lat: 33.26, scene: 'gold', desc: '十月霜后山林转为红金黄绿，叠瀑彩林相映，华西秋色极致。' },
      { name: '华西秋雨', place: '四川成都', lng: 104.07, lat: 30.67, scene: 'rain', desc: '九十月阴雨绵绵，雨日多而强度小，连日不开，是西南秋季的常态。' },
      { name: '秋高气爽', place: '北京', lng: 116.43, lat: 39.92, scene: 'gold', desc: '秋日天高云淡，山林红叶渐次转色，草木开始积蓄越冬的力量。' },
      { name: '初霜', place: '新疆乌鲁木齐', lng: 87.62, lat: 43.82, scene: 'frost', desc: '秋日降温，草叶清晨可见白霜，北疆牧场逐渐转入越冬时节。' },
      { name: '寒露风', place: '湖南长沙', lng: 112.94, lat: 28.23, scene: 'rain', desc: '秋季冷空气南下，晚稻抽穗扬花遇低温，造成空壳减产，称寒露风。' },
      { name: '秋老虎', place: '广东广州', lng: 113.26, lat: 23.13, scene: 'heat', desc: '九月副热带高压南撤前再度北抬，华南晴热如夏，俗称秋老虎。' }
    ]
  },
  winter: {
    cn: '冬', en: 'WINTER', range: '十二月—二月', fx: 'snow',
    light: { main: { color: '#dce8f6', intensity: .88 }, ambient: { intensity: .74 } },
    climate: '北方水冰地冻，江南寒梅初绽。沿着山河向南，冰雪渐远，岭南仍有常绿花开。',
    phenology: '水始冰，地始冻。北方朔风积雪，江南寒梅初绽，岭南花市如春。',
    bands: [
      { label: '严寒 · 雪原林海', color: '#9aafc2', height: 1.8, provinces: ['黑龙江', '吉林', '内蒙古', '新疆'] },
      { label: '寒冷 · 冻土麦田', color: '#b9c8d2', height: 2.4, provinces: ['辽宁', '北京', '天津', '河北', '山西', '山东', '河南', '陕西', '宁夏', '甘肃', '青海', '西藏'] },
      { label: '温冷 · 寒梅烟雨', color: '#d2d9d5', height: 2.9, provinces: ['江苏', '安徽', '湖北', '四川', '重庆', '贵州', '湖南', '江西', '浙江', '上海'] },
      { label: '温暖 · 常绿花开', color: '#c3c9ad', height: 3.6, provinces: ['广东', '广西', '海南', '福建', '台湾', '香港', '澳门', '云南'] }
    ],
    lines: [
      { label: '秦岭—淮河零度线', color: '#a9432f', desc: '一月 0℃ 等温线，大致沿秦岭—淮河一线，是中国南北气候的分界。', coords: [[94.5, 29.6], [101.0, 28.0], [104.5, 30.5], [108.9, 33.6], [113.6, 33.0], [117.2, 32.7], [120.0, 33.3]] },
      { label: '寒潮南下路径', color: '#5b6b7f', dash: true, desc: '冷空气自北向南推进的典型通道，寒潮过境常带来大风与明显降温。', coords: [[110.0, 49.0], [111.7, 42.0], [114.5, 38.0], [116.4, 35.0], [113.3, 30.6], [113.3, 23.1]] }
    ],
    marks: [
      { name: '漠河极寒', place: '黑龙江漠河', lng: 122.50, lat: 53.40, scene: 'snow', desc: '严冬降临北方，河流封冻，林间深雪覆盖大地，呈现漫长冬季的静谧。' },
      { name: '哈尔滨冰雪', place: '黑龙江哈尔滨', lng: 126.53, lat: 45.80, scene: 'snow', desc: '冬季松花江封冻，冰雪景观与城市生活相伴，雪野、林木和江面连成一片。' },
      { name: '坝上雪原', place: '河北张家口', lng: 114.88, lat: 40.82, scene: 'snow', desc: '坝上高原积雪没草，白桦挂霜，一派塞北林海雪原风光。' },
      { name: '零度分界', place: '安徽蚌埠', lng: 117.36, lat: 32.92, scene: 'freeze', desc: '秦岭—淮河一带是认识南北冬季气候差异的重要参照，山河两侧各有冬日景象。' },
      { name: '西湖探梅', place: '浙江杭州', lng: 120.15, lat: 30.27, scene: 'bloom', desc: '腊月孤山寒梅初绽，烟雨朦胧，是江南冬天最清雅的颜色。' },
      { name: '昆明暖冬', place: '云南昆明', lng: 102.71, lat: 25.04, scene: 'mild', desc: '高原城市冬季多见晴日，常绿草木与花色点缀街巷，昼夜仍有温差。' },
      { name: '海南避寒', place: '海南三亚', lng: 109.51, lat: 18.25, scene: 'mild', desc: '南海岸边椰林常绿，冬日阳光与海风相伴，呈现温暖的滨海景象。' },
      { name: '寒潮南下', place: '湖北武汉', lng: 114.30, lat: 30.60, scene: 'coldwave', desc: '强冷空气南下时，长江流域可能经历明显降温，雨雪天气带来另一种冬日面貌。' }
    ]
  }
};

const MAP_ALL_PROVINCES = [...new Set(
  SEASONS.flatMap(s => MAP_SEASONS[s.key].bands.flatMap(b => b.provinces))
)].sort((a, b) => b.length - a.length);

/* 地域对照取点：南北跨度覆盖寒温带到热带，用于比较日出、昼长与季候 */
const COMPARE_CITIES = [
  { name: '漠河', province: '黑龙江', lng: 122.50, lat: 53.40 },
  { name: '哈尔滨', province: '黑龙江', lng: 126.53, lat: 45.80 },
  { name: '乌鲁木齐', province: '新疆', lng: 87.62, lat: 43.82 },
  { name: '北京', province: '北京', lng: 116.43, lat: 39.92 },
  { name: '西安', province: '陕西', lng: 108.94, lat: 34.34 },
  { name: '上海', province: '上海', lng: 121.47, lat: 31.23 },
  { name: '武汉', province: '湖北', lng: 114.30, lat: 30.60 },
  { name: '杭州', province: '浙江', lng: 120.15, lat: 30.27 },
  { name: '成都', province: '四川', lng: 104.07, lat: 30.67 },
  { name: '拉萨', province: '西藏', lng: 91.11, lat: 29.65 },
  { name: '昆明', province: '云南', lng: 102.71, lat: 25.04 },
  { name: '广州', province: '广东', lng: 113.26, lat: 23.13 },
  { name: '三亚', province: '海南', lng: 109.51, lat: 18.25 }
];

/* ---------- 基础工具 ---------- */

function esc(s) {
  return String(s ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** “名称：释义”拆成可悬停的标签与注释 */
function splitGloss(text) {
  const value = String(text ?? '');
  const i = value.search(/[：:]/);
  if (i <= 0) return { label: value, note: '' };
  return { label: value.slice(0, i), note: value.slice(i + 1).trim() };
}

const CUSTOM_KEYS = ['鞭春牛', '打春牛', '贴春联', '守岁', '祭灶', '扫尘', '咬春', '迎春', '说春',
  '戴春鸡', '佩燕子', '踏青', '插柳', '放风筝', '荡秋千', '斗草', '赛龙舟', '挂艾草', '佩香囊',
  '饮雄黄酒', '贴秋膘', '啃秋', '晒秋', '登高', '赏菊', '饮菊花酒', '祭月', '拜月', '吃月饼',
  '观潮', '腌腊肉', '打糍粑', '吃腊八粥', '舞龙舞狮', '逛庙会', '赏灯', '猜灯谜', '吃元宵',
  '祭祖', '春耕', '祈丰收', '尝新', '晒书', '制酱', '酿米酒', '祭海', '祭蚕神', '开秧门',
  '祭田', '送灶', '接财神'];

/** 习俗长句取一个可读的短标签，悬停再给完整说明 */
function customLabel(text) {
  const value = String(text || '').trim();
  const key = CUSTOM_KEYS.find(k => value.includes(k));
  if (key) return key;
  const { label } = splitGloss(value);
  const short = label.split(/[，。、；]/)[0].trim();
  return short.length > 10 ? short.slice(0, 10) + '…' : short;
}

function foodLabel(text) {
  const value = String(text || '').trim();
  const { label } = splitGloss(value);
  const short = label.split(/[、，。；]/)[0].trim();
  return short.length > 12 ? short.slice(0, 12) + '…' : short;
}

/** 从本地词表查完整释义，依次尝试全称、短标签、去括注名称 */
function glossaryNote(className, full, short) {
  const dict = className === 'food-label'
    ? (store.glossary && store.glossary.foods)
    : (store.glossary && store.glossary.customs);
  if (!dict) return '';
  const strip = s => String(s || '').replace(/…$/, '').replace(/[（(][^）)]*[）)]/g, '').trim();
  const keys = [full, short, strip(full), strip(short)];
  for (const key of keys) if (key && dict[key]) return dict[key];
  return '';
}

function noteHtml(text, className, label) {
  const full = String(text || '').trim();
  if (!full) return '';
  const short = label || customLabel(full);
  const note = glossaryNote(className, full, short) ||
    (full !== short ? (full.startsWith(short) ? full.slice(short.length).replace(/^[：:、，,\s]+/, '') : full) : '');
  if (!note) return `<span class="${className}">${esc(short)}</span>`;
  return `<span class="${className} has-gloss" tabindex="0" data-note="${esc(note)}">${esc(short)}</span>`;
}

/** 按全称、短标签与去括注名称查食物做法 */
function foodRecipe(full, short) {
  const dict = store.foodRecipes || {};
  const strip = s => String(s || '').replace(/…$/, '').replace(/[（(][^）)]*[）)]/g, '')
    .replace(/^[^：:]*[：:]/, '').trim();
  const keys = [full, short, strip(full), strip(short)];
  for (const key of keys) if (key && dict[key]) return dict[key];
  return '';
}

/** 食俗悬停内容：优先给做法，没有做法时退回词表释义 */
function foodHoverNote(full, short) {
  const recipe = foodRecipe(full, short);
  if (recipe) return `做法：${recipe}`;
  return glossaryNote('food-label', full, short) || '';
}

function foodNoteHtml(text) {
  const full = String(text || '').trim();
  if (!full) return '';
  const short = foodLabel(full);
  const note = foodHoverNote(full, short);
  if (!note) return `<span class="food-label">${esc(short)}</span>`;
  return `<span class="food-label has-gloss" tabindex="0" data-note="${esc(note)}">${esc(short)}</span>`;
}

function pad2(n) {
  return String(n).padStart(2, '0');
}

/** 数字转汉字：1 → 一，19 → 十九，225 → 二百二十五 */
function cnNum(value) {
  const n = Math.round(Number(value) || 0);
  if (n === 0) return '零';
  if (n < 0) return '负' + cnNum(-n);
  if (n >= 10000) {
    const high = Math.floor(n / 10000);
    const low = n % 10000;
    return cnNum(high) + '万' + (low ? (low < 1000 ? '零' : '') + cnNum(low) : '');
  }
  const digits = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];
  const units = ['', '十', '百', '千'];
  const s = String(n);
  let out = '';
  let zero = false;
  for (let i = 0; i < s.length; i++) {
    const d = +s[i];
    const unit = units[s.length - 1 - i];
    if (d === 0) {
      zero = true;
      continue;
    }
    if (zero && out) out += '零';
    zero = false;
    // 10–19 习惯读作“十几”，不读“一十几”
    out += (d === 1 && unit === '十' && !out) ? '十' : digits[d] + unit;
  }
  return out;
}

/** 节气交节日期：十一月七—八日 */
function cnDate(t) {
  if (!t.month || !t.day) return '';
  const end = t.endDay && t.endDay !== t.day ? '—' + cnNum(t.endDay) : '';
  return `${cnNum(t.month)}月${cnNum(t.day)}${end}日`;
}

/** 把文字中的阿拉伯数字整体转成汉字，并处理“°”“月/日”的读法 */
function cnText(text) {
  return String(text || '')
    .replace(/\d+/g, m => cnNum(+m))
    .replace(/\s*°\s*/g, '度')
    .replace(/([零一二三四五六七八九十百千])\s+月/g, '$1月')
    .replace(/([零一二三四五六七八九十百千])\s+日/g, '$1日')
    .replace(/\s*—\s*/g, '—')
    .replace(/\s+/g, ' ');
}

/** 交付数据的三候自带“一候/二候/三候”前缀，独立展示时去掉，避免重复 */
function stripHou(text) {
  return String(text || '').replace(/^(初候|一候|二候|三候)\s*/, '');
}

/** 复合食俗会按子项拆成多条关系，展示时按原文合并，避免重复 */
function uniqueRelationItems(list) {
  const seen = new Set();
  return list.filter(it => {
    const key = it.relation.display_text || it.node.name;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

/* ---------- 背景动效 ---------- */

const PARTICLE_COUNT = 18;
let bgLayer;

function initBgLayer() {
  bgLayer = document.getElementById('bg-layer');
  for (let i = 0; i < PARTICLE_COUNT; i++) {
    const p = document.createElement('div');
    p.className = 'particle';
    // 景深：depth 越大越远——更小、更虚、更慢、更淡，避免生硬的单一形状
    const depth = Math.random();
    const size = 5 + (1 - depth) * 11;
    p.style.left = Math.random() * 100 + '%';
    p.style.width = p.style.height = size.toFixed(1) + 'px';
    p.style.setProperty('--blur', (0.5 + depth * 3.5).toFixed(1) + 'px');
    p.style.setProperty('--op', (0.16 + (1 - depth) * 0.34).toFixed(2));
    p.style.setProperty('--drift', (Math.random() * 170 - 85).toFixed(0) + 'px');
    p.style.animationDuration = (17 + depth * 13 + Math.random() * 8).toFixed(1) + 's';
    p.style.animationDelay = (-Math.random() * 34).toFixed(1) + 's';
    bgLayer.appendChild(p);
  }
}

function setSeason(season) {
  document.body.classList.remove('season-spring', 'season-summer', 'season-autumn', 'season-winter');
  if (season) document.body.classList.add('season-' + season);
  document.body.dataset.season = season || '';
}

/* ---------- 当前节气 ---------- */

function getCurrentTerm(terms, period = solarTermPeriod(store.termTimes)) {
  if (!period.current || !Array.isArray(terms)) return null;
  return terms.find(term => term.name === period.current.name) || null;
}

let todayTimer;
let todayCalOpen = false;
let todayCalView = null;
let todayCalDayKey = '';
let todayCalTimer = null;
let lastTodayTermId = null;
let coverSeasonTimer = 0;
let coverSeasonObserver = null;

function todayNowText(now) {
  return `现在 ${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日 星期${'日一二三四五六'[now.getDay()]} ${pad2(now.getHours())}:${pad2(now.getMinutes())}`;
}

/** 把年表中的交节时刻按北京日期归档：YYYY-MM-DD → [{ name, id }] */
function termDateMap() {
  const map = new Map();
  const add = (name, iso) => {
    if (typeof iso !== 'string' || iso.length < 10) return;
    const key = iso.slice(0, 10);
    const term = (store.terms || []).find(t => t.name === name);
    const list = map.get(key) || [];
    if (!list.some(x => x.name === name)) list.push({ name, id: term ? term.id : '' });
    map.set(key, list);
  };
  const years = (store.termTimes && store.termTimes.years) || {};
  Object.entries(years).forEach(([, list]) => {
    Object.entries(list || {}).forEach(([name, iso]) => add(name, iso));
  });
  if (store.termTimes && store.termTimes.precedingWinterSolstice) {
    add('冬至', store.termTimes.precedingWinterSolstice);
  }
  return map;
}

function termYearBounds() {
  const keys = Object.keys((store.termTimes && store.termTimes.years) || {}).map(Number).filter(Number.isFinite);
  if (!keys.length) return { minYear: 2020, maxYear: 2028 };
  return { minYear: Math.min(...keys), maxYear: Math.max(...keys) };
}

/* 日历节日：公历固定节日 + 农历传统节日（statutory 为法定节假日） */
const SOLAR_FESTIVALS = {
  '01-01': { name: '元旦', statutory: true },
  '03-08': { name: '妇女节' },
  '03-12': { name: '植树节' },
  '05-01': { name: '劳动节', statutory: true },
  '05-04': { name: '青年节' },
  '06-01': { name: '儿童节' },
  '07-01': { name: '建党节' },
  '08-01': { name: '建军节' },
  '09-10': { name: '教师节' },
  '10-01': { name: '国庆节', statutory: true }
};
const LUNAR_FESTIVALS = {
  '1-1': { name: '春节', statutory: true },
  '1-15': { name: '元宵节' },
  '2-2': { name: '龙抬头' },
  '5-5': { name: '端午节', statutory: true },
  '7-7': { name: '七夕' },
  '7-15': { name: '中元节' },
  '8-15': { name: '中秋节', statutory: true },
  '9-9': { name: '重阳节' },
  '12-8': { name: '腊八节' },
  '12-23': { name: '小年' }
};

/** 读取某天的农历月日（Intl 中国历输出如「腊月8日」「闰六月1日」） */
function lunarParts(date) {
  try {
    const s = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { month: 'long', day: 'numeric' }).format(date);
    const m = /^(闰)?(.+?月)(\d{1,2})日$/.exec(s);
    if (!m) return null;
    const names = {
      '正月': 1, '二月': 2, '三月': 3, '四月': 4, '五月': 5, '六月': 6,
      '七月': 7, '八月': 8, '九月': 9, '十月': 10, '十一月': 11, '冬月': 11, '腊月': 12, '十二月': 12
    };
    const month = names[m[2]];
    return month ? { leap: !!m[1], month, day: Number(m[3]) } : null;
  } catch (e) {
    return null;
  }
}

const LUNAR_MONTH_NAMES = {
  1: '正月', 2: '二月', 3: '三月', 4: '四月', 5: '五月', 6: '六月',
  7: '七月', 8: '八月', 9: '九月', 10: '十月', 11: '冬月', 12: '腊月'
};

/** 日历格里的农历小字：初一显示月名（含闰月），其余显示农历日 */
function lunarDayLabel(parts) {
  if (!parts) return '';
  if (parts.day === 1) return `${parts.leap ? '闰' : ''}${LUNAR_MONTH_NAMES[parts.month] || ''}`;
  return cnLunarDay(parts.day);
}

/** 某一天的节日列表：公历节日 + 农历节日，腊月最后一天补上除夕 */
function festivalsOfDate(year, month, day) {
  const list = [];
  const solar = SOLAR_FESTIVALS[`${pad2(month)}-${pad2(day)}`];
  if (solar) list.push(solar);
  const lunar = lunarParts(new Date(year, month - 1, day, 12));
  if (lunar && !lunar.leap) {
    const fest = LUNAR_FESTIVALS[`${lunar.month}-${lunar.day}`];
    if (fest) list.push(fest);
    if (lunar.month === 12) {
      const next = lunarParts(new Date(year, month - 1, day + 1, 12));
      if (next && !next.leap && next.month === 1 && next.day === 1) list.push({ name: '除夕', statutory: true });
    }
  }
  return list;
}

function todayCalendarHtml() {
  const now = new Date();
  if (!todayCalView) todayCalView = { year: now.getFullYear(), month: now.getMonth() + 1 };
  const { year, month } = todayCalView;
  const bounds = termYearBounds();
  const canPrev = year > bounds.minYear || month > 1;
  const canNext = year < bounds.maxYear || month < 12;
  const termMap = termDateMap();
  const lead = (new Date(year, month - 1, 1).getDay() + 6) % 7; // 周一为一周之始
  const days = new Date(year, month, 0).getDate();
  const cells = [];
  let cellIndex = 0;
  for (let i = 0; i < lead; i++) cells.push(`<span class="cal-day is-blank" aria-hidden="true" style="--i:${cellIndex++}"></span>`);
  for (let d = 1; d <= days; d++) {
    const key = `${year}-${pad2(month)}-${pad2(d)}`;
    const terms = termMap.get(key) || [];
    const fests = festivalsOfDate(year, month, d);
    const lunar = lunarDayLabel(lunarParts(new Date(year, month - 1, d, 12)));
    const isToday = now.getFullYear() === year && now.getMonth() + 1 === month && now.getDate() === d;
    const cls = ['cal-day'];
    if (isToday) cls.push('is-today');
    if (terms.length) cls.push('is-term');
    if (fests.length) cls.push('is-fest');
    if (fests.some(f => f.statutory)) cls.push('is-statutory');
    const tags = terms.map(t => t.id
      ? `<a class="cal-term" href="#/term/${esc(t.id)}" title="查看${esc(t.name)}节气资料">${esc(t.name)}</a>`
      : `<span class="cal-term">${esc(t.name)}</span>`).join('');
    const festTags = fests.map(f =>
      `<span class="cal-fest${f.statutory ? ' is-statutory' : ''}">${esc(f.name)}</span>`).join('');
    cells.push(`<span class="${cls.join(' ')}" data-date="${key}" style="--i:${cellIndex++}">
      <span class="cal-date"><span class="cal-num">${d}</span>${lunar ? `<span class="cal-lunar">${esc(lunar)}</span>` : ''}</span>${isToday ? '<span class="cal-today-mark">今</span>' : ''}${tags}${festTags}</span>`);
  }
  const isCurrentMonth = year === now.getFullYear() && month === now.getMonth() + 1;
  const curTerm = getCurrentTerm(store.terms, solarTermPeriod(store.termTimes));
  return `
    <div class="today-cal-backdrop" data-cal-close></div>
    <div class="today-cal-panel" role="dialog" aria-modal="true" aria-label="节气日历">
      <div class="cal-head">
        <button type="button" class="cal-nav" data-cal-nav="-1"${canPrev ? '' : ' disabled'} aria-label="上个月">‹</button>
        <div class="cal-title">${year} 年 ${month} 月${isCurrentMonth ? '<small>本月</small>' : ''}</div>
        <button type="button" class="cal-nav" data-cal-nav="1"${canNext ? '' : ' disabled'} aria-label="下个月">›</button>
        <button type="button" class="cal-close" data-cal-close aria-label="关闭日历">×</button>
      </div>
      <div class="cal-week">${['一', '二', '三', '四', '五', '六', '日'].map(x => `<span>${x}</span>`).join('')}</div>
      <div class="cal-grid">${cells.join('')}</div>
      <div class="cal-foot">
        <span>今天 ${now.getMonth() + 1} 月 ${now.getDate()} 日 · 农历${esc(lunarDateText(now) || '—')} · ${curTerm ? `当前节气 ${esc(curTerm.name)}` : '节气资料未覆盖'}</span>
        <span class="cal-legend"><i class="is-term"></i>节气<i class="is-fest"></i>节日</span>
        ${!isCurrentMonth ? '<button type="button" class="cal-today" data-cal-today>回到本月</button>' : ''}
      </div>
    </div>`;
}

function renderTodayCalendar(enter = false) {
  const cal = document.getElementById('today-calendar');
  if (!cal) return;
  const wasOpen = !cal.hidden && todayCalOpen;
  if (!cal.dataset.bound) {
    cal.dataset.bound = '1';
    cal.addEventListener('click', e => {
      if (e.target.closest('[data-cal-close]')) { closeTodayCalendar(); return; }
      if (e.target.closest('[data-cal-today]')) {
        const now = new Date();
        todayCalView = { year: now.getFullYear(), month: now.getMonth() + 1 };
        renderTodayCalendar();
        return;
      }
      const nav = e.target.closest('[data-cal-nav]');
      if (nav) { shiftTodayCal(Number(nav.dataset.calNav)); return; }
      if (e.target.closest('a.cal-term')) closeTodayCalendar();
    });
  }
  cal.innerHTML = todayCalendarHtml();
  cal.hidden = !todayCalOpen;
  if (wasOpen && !enter) {
    cal.querySelector('.today-cal-backdrop')?.classList.add('no-enter');
    cal.querySelector('.today-cal-panel')?.classList.add('no-enter');
  }
  const now = new Date();
  todayCalDayKey = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
}

function toggleTodayCalendar() {
  const btn = document.getElementById('today-card-btn');
  const arrow = btn && btn.querySelector('.today-arrow');
  if (todayCalOpen) {
    closeTodayCalendar();
    return;
  }
  window.clearTimeout(todayCalTimer);
  todayCalOpen = true;
  const cal = document.getElementById('today-calendar');
  if (btn) btn.setAttribute('aria-expanded', 'true');
  if (arrow) arrow.textContent = '▾';
  if (cal) cal.classList.remove('is-closing');
  const now = new Date();
  if (!todayCalView) todayCalView = { year: now.getFullYear(), month: now.getMonth() + 1 };
  renderTodayCalendar(true);
}

function closeTodayCalendar(instant = false) {
  if (!todayCalOpen) return;
  todayCalOpen = false;
  const btn = document.getElementById('today-card-btn');
  const cal = document.getElementById('today-calendar');
  if (btn) btn.setAttribute('aria-expanded', 'false');
  const arrow = btn && btn.querySelector('.today-arrow');
  if (arrow) arrow.textContent = '→';
  if (!cal) return;
  window.clearTimeout(todayCalTimer);
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (instant || reduce) {
    cal.classList.remove('is-closing');
    cal.hidden = true;
    return;
  }
  cal.classList.add('is-closing');
  todayCalTimer = window.setTimeout(() => {
    cal.classList.remove('is-closing');
    if (!todayCalOpen) cal.hidden = true;
  }, 230);
}

function shiftTodayCal(delta) {
  if (!todayCalView) return;
  let year = todayCalView.year, month = todayCalView.month + delta;
  if (month < 1) { month = 12; year -= 1; }
  if (month > 12) { month = 1; year += 1; }
  const bounds = termYearBounds();
  if (year < bounds.minYear || year > bounds.maxYear) return;
  todayCalView = { year, month };
  renderTodayCalendar();
}

function bindTodayTerm() {
  const slot = document.getElementById('today-term');
  if (!slot || slot.dataset.bound) return;
  slot.dataset.bound = '1';
  slot.addEventListener('click', e => {
    if (e.target.closest('#today-card-btn')) { toggleTodayCalendar(); return; }
  });
}

function refreshToday() {
  window.clearTimeout(todayTimer);
  refreshTodayPanel();

  const period = solarTermPeriod(store.termTimes);
  const term = getCurrentTerm(store.terms, period);
  const start = term ? period.current.start : '';
  const now = new Date();

  /* 跨节气的瞬间刷新整页，保证各板块与真实时间一致 */
  if (lastTodayTermId && term && term.id !== lastTodayTermId) {
    lastTodayTermId = term.id;
    render();
    return;
  }
  lastTodayTermId = term ? term.id : '';

  const slot = document.getElementById('today-term');
  if (!slot) return;
  bindTodayTerm();

  if (slot.dataset.start !== start) {
    slot.dataset.start = start;
    slot.innerHTML = term ? `
      <button type="button" class="today-card" id="today-card-btn" aria-expanded="${todayCalOpen}" aria-controls="today-calendar">
        <span class="today-k">今日节气</span><span class="today-v">${esc(term.name)}</span>
        <time class="today-d" datetime="${esc(start)}">北京时间 ${esc(start.slice(0, 16).replace('T', ' '))} 交节</time>
        <span class="today-arrow" aria-hidden="true">${todayCalOpen ? '▾' : '→'}</span>
        <span class="today-now" id="today-now"></span>
      </button>` : '<span class="today-card"><span class="today-k">今日节气</span><span class="today-d">资料未覆盖</span></span>';
    document.querySelectorAll('.term-card').forEach(card => {
      const active = card.dataset.termId === term?.id;
      card.classList.toggle('current', active);
      card.querySelector('.tc-now').hidden = !active;
    });
    if (term && todayCalOpen) renderTodayCalendar();
  }

  const nowEl = document.getElementById('today-now');
  if (nowEl) nowEl.textContent = todayNowText(now);

  if (todayCalOpen) {
    const key = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
    if (key !== todayCalDayKey) renderTodayCalendar();
  }

  if (period.nextAt !== null) {
    // 浏览器的单次定时器最长约 24.8 天，唤醒后总是重读当前时钟。
    todayTimer = window.setTimeout(refreshToday, Math.min(period.nextAt - Date.now(), 2147483647));
  }
}

/* ---------- 封面 ---------- */

/* 封面四时轮换：与四季板块共用四张水墨底图，按节气时令自动流转 */
const COVER_SEASONS = [
  { key: 'spring', cn: '春', line: '桃柳初绽 · 万物萌动' },
  { key: 'summer', cn: '夏', line: '荷风送爽 · 万物并秀' },
  { key: 'autumn', cn: '秋', line: '枫红柿熟 · 万物归藏' },
  { key: 'winter', cn: '冬', line: '梅雪相映 · 蛰伏待春' }
];
const COVER_SEASON_ORDER = ['spring', 'summer', 'autumn', 'winter'];

function sectionCover() {
  const terms = store.terms || [];
  const strip = terms.map(t => `<span>${esc(t.name)}</span>`).join('');
  const initialKey = COVER_SEASON_ORDER.includes(defaultMapSeason()) ? defaultMapSeason() : 'spring';
  const initial = COVER_SEASONS.find(s => s.key === initialKey) || COVER_SEASONS[0];

  return `
    <section class="panel panel-cover" data-season="" data-title="封面" data-cover-season="${initial.key}">
      <div class="cover-seasons-art" aria-hidden="true">
        ${COVER_SEASONS.map(s => `<span class="cover-season-layer${s.key === initial.key ? ' is-active' : ''}" data-cover-season="${s.key}"></span>`).join('')}
      </div>
      <span class="cover-stars" aria-hidden="true"></span>
      <span class="cover-sun" aria-hidden="true"></span>
      <div class="cover-moon" aria-hidden="true">
        <span class="moon-halo"></span>
        <svg viewBox="-50 -50 100 100">
          <defs>
            <radialGradient id="moon-lit-grad" cx="38%" cy="34%" r="74%">
              <stop offset="0%" stop-color="#fdf6e3"/>
              <stop offset="52%" stop-color="#f0e4c7"/>
              <stop offset="100%" stop-color="#c9ba97"/>
            </radialGradient>
            <radialGradient id="moon-dark-grad" cx="42%" cy="38%" r="72%">
              <stop offset="0%" stop-color="#252b38"/>
              <stop offset="78%" stop-color="#12161f" stop-opacity=".82"/>
              <stop offset="100%" stop-color="#12161f" stop-opacity=".28"/>
            </radialGradient>
            <filter id="moon-soft" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation=".7"/>
            </filter>
            <filter id="moon-feather" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="2.6"/>
            </filter>
            <clipPath id="moon-disc"><circle r="44"/></clipPath>
          </defs>
          <g filter="url(#moon-feather)">
            <circle r="44" fill="url(#moon-dark-grad)"/>
            <g clip-path="url(#moon-disc)">
              <path id="moon-lit" class="moon-lit" fill="url(#moon-lit-grad)" filter="url(#moon-soft)" d=""/>
              <g fill="#8a8068" opacity=".16">
                <circle cx="-17" cy="-12" r="6.2"/>
                <circle cx="-8" cy="11" r="4.6"/>
                <circle cx="15" cy="-20" r="3.4"/>
                <circle cx="18" cy="14" r="5.4"/>
                <circle cx="2" cy="27" r="3"/>
                <circle cx="-25" cy="18" r="2.6"/>
                <circle cx="27" cy="-5" r="2.2"/>
                <circle cx="-3" cy="-27" r="2"/>
              </g>
            </g>
          </g>
        </svg>
      </div>
      <span class="cover-side cover-side-left" aria-hidden="true">春生夏长</span>
      <span class="cover-side cover-side-right" aria-hidden="true">秋收冬藏</span>
      <div class="cover-inner">
        <p class="eyebrow anim-item" style="--i:0">中国人的时间智慧 · 二十四节气</p>
        <h2 class="cover-title anim-item" style="--i:1">时序知微</h2>
        <div class="cover-ornament anim-item" style="--i:2" aria-hidden="true"><i></i><b></b><i></i></div>
        <p class="cover-motto anim-item" style="--i:3">察时序之变，知天地精微</p>
        <div class="cover-season-rail anim-item" style="--i:4" role="group" aria-label="四时轮换">
          ${COVER_SEASONS.map(s => `<button type="button" class="cover-season-btn" data-cover-season="${s.key}"
            aria-pressed="${s.key === initial.key}" title="${esc(s.cn)} · ${esc(s.line)}">${s.cn}</button>`).join('')}
        </div>
        <p class="cover-season-line anim-item" style="--i:5" id="cover-season-line">${esc(initial.line)}</p>
        <div id="today-term" class="anim-item" style="--i:6" aria-live="polite"></div>
      </div>
      <div class="today-calendar" id="today-calendar" hidden></div>
      <div class="term-strip" aria-hidden="true"><div class="term-strip-track">${strip}${strip}</div></div>
      <p class="scroll-hint">向下滚动</p>
    </section>`;
}

function stopCoverSeasons() {
  if (coverSeasonTimer) {
    window.clearInterval(coverSeasonTimer);
    coverSeasonTimer = 0;
  }
  if (coverSeasonObserver) {
    coverSeasonObserver.disconnect();
    coverSeasonObserver = null;
  }
}

/** 封面四时轮换：点击切换 + 自动流转；悬停、键盘聚焦、离屏或减少动态时暂停 */
function setupCoverSeasons(container) {
  stopCoverSeasons();
  const cover = container.querySelector('.panel-cover');
  if (!cover) return;
  const buttons = [...cover.querySelectorAll('.cover-season-btn')];
  const line = cover.querySelector('#cover-season-line');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let current = cover.dataset.coverSeason || 'spring';
  let paused = false;
  let inView = true;

  function paint(key) {
    current = key;
    cover.dataset.coverSeason = key;
    cover.querySelectorAll('.cover-season-layer').forEach(layer => {
      layer.classList.toggle('is-active', layer.dataset.coverSeason === key);
    });
    buttons.forEach(btn => {
      const on = btn.dataset.coverSeason === key;
      btn.setAttribute('aria-pressed', String(on));
      btn.classList.toggle('is-active', on);
    });
    const meta = COVER_SEASONS.find(s => s.key === key);
    if (line && meta) line.textContent = meta.line;
  }

  buttons.forEach(btn => {
    btn.addEventListener('click', () => {
      paint(btn.dataset.coverSeason);
      restart();
    });
  });

  const rail = cover.querySelector('.cover-season-rail');
  rail?.addEventListener('pointerenter', () => { paused = true; });
  rail?.addEventListener('pointerleave', () => { paused = false; });
  rail?.addEventListener('focusin', () => { paused = true; });
  rail?.addEventListener('focusout', () => { paused = false; });

  function restart() {
    if (coverSeasonTimer) {
      window.clearInterval(coverSeasonTimer);
      coverSeasonTimer = 0;
    }
    if (reduced) return;
    coverSeasonTimer = window.setInterval(() => {
      if (paused || document.hidden || !inView) return;
      const index = COVER_SEASON_ORDER.indexOf(current);
      paint(COVER_SEASON_ORDER[(index + 1) % COVER_SEASON_ORDER.length]);
    }, 6500);
  }

  coverSeasonObserver = new IntersectionObserver(entries => {
    inView = entries[0]?.isIntersecting ?? true;
  }, { threshold: 0.2 });
  coverSeasonObserver.observe(cover);

  paint(current);
  restart();
}

/* ---------- 今日仪表盘 ---------- */

function sectionToday() {
  return `
    <section class="panel panel-today" data-season="" data-title="今日">
      <div class="today-dash">
        <header class="today-dash-head anim-item" style="--i:0">
          <div>
            <p class="eyebrow">TODAY · 时序知微</p>
            <div class="dash-date">
              <span class="dash-day" id="dash-day">—</span>
              <div class="dash-date-meta">
                <span class="dash-week" id="dash-week">正在读取今日</span>
                <span class="dash-lunar" id="dash-lunar"></span>
              </div>
            </div>
          </div>
          <p class="dash-note">昼看日行，夜观月相<br>顺时起居，不违农时</p>
        </header>
        <div class="dash-grid anim-item" id="dash-grid" style="--i:1"></div>
        <p class="dash-foot anim-item" style="--i:2">节气以太阳黄经每十五度划分，全国同一时刻交节
          <a class="text-link" href="#/compare">看同一天南北的差别 →</a>
          <a class="text-link" href="#/seals">集今日节气印章 →</a></p>
      </div>
    </section>`;
}

function dashCards(now, period, term, progress) {
  if (!term || !progress) {
    return `<article class="dash-card dash-wide"><span class="dash-k">今日</span>
      <p class="dash-empty">交节资料尚未覆盖，暂无法计算今日节气。</p></article>`;
  }

  const terms = store.terms || [];
  const next = terms[(terms.indexOf(term) + 1) % terms.length];
  const sun = solarDay(now, 39.92, 116.43);
  const moon = moonInfo(now);
  const age = moon.phase * MOON_SYNODIC;
  const toFull = ((0.5 - moon.phase + 1) % 1) * MOON_SYNODIC;
  const houText = term.phenology[progress.hou] ? stripHou(term.phenology[progress.hou]) : '';
  const food = term.foods[0] || '';
  const custom = term.customs[0] ? customLabel(term.customs[0]) : '';
  const book = (store.bookExcerpts || {})[term.id];
  const bookLead = book?.explain?.split(/\n+/).filter(Boolean)[0] || '';

  return `
    <article class="dash-card dash-term">
      <span class="dash-k">当前节气</span>
      <div class="dash-term-row">
        <span class="dash-term-name">${esc(term.name)}</span>
        <span class="dash-long">太阳黄经 ${Math.round(solarLongitude(now))}°</span>
      </div>
      <span class="dash-hou" title="古人把每个节气约十五天分为三候，每候约五天，各以一种物候变化作为候应">${HOU_LABELS[progress.hou]} · ${esc(houText || '候应资料未覆盖')}</span>
      <div class="dash-bar" role="progressbar" aria-label="节气进度" aria-valuemin="0" aria-valuemax="100"
        aria-valuenow="${Math.round(progress.ratio * 100)}"><i style="width:${(progress.ratio * 100).toFixed(1)}%"></i></div>
      <span class="dash-sub">${esc(dateTimeText(period.current.start))} 交节 ｜ 已过 ${Math.floor(progress.daysIn)} 天，距${esc(next?.name || '下一节气')}剩 ${Math.ceil(progress.daysLeft)} 天</span>
    </article>

    <article class="dash-card">
      <span class="dash-k">太阳 · 北京 39.9°N</span>
      <dl class="dash-sun">
        <div><dt>日出</dt><dd>${clockText(sun.sunrise)}</dd></div>
        <div><dt>日落</dt><dd>${clockText(sun.sunset)}</dd></div>
        <div><dt>昼长</dt><dd>${spanText(sun.dayLength)}</dd></div>
        <div><dt>正午高度</dt><dd>${sun.noonAltitude.toFixed(1)}°</dd></div>
      </dl>
    </article>

    <article class="dash-card">
      <span class="dash-k">下一节气</span>
      <span class="dash-strong">${esc(next?.name || '—')}</span>
      <span class="dash-sub">${esc(dateTimeText(period.nextAt))} 交节${next?.sun ? ` ｜ 黄经 ${esc(next.sun)}°` : ''}</span>
      <span class="dash-count">还有 ${countdownText(period.nextAt - now.getTime())}</span>
    </article>

    <article class="dash-card">
      <span class="dash-k">月相</span>
      <span class="dash-strong">${moon.name}<em>${Math.round(moon.illum * 100)}%</em></span>
      <span class="dash-sub">月龄 ${age.toFixed(1)} 天 ｜ ${toFull < 0.6 ? '今夜满月' : `距满月 ${Math.round(toFull)} 天`}</span>
    </article>

    <article class="dash-card">
      <span class="dash-k">今日食俗</span>
      <span class="dash-food">${food ? foodNoteHtml(food) : '资料未覆盖'}</span>
      <span class="dash-sub">${custom ? `习俗 · ${esc(custom)}` : '循时而食'}</span>
    </article>

    ${bookLead ? `<article class="dash-card dash-wide dash-book">
      <span class="dash-k">节气解读 · 书摘</span>
      <p class="dash-book-text">${esc(bookLead)}</p>
      <a class="text-link" href="#/term/${esc(term.id)}">读完整解读 →</a>
    </article>` : ''}`;
}

/* 天气预报：地点可定位或手动切换，坐标随选择记在本地 */
const WEATHER_CITIES = [
  ['杭州', 120.15, 30.27], ['北京', 116.41, 39.90], ['天津', 117.20, 39.13],
  ['石家庄', 114.51, 38.04], ['太原', 112.55, 37.87], ['呼和浩特', 111.75, 40.84],
  ['沈阳', 123.43, 41.80], ['长春', 125.32, 43.82], ['哈尔滨', 126.53, 45.80],
  ['上海', 121.47, 31.23], ['南京', 118.80, 32.06], ['合肥', 117.23, 31.82],
  ['福州', 119.30, 26.08], ['南昌', 115.86, 28.68], ['济南', 117.12, 36.65],
  ['郑州', 113.63, 34.75], ['武汉', 114.30, 30.60], ['长沙', 112.94, 28.23],
  ['广州', 113.26, 23.13], ['南宁', 108.37, 22.82], ['海口', 110.20, 20.04],
  ['重庆', 106.55, 29.56], ['成都', 104.07, 30.57], ['贵阳', 106.63, 26.65],
  ['昆明', 102.71, 25.04], ['拉萨', 91.11, 29.65], ['西安', 108.94, 34.34],
  ['兰州', 103.83, 36.06], ['西宁', 101.78, 36.62], ['银川', 106.23, 38.49],
  ['乌鲁木齐', 87.62, 43.82], ['台北', 121.56, 25.03], ['香港', 114.17, 22.32],
  ['澳门', 113.54, 22.20], ['三亚', 109.51, 18.25]
];
const WEATHER_KEY = 'solar-terms-weather-city';
const WEATHER_CODES = {
  0: '晴', 1: '晴间多云', 2: '多云', 3: '阴', 45: '雾', 48: '雾凇',
  51: '毛毛雨', 53: '毛毛雨', 55: '毛毛雨', 56: '冻毛毛雨', 57: '冻毛毛雨',
  61: '小雨', 63: '中雨', 65: '大雨', 66: '冻雨', 67: '冻雨',
  71: '小雪', 73: '中雪', 75: '大雪', 77: '米雪',
  80: '阵雨', 81: '阵雨', 82: '强阵雨', 85: '阵雪', 86: '阵雪',
  95: '雷阵雨', 96: '雷阵雨伴冰雹', 99: '雷阵雨伴冰雹'
};

function weatherLabel(code) {
  return WEATHER_CODES[code] || '天气变化';
}

/** 天气现象对应的简化符号，用于地图与预报卡片 */
function weatherIcon(code) {
  if (code === 0) return '☀';
  if (code === 1 || code === 2) return '⛅';
  if (code === 3) return '☁';
  if (code === 45 || code === 48) return '≋';
  if (code >= 51 && code <= 57) return '🌦';
  if (code >= 61 && code <= 67) return '🌧';
  if (code >= 71 && code <= 77) return '❄';
  if (code >= 80 && code <= 82) return '🌧';
  if (code >= 85 && code <= 86) return '❄';
  if (code >= 95) return '⛈';
  return '☁';
}

/* 气温色阶：紫蓝（严寒）→ 青绿（凉）→ 黄橙（暖）→ 红（炎热） */
const TEMP_STOPS = [
  [-30, [72, 60, 146]],
  [-20, [92, 96, 198]],
  [-10, [80, 140, 208]],
  [0, [108, 190, 198]],
  [10, [140, 194, 106]],
  [20, [226, 190, 76]],
  [28, [228, 136, 56]],
  [36, [198, 72, 50]]
];

function tempColor(temp) {
  const t = Number(temp);
  if (!Number.isFinite(t)) return '#cfd3c4';
  if (t <= TEMP_STOPS[0][0]) return `rgb(${TEMP_STOPS[0][1].join(',')})`;
  for (let i = 1; i < TEMP_STOPS.length; i++) {
    const [t1, c1] = TEMP_STOPS[i];
    const [t0, c0] = TEMP_STOPS[i - 1];
    if (t <= t1) {
      const k = (t - t0) / (t1 - t0);
      const mix = c0.map((v, j) => Math.round(v + (c1[j] - v) * k));
      return `rgb(${mix.join(',')})`;
    }
  }
  return `rgb(${TEMP_STOPS[TEMP_STOPS.length - 1][1].join(',')})`;
}

let weatherMapCache = null;
let weatherMapPromise = null;
function fetchWeatherMap() {
  if (weatherMapCache) return Promise.resolve(weatherMapCache);
  if (!weatherMapPromise) {
    weatherMapPromise = fetch('/api/weather/map', { cache: 'no-store' })
      .then(response => response.json().then(data => {
        if (!response.ok) throw new Error(data.message || '天气地图服务暂时不可用。');
        weatherMapCache = data;
        return data;
      }))
      .catch(error => { weatherMapPromise = null; throw error; });
  }
  return weatherMapPromise;
}

function weatherLegendHtml(data) {
  const cities = (data && data.cities) || [];
  const temps = cities.map(c => Number(c.temp)).filter(Number.isFinite);
  const min = temps.length ? Math.round(Math.min(...temps)) : -20;
  const max = temps.length ? Math.round(Math.max(...temps)) : 35;
  const stamp = data && data.fetched ? new Date(data.fetched * 1000) : new Date();
  const timeText = `${pad2(stamp.getHours())}:${pad2(stamp.getMinutes())}`;
  const gradient = 'linear-gradient(90deg,#483c92,#5c60c6,#508cd0,#6cbec6,#8cc26a,#e2be4c,#e48838,#c64832)';
  return `<span class="map-legend-label">当前气温</span>
    <span class="map-temp-scale"><i style="background:${gradient}"></i><em>${min}°</em><em>${max}°</em></span>
    <span><i class="is-weather"></i>城市天气（悬停看详情）</span>
    <span class="map-weather-time">数据 Open-Meteo · ${timeText} 更新</span>`;
}

function weatherCity() {
  try {
    const saved = JSON.parse(localStorage.getItem(WEATHER_KEY) || 'null');
    if (saved && Number.isFinite(saved.lat) && Number.isFinite(saved.lon)
      && Math.abs(saved.lat) <= 90 && Math.abs(saved.lon) <= 180) return saved;
  } catch (error) { /* 本地记录损坏时回到默认城市 */ }
  const [name, lon, lat] = WEATHER_CITIES[0];
  return { name, lat, lon };
}

function saveWeatherCity(city) {
  try { localStorage.setItem(WEATHER_KEY, JSON.stringify(city)); } catch (error) { /* 忽略存储失败 */ }
}

function weatherDayName(iso) {
  const date = new Date(`${iso}T00:00:00`);
  return `周${'日一二三四五六'[date.getDay()]}`;
}

function weatherMarkup(city, data) {
  const now = data.current || {};
  const days = (data.daily || []).slice(1, 3).map(day => `
    <li><span>${weatherDayName(day.date)}</span><span>${weatherLabel(day.code)}</span>
      <span class="weather-range">${Math.round(day.min)}° / ${Math.round(day.max)}°</span></li>`).join('');
  return `
    <div class="weather-now">
      <span class="weather-temp">${Math.round(now.temp)}<em>℃</em></span>
      <div class="weather-copy">
        <strong>${weatherLabel(now.code)}</strong>
        <span class="dash-sub">${esc(city.name)} · 体感 ${Math.round(now.feels)}℃ · 湿度 ${now.humidity}% · 风 ${Math.round(now.wind)} km/h</span>
      </div>
    </div>
    <ul class="weather-days">${days}</ul>
    <p class="weather-source">数据来源 Open-Meteo，仅供出行参考</p>`;
}

function fetchWeather(city) {
  return fetch(`/api/weather?lat=${city.lat}&lon=${city.lon}`, { cache: 'no-store' })
    .then(response => response.json().then(data => {
      if (!response.ok) throw new Error(data.message || '天气服务暂时不可用。');
      return data;
    }));
}

function locateCity(button, onCity, onError) {
  if (!navigator.geolocation) {
    onError('此浏览器不支持定位，请手动选择城市。');
    return;
  }
  button.disabled = true;
  navigator.geolocation.getCurrentPosition(position => {
    button.disabled = false;
    const city = {
      name: '当前位置',
      lat: Number(position.coords.latitude.toFixed(3)),
      lon: Number(position.coords.longitude.toFixed(3))
    };
    saveWeatherCity(city);
    onCity(city);
  }, () => {
    button.disabled = false;
    onError('定位未获授权，可在地图板块手动选择城市。');
  }, { timeout: 8000, maximumAge: 600000 });
}

function fillWeatherSelect(select, city) {
  if (!select) return;
  if (!select.options.length) {
    select.innerHTML = WEATHER_CITIES.map(([name], i) => `<option value="${i}">${name}</option>`).join('')
      + '<option value="custom">当前位置</option>';
  }
  const index = WEATHER_CITIES.findIndex(([name]) => name === city.name);
  select.value = index >= 0 ? String(index) : 'custom';
}

function loadMapWeather(force = false) {
  const card = document.getElementById('map-weather');
  if (!card) return;
  const body = card.querySelector('.weather-body');
  const select = card.querySelector('#map-weather-city');
  const city = weatherCity();
  fillWeatherSelect(select, city);
  const key = `${city.lat.toFixed(3)},${city.lon.toFixed(3)}`;
  if (!force && card.dataset.city === key) return;
  card.dataset.city = key;
  body.innerHTML = '<p class="dash-sub">正在获取天气…</p>';
  fetchWeather(city).then(data => {
    if (card.dataset.city !== key) return;
    body.innerHTML = weatherMarkup(city, data);
  }).catch(error => {
    if (card.dataset.city !== key) return;
    body.innerHTML = `<p class="dash-sub">${esc(error.message || '天气服务暂时不可用。')}</p>`;
  });
}

function initMapWeather() {
  const card = document.getElementById('map-weather');
  if (!card || card.dataset.wired) return;
  card.dataset.wired = '1';
  const select = card.querySelector('#map-weather-city');
  select?.addEventListener('change', () => {
    const index = Number(select.value);
    if (!Number.isInteger(index) || !WEATHER_CITIES[index]) return;
    const [name, lon, lat] = WEATHER_CITIES[index];
    saveWeatherCity({ name, lat, lon });
    loadMapWeather(true);
    mapWeatherSync?.();
  });
  card.querySelector('#map-weather-locate')?.addEventListener('click', event => {
    const body = card.querySelector('.weather-body');
    body.innerHTML = '<p class="dash-sub">正在定位…</p>';
    locateCity(event.currentTarget, () => {
      fillWeatherSelect(select, weatherCity());
      loadMapWeather(true);
      mapWeatherSync?.();
    }, message => { body.innerHTML = `<p class="dash-sub">${esc(message)}</p>`; });
  });
  loadMapWeather();
}

function refreshTodayPanel() {
  const grid = document.getElementById('dash-grid');
  if (!grid) return;

  const now = new Date();
  const period = solarTermPeriod(store.termTimes);
  const term = getCurrentTerm(store.terms, period);
  const progress = termProgress(period);
  const key = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}-${period.current?.start || ''}`;

  if (grid.dataset.key !== key) {
    grid.dataset.key = key;
    const dayEl = document.getElementById('dash-day');
    const weekEl = document.getElementById('dash-week');
    const lunarEl = document.getElementById('dash-lunar');
    if (dayEl) dayEl.textContent = pad2(now.getDate());
    if (weekEl) weekEl.textContent = `${now.getFullYear()} 年 ${now.getMonth() + 1} 月 · 星期${'日一二三四五六'[now.getDay()]}`;
    if (lunarEl) {
      const lunar = lunarDateText(now);
      lunarEl.textContent = lunar ? `农历${lunar}` : '';
    }
    grid.innerHTML = dashCards(now, period, term, progress);
  } else if (term && progress) {
    /* 同一日内按真实时钟刷新倒计时、黄经、候应与进度 */
    const terms = store.terms || [];
    const next = terms[(terms.indexOf(term) + 1) % terms.length];
    const longEl = grid.querySelector('.dash-term .dash-long');
    if (longEl) longEl.textContent = `太阳黄经 ${Math.round(solarLongitude(now))}°`;
    const houEl = grid.querySelector('.dash-term .dash-hou');
    if (houEl) houEl.textContent = `${HOU_LABELS[progress.hou]} · ${stripHou(term.phenology[progress.hou] || '') || '候应资料未覆盖'}`;
    const subEl = grid.querySelector('.dash-term .dash-sub');
    if (subEl) subEl.textContent = `${dateTimeText(period.current.start)} 交节 ｜ 已过 ${Math.floor(progress.daysIn)} 天，距${next?.name || '下一节气'}剩 ${Math.ceil(progress.daysLeft)} 天`;
    const countEl = grid.querySelector('.dash-count');
    if (countEl) countEl.textContent = `还有 ${countdownText(period.nextAt - now.getTime())}`;
  }

  const bar = grid.querySelector('.dash-bar');
  const fill = bar && bar.querySelector('i');
  if (bar && fill && progress) {
    fill.style.width = `${(progress.ratio * 100).toFixed(1)}%`;
    bar.setAttribute('aria-valuenow', String(Math.round(progress.ratio * 100)));
  }
}

/* ---------- 昼夜与月相 ---------- */

const THEME_KEY = 'solar-terms-theme';
let skyTimer;

/** 太阳 6 时东升、18 时西落；夜间按 18 时到次日 6 时推进 */
function skyProgress(date) {
  const h = date.getHours() + date.getMinutes() / 60;
  const isDay = h >= 6 && h < 18;
  const dayT = Math.min(1, Math.max(0, (h - 6) / 12));
  const nightH = h >= 18 ? h - 18 : h + 6;
  const nightT = Math.min(1, Math.max(0, nightH / 12));
  return { h, isDay, dayT, nightT };
}

const MOON_SYNODIC = 29.530588853;

/** 以 2000-01-06 18:14 UTC 的朔为基准推算月相与照亮比例 */
function moonInfo(date) {
  const knownNew = Date.UTC(2000, 0, 6, 18, 14);
  const days = (date.getTime() - knownNew) / 86400000;
  let phase = (days / MOON_SYNODIC) % 1;
  if (phase < 0) phase += 1;
  const illum = (1 - Math.cos(Math.PI * 2 * phase)) / 2;

  let name = '残月';
  if (phase < 0.03 || phase >= 0.97) name = '新月';
  else if (phase < 0.24) name = '娥眉月';
  else if (phase < 0.26) name = '上弦月';
  else if (phase < 0.47) name = '盈凸月';
  else if (phase < 0.53) name = '满月';
  else if (phase < 0.74) name = '亏凸月';
  else if (phase < 0.76) name = '下弦月';
  return { phase, illum, name };
}

/** 农历日：初一、廿三这类写法 */
function cnLunarDay(d) {
  const n = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十'];
  if (d <= 10) return `初${n[d - 1]}`;
  if (d < 20) return `十${n[d - 11]}`;
  if (d === 20) return '二十';
  if (d < 30) return `廿${n[d - 21]}`;
  return '三十';
}

/** 用浏览器内置中国农历输出，日号转成汉字 */
function lunarDateText(date) {
  try {
    const s = new Intl.DateTimeFormat('zh-CN-u-ca-chinese', { month: 'long', day: 'numeric' }).format(date);
    const m = /^(.+?月)(\d{1,2})日?$/.exec(s);
    return m ? m[1] + cnLunarDay(+m[2]) : s;
  } catch (e) {
    return '';
  }
}

/** 用「亮侧半圆 + 椭圆晨昏线」拼出真实盈亏形状 */
function moonPath(phase) {
  const R = 44;
  const c = Math.cos(phase * Math.PI * 2);
  const rx = Math.max(0.01, Math.abs(c) * R);
  const waxing = phase < 0.5;
  const outerSweep = waxing ? 1 : 0;
  const innerSweep = waxing ? (c > 0 ? 0 : 1) : (c > 0 ? 1 : 0);
  return `M0 ${-R} A${R} ${R} 0 0 ${outerSweep} 0 ${R} A${rx} ${R} 0 0 ${innerSweep} 0 ${-R} Z`;
}

/* ---------- 天文计算：太阳黄经与日出日落 ---------- */

/** 太阳视黄经（度），低精度公式，误差约 0.01 度 */
function solarLongitude(date) {
  const n = (date.getTime() - Date.UTC(2000, 0, 1, 12)) / 86400000;
  const L = 280.460 + 0.9856474 * n;
  const g = (357.528 + 0.9856003 * n) * Math.PI / 180;
  const lambda = L + 1.915 * Math.sin(g) + 0.020 * Math.sin(2 * g);
  return ((lambda % 360) + 360) % 360;
}

/** NOAA 近似：以北京时间返回某地当日日出、日落、昼长与正午太阳高度 */
function solarDay(date, lat, lng) {
  const rad = Math.PI / 180;
  const day = Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) -
    Date.UTC(date.getFullYear(), 0, 1)) / 86400000) + 1;
  const g = 2 * Math.PI / 365 * (day - 1 + 0.5);
  const eqtime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) -
    0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) -
    0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) -
    0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const cosHa = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) -
    Math.tan(lat * rad) * Math.tan(decl);
  const ha = Math.acos(Math.max(-1, Math.min(1, cosHa))) / rad;
  const sunrise = (720 - 4 * (lng + ha) - eqtime + 480 + 1440) % 1440;
  const sunset = (720 - 4 * (lng - ha) - eqtime + 480 + 1440) % 1440;
  return {
    sunrise,
    sunset,
    dayLength: (sunset - sunrise + 1440) % 1440,
    noonAltitude: 90 - Math.abs(lat - decl / rad)
  };
}

function clockText(minutes) {
  const total = Math.round(minutes) % 1440;
  return `${pad2(Math.floor(total / 60))}:${pad2(total % 60)}`;
}

function spanText(minutes) {
  const total = Math.round(Math.abs(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? `${h} 时 ${m} 分` : `${m} 分`;
}

function dateTimeText(value) {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '';
  return `${d.getMonth() + 1}月${d.getDate()}日 ${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

function countdownText(ms) {
  const total = Math.max(0, Math.round(ms / 60000));
  const d = Math.floor(total / 1440);
  const h = Math.floor((total % 1440) / 60);
  const m = total % 60;
  if (d > 0) return `${d} 天 ${h} 小时`;
  if (h > 0) return `${h} 小时 ${m} 分`;
  return `${m} 分`;
}

/** 当前节气已过多久：进度、距下一节气、处第几候 */
function termProgress(period, now = Date.now()) {
  const startAt = period?.current?.at;
  const endAt = period?.nextAt;
  if (!Number.isFinite(startAt) || !Number.isFinite(endAt) || endAt <= startAt) return null;
  const ratio = Math.min(1, Math.max(0, (now - startAt) / (endAt - startAt)));
  return {
    startAt,
    endAt,
    ratio,
    daysIn: (now - startAt) / 86400000,
    daysLeft: Math.max(0, (endAt - now) / 86400000),
    hou: Math.min(2, Math.floor(ratio * 3))
  };
}

function updateSky() {
  const cover = document.querySelector('.panel-cover');
  if (!cover) return;
  const now = new Date();
  const { h, isDay, dayT, nightT } = skyProgress(now);
  const nightTheme = document.body.classList.contains('theme-night');

  /* 白昼模式始终留一轮太阳；入夜后停在地平线附近、光色转淡 */
  const sunT = isDay ? dayT : (h < 6 ? 0.06 : 0.94);
  cover.style.setProperty('--sun-x', `${12 + sunT * 76}%`);
  cover.style.setProperty('--sun-y', `${46 - Math.sin(Math.PI * sunT) * 22}%`);
  cover.style.setProperty('--sun-op', nightTheme ? '0' : (isDay ? '1' : '.55'));

  const moon = moonInfo(now);
  cover.style.setProperty('--moon-x', `${isDay ? 76 : 14 + nightT * 72}%`);
  cover.style.setProperty('--moon-y', `${isDay ? 24 : 58 - Math.sin(Math.PI * nightT) * 32}%`);
  const lit = cover.querySelector('#moon-lit');
  if (lit) lit.setAttribute('d', moonPath(moon.phase));

  refreshTodayPanel();
}

function applyTheme(night) {
  document.body.classList.toggle('theme-night', night);
  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.textContent = night ? '昼' : '夜';
    btn.setAttribute('aria-pressed', String(night));
    btn.setAttribute('aria-label', night ? '切换到白昼模式' : '切换到黑夜模式');
  }
  updateSky();
}

function initTheme() {
  let night = false;
  try { night = localStorage.getItem(THEME_KEY) === 'night'; } catch (e) {}
  applyTheme(night);

  const btn = document.getElementById('theme-toggle');
  if (btn) {
    btn.addEventListener('click', () => {
      const next = !document.body.classList.contains('theme-night');
      applyTheme(next);
      try { localStorage.setItem(THEME_KEY, next ? 'night' : 'day'); } catch (e) {}
    });
  }

  window.clearInterval(skyTimer);
  /* 每 30 秒按真实时钟同步：昼夜与月相、今日仪表盘、封面今日节气与日历 */
  skyTimer = window.setInterval(() => { updateSky(); refreshToday(); }, 30000);
}

/* ---------- 四季板块 ---------- */

function sectionSeason(season) {
  const terms = (store.terms || []).filter(t => t.season === season.key);
  if (terms.length === 0) return '';

  const first = terms[0];
  const last = terms[terms.length - 1];

  const cards = terms.map((t, i) => {
    return `
      <a class="term-card season-${season.key}" data-term-id="${esc(t.id)}" href="#/term/${esc(t.id)}"
         style="--i:${i + 1};
                --wx:${18 + (i * 17) % 42}%; --wy:${34 + (i * 9) % 18}%;
                --wx2:${58 + (i * 13) % 28}%; --wy2:${20 + (i * 7) % 26}%">
        <span class="tc-art" aria-hidden="true"></span>
        <span class="tc-num">${cnNum(t.index + 1)}</span>
        <span class="tc-body">
          <span class="tc-name">${esc(t.name)}</span>
          ${t.phenology[0] ? `<span class="tc-hou">${esc(t.phenology[0])}</span>` : ''}
          <span class="tc-meta">
            <span class="tc-date">${esc(cnDate(t))}</span>
            <span class="tc-now" hidden>今日</span>
          </span>
        </span>
      </a>`;
  }).join('');

  return `
    <section class="panel panel-season season-${season.key}" data-season="${season.key}" data-title="${season.cn}">
      <div class="season-aside">
        <span class="season-glyph">${season.cn}</span>
        <h3 class="season-label">${season.cn}</h3>
        <p class="season-en">${season.en}</p>
        <p class="season-meta">${esc(first.name)} — ${esc(last.name)}</p>
      </div>
      <div class="term-grid">${cards}</div>
    </section>`;
}

/* ---------- 探索板块 ---------- */

function sectionFeatures() {
  const relCount = store.counts.relations;
  const termCount = store.counts.terms;

  return `
    <section class="panel panel-features" data-season="" data-title="探索">
      <div class="features-inner">
        <p class="eyebrow anim-item" style="--i:0">EXPLORE</p>
        <h2 class="features-title anim-item" style="--i:1">继续探索</h2>
        <div class="feature-list">
          <a class="feature-card anim-item" style="--i:2" href="#/relations">
            <span class="feature-no">一</span>
            <span class="feature-main">
              <span class="feature-name">关系图谱</span>
              <span class="feature-desc">节气与物候、习俗、食俗、诗词、农事的节点关系，以及物候相似的节气呼应</span>
            </span>
            <span class="feature-count">${relCount ? `${cnNum(relCount)} 条关系` : '数据未就绪'}</span>
            <span class="feature-arrow">→</span>
          </a>
          <a class="feature-card anim-item" style="--i:3" href="#/qa">
            <span class="feature-no">二</span>
            <span class="feature-main">
              <span class="feature-name">节气问答</span>
              <span class="feature-desc">节气、时令与传统文化的各种问题，都可以直接提问</span>
            </span>
            <span class="feature-count">${termCount ? `${cnNum(termCount)} 条记录` : '数据未就绪'}</span>
            <span class="feature-arrow">→</span>
          </a>
          <a class="feature-card anim-item" style="--i:4" href="#/compare">
            <span class="feature-no">三</span>
            <span class="feature-main">
              <span class="feature-name">地域对比</span>
              <span class="feature-desc">同一天南北两地的日出、昼长、正午太阳与季候物候</span>
            </span>
            <span class="feature-count">${cnNum(COMPARE_CITIES.length)} 座城</span>
            <span class="feature-arrow">→</span>
          </a>
          <a class="feature-card anim-item" style="--i:5" href="#/seals">
            <span class="feature-no">四</span>
            <span class="feature-main">
              <span class="feature-name">节气集章</span>
              <span class="feature-desc">一节气一印，逢交节盖下当日朱印，集满自己的二十四印</span>
            </span>
            <span class="feature-count">二十四印</span>
            <span class="feature-arrow">→</span>
          </a>
        </div>
      </div>
    </section>`;
}

/* ---------- 数据板块 ---------- */

function sectionData() {
  const kg = store.kg;
  const terms = store.terms || [];
  const covered = terms.filter(t =>
    t.relations.phenology.length || t.relations.custom.length ||
    t.relations.food.length || t.relations.poem.length
  ).length;

  const stats = [
    { value: `${cnNum(terms.length)}`, label: '节气记录' },
    { value: kg ? cnNum(kg.stats.nodes) : '—', label: '知识节点' },
    { value: kg ? cnNum(kg.stats.relations) : '—', label: '关系条目' },
    { value: `${cnNum(covered)}<em>／${cnNum(terms.length)}</em>`, label: '关系覆盖' }
  ];

  const cards = `
    ${stats.map(s => `
      <div class="data-stat"><strong>${s.value}</strong><span>${s.label}</span></div>`).join('')}
    <div class="data-source-card">
      <span class="dsc-k">资料来源</span>
      <p class="dsc-text">基础资料包含交节规则、气候、三候、习俗、食俗、诗词、地域与出处；知识关系统一记录来源字段与资料页，可逐条回溯。资料未覆盖的内容在页面中如实标注，不做补写。今日节气的交节时刻据<a href="https://www.hko.gov.hk/en/gts/astronomy/Solar_Term.htm" target="_blank" rel="noopener">香港天文台逐年节气表</a>。</p>
    </div>`;

  return `
    <section class="panel panel-data" data-season="" data-title="数据">
      <div class="data-inner">
        <p class="eyebrow anim-item" style="--i:0">DATA &amp; SOURCES</p>
        <h2 class="data-title anim-item" style="--i:1">数据与来源</h2>
      </div>
      <div class="data-marquee anim-item" style="--i:2">
        <div class="data-track">
          <div class="data-group">${cards}</div>
          <div class="data-group" aria-hidden="true">${cards}</div>
        </div>
      </div>
    </section>`;
}

/* ---------- 版图：3D 中国地图 ---------- */

/** 交付资料的 region 里提到多处地点：按 具体城市 → 地区泛称 → 省域 的顺序排队 */
function placeCandidates(term) {
  const text = (term.regions || []).join('；');
  const collect = list => list
    .map(([key, label, lng, lat]) => ({ key, label, lng, lat, i: text.indexOf(key) }))
    .filter(c => c.i >= 0)
    .sort((a, b) => a.i - b.i || b.key.length - a.key.length);

  return [
    ...collect(MAP_CITIES),
    ...collect(MAP_REGIONS),
    ...collect(MAP_PROVINCES.map(([key, lng, lat]) => [key, key, lng, lat]))
  ];
}

/** 从正式资料地域中取点，重合时优先选同条资料中的其他地点。 */
function buildMapPoints(key) {
  const used = new Set();
  const points = [];
  for (const term of (store.terms || []).filter(t => t.season === key)) {
    const candidates = placeCandidates(term);
    const place = candidates.find(c => !used.has(c.label)) || candidates[0];
    if (!place) continue;
    used.add(place.label);
    points.push({ term, place });
  }
  return points;
}

function shortProvince(name) {
  return String(name).replace(/(壮族自治区|回族自治区|维吾尔自治区|自治区|特别行政区|省|市)$/, '');
}

/** 从“浙江杭州”“内蒙古呼伦贝尔”这类地点名里认出省级行政区 */
function provinceOfPlace(place) {
  const text = String(place || '');
  return MAP_ALL_PROVINCES.find(name => text.startsWith(name)) || '';
}

/* 各省高程统计（地形墨色模块计算，地图加载后填充） */
let mapInkStats = null;

/** 省份高度：按程序化高程抬升，平原低、高原高，点位与界线随之贴地 */
function seasonProvinceHeights(key) {
  const heights = new Map();
  const bandHeights = new Map();
  (MAP_SEASONS[key]?.bands || []).forEach(band => {
    band.provinces.forEach(province => bandHeights.set(province, +(band.height * .55).toFixed(2)));
  });
  MAP_ALL_PROVINCES.forEach(province => {
    const stat = mapInkStats && mapInkStats.get(province);
    const height = stat && window.TerrainInk ? window.TerrainInk.heightOf(stat.mean) : bandHeights.get(province);
    heights.set(province, height ?? 2.2);
  });
  return heights;
}

function surfaceHeight(key, place) {
  const heights = seasonProvinceHeights(key);
  return (heights.get(provinceOfPlace(place)) ?? 2.2) + .04;
}

/** 地级市名称去掉行政后缀，地图上更好排布 */
function shortCity(name) {
  return String(name || '')
    .replace(/(自治州|地区|盟|特别行政区|市)$/, '')
    .replace(/(蒙古|哈萨克|柯尔克孜|藏|彝|苗|侗|布依|傣|白|哈尼|壮|回|朝鲜|土家|傈僳|景颇|羌|纳西|拉祜|佤|瑶|畲)$/, '');
}

/** 城市旅游建议：优先城市词条，退到省内推荐与地区知识卡的行旅建议 */
function cityTipFor(adcode, cityName, provinceLabel) {
  const city = cityTips.cities[cityName];
  if (city) return { text: city, more: '' };
  const province = cityTips.provinces[adcode];
  const kb = ((store.regionKnowledge || {}).regions || {})[provinceLabel || ''] || {};
  const travel = Array.isArray(kb.travel) && kb.travel.length ? kb.travel[0] : '';
  const shortName = String(cityName || '').replace(/市$/, '');
  if (province) {
    const note = province.note || '这一带山水与古城相间，适合按节气慢行。';
    return {
      text: `${shortName}一带：${note}`,
      more: (province.cities || []).join(' · '),
      travel
    };
  }
  return { text: `${shortName}一带四时分明，适合循着节气看山水与街巷。`, more: '', travel };
}

function mapLegendHtml(key, theme) {
  const s = MAP_SEASONS[key];
  const ink = theme ? `<span class="map-ink-chip"><i style="background:${theme.hex}"></i>${esc(theme.name)} · ${esc(theme.cname)}</span>` : '';
  return `${ink}<span class="map-legend-label">季候分布示意</span>${s.bands.map(b =>
    `<span><i style="background:${b.color}"></i>${esc(b.label)}</span>`).join('')}
    <span><i class="is-dot"></i>物候地点</span>
    <span><i class="is-term"></i>节气资料</span>
    <span class="map-ink-note">墨色深浅随地势起伏</span>`;
}

function mapSeasonNote(key) {
  const s = MAP_SEASONS[key];
  const terms = (store.terms || []).filter(t => t.season === key);
  return `<p class="msn-head">${s.cn}<span>${esc(terms[0]?.name)} — ${esc(terms.at(-1)?.name)}</span></p>
    <p class="msn-text">${esc(s.climate)}</p>`;
}

function mapScenePicker(key, selected) {
  return MAP_SEASONS[key].marks.map((scene, index) =>
    `<button class="scene-pick${index === selected ? ' active' : ''}" type="button"
      data-scene-index="${index}" aria-pressed="${index === selected}">${esc(scene.name)}</button>`).join('');
}

function mapSceneDetail(key, index) {
  const scene = MAP_SEASONS[key].marks[index];
  const image = SCENE_IMAGES[scene.name] || scene.scene;
  return `<figure class="map-scene-figure">
      <img class="map-scene-image" src="img/scenes/${image}.jpg?v=ink1" alt="${esc(MAP_SCENE_STYLE[scene.scene].label)}意象"
        width="1280" height="720" loading="lazy">
      <figcaption>季节意象</figcaption>
    </figure>
    <div class="map-scene-copy"><p class="map-scene-place">${esc(scene.place)}</p>
      <h3 class="map-scene-name">${esc(scene.name)}</h3>
      <p class="map-scene-desc">${esc(scene.desc)}</p>
    </div>`;
}

function mapTermLinks(key) {
  return (store.terms || []).filter(t => t.season === key).map(term =>
    `<a class="map-term" href="#/term/${esc(term.id)}"><span>${esc(term.name)}</span>
      <small>${esc(term.phenology[0] ? stripHou(term.phenology[0]) : term.calendar)}</small></a>`).join('');
}

function defaultMapSeason() {
  const t = getCurrentTerm(store.terms) || (store.terms || [])[0];
  return t && MAP_SEASONS[t.season] ? t.season : 'spring';
}

/* ---------- 四立物候：立春、立夏、立秋、立冬 ---------- */

const LISI_TERMS = ['立春', '立夏', '立秋', '立冬'];
const LISI_SEASON_TERM = { spring: '立春', summer: '立夏', autumn: '立秋', winter: '立冬' };
const LISI_FIELD_LABELS = { phenology: '物候', farming: '农事', folk: '民俗' };

function lisiProvince(province) {
  return ((store.provinceLisi || {}).provinces || {})[province] || null;
}

function lisiSeasonTerm(seasonKey) {
  return LISI_SEASON_TERM[seasonKey] || '立春';
}

/** 物候地图右侧的四立物候卡：按当前季节默认展示对应立日，可切换四立 */
function provinceLisiHtml(province, term) {
  const data = lisiProvince(province);
  const active = LISI_TERMS.includes(term) ? term : lisiSeasonTerm(defaultMapSeason());
  const entry = data && data[active];
  const tabs = LISI_TERMS.map(t =>
    `<button type="button" class="map-lisi-tab${t === active ? ' active' : ''}" data-lisi-term="${t}"
      role="tab" aria-selected="${t === active}">${t}</button>`).join('');
  const body = entry
    ? `<dl class="map-lisi-fields">${Object.keys(LISI_FIELD_LABELS).map(key => `
        <div><dt>${LISI_FIELD_LABELS[key]}</dt><dd>${esc(entry[key] || '—')}</dd></div>`).join('')}</dl>
       <p class="map-lisi-source">四立物候 · 据《中国物候地图》整理</p>`
    : `<p class="map-lisi-empty">${esc(province)}的四立物候资料暂未收录；现有资料覆盖 31 个省级地区，可返回全国查看其他省份。</p>`;
  return `<div class="map-lisi-head">
      <p class="map-lisi-kicker">四立物候</p>
      <h3>${esc(province)}<small>${esc(active)}</small></h3>
    </div>
    <div class="map-lisi-tabs" role="tablist" aria-label="选择四立">${tabs}</div>
    ${body}`;
}

/* ---------- 地域对比 ---------- */

function cityByName(name) {
  return COMPARE_CITIES.find(c => c.name === name) || COMPARE_CITIES[0];
}

/** 当前季节里该省所属的季候带 */
function seasonBandOf(province, seasonKey) {
  const s = MAP_SEASONS[seasonKey] || MAP_SEASONS.spring;
  const band = s.bands.find(b => b.provinces.includes(province));
  return band ? band.label : '季候过渡带';
}

/** 附近同季物候意象：取当季最近一处，两地都保证有实景可看 */
function nearbyScene(city, seasonKey) {
  const rad = Math.PI / 180;
  const distance = mark => {
    const dLat = (mark.lat - city.lat) * rad;
    const dLng = (mark.lng - city.lng) * rad;
    const h = Math.sin(dLat / 2) ** 2 +
      Math.cos(city.lat * rad) * Math.cos(mark.lat * rad) * Math.sin(dLng / 2) ** 2;
    return 6371 * 2 * Math.asin(Math.sqrt(h));
  };
  let best = null;
  (MAP_SEASONS[seasonKey]?.marks || []).forEach(mark => {
    const dist = distance(mark);
    if (!best || dist < best.dist) best = { mark, dist };
  });
  return best;
}

function cmpSceneHtml(scene) {
  const image = SCENE_IMAGES[scene.mark.name] || scene.mark.scene;
  return `<figure class="cmp-scene">
      <img src="img/scenes/${image}.jpg?v=ink1" alt="${esc(scene.mark.name)}意象" width="1280" height="720" loading="lazy">
      <figcaption>${esc(scene.mark.place)} · ${esc(scene.mark.name)}（约 ${Math.round(scene.dist)} 公里）</figcaption>
    </figure>`;
}

/* ---------- 地域对比：平面中国地图 ---------- */

let compareMap = null;
let compareMapResize = null;
let compareMapTimer = 0;
let compareMapRegistered = false;

function disposeCompareMap() {
  window.clearTimeout(compareMapTimer);
  compareMapTimer = 0;
  if (compareMapResize) {
    window.removeEventListener('resize', compareMapResize);
    compareMapResize = null;
  }
  if (compareMap) {
    compareMap.dispose();
    compareMap = null;
  }
}

/** 当季季候带：省份 → 带色与带名 */
function compareSeasonBands(seasonKey) {
  const season = MAP_SEASONS[seasonKey] || MAP_SEASONS.spring;
  const colorOf = new Map();
  const labelOf = new Map();
  season.bands.forEach(band => band.provinces.forEach(province => {
    colorOf.set(province, band.color);
    labelOf.set(province, band.label);
  }));
  return { colorOf, labelOf };
}

function compareMapOption(geo, a, b, seasonKey) {
  const { colorOf } = compareSeasonBands(seasonKey);
  const regions = (geo.features || []).map(feature => {
    const full = feature.properties?.name || '';
    const color = colorOf.get(shortProvince(full));
    return color ? { name: full, itemStyle: { areaColor: color } } : { name: full };
  });
  const marker = (city, color) => ({
    name: city.name,
    value: [city.lng, city.lat],
    itemStyle: { color, borderColor: '#fffdf6', borderWidth: 2 },
    label: {
      show: true,
      position: city.lng > 121 ? 'left' : 'right',
      distance: 9,
      formatter: `{name|${city.name}}\n{coord|${city.lat.toFixed(1)}°N · ${city.lng.toFixed(1)}°E}`,
      rich: {
        name: { fontFamily: 'STKaiti, KaiTi, serif', fontSize: 15, color: '#1f1d19', backgroundColor: 'rgba(252,249,241,.9)', padding: [3, 7, 1, 7], align: 'center', borderRadius: 2 },
        coord: { fontFamily: 'PingFang SC, Microsoft YaHei, sans-serif', fontSize: 10.5, color: '#5a5449', backgroundColor: 'rgba(252,249,241,.9)', padding: [1, 7, 3, 7], align: 'center', borderRadius: 2 }
      }
    }
  });
  const guide = (coords, color, width = 1.4, opacity = .62) => ({
    type: 'lines',
    coordinateSystem: 'geo',
    silent: true,
    z: 3,
    lineStyle: { color, width, type: 'dashed', opacity },
    data: [{ coords }]
  });
  return {
    backgroundColor: 'transparent',
    animation: false,
    geo: {
      map: 'compare-china',
      roam: false,
      aspectScale: .78,
      layoutCenter: ['50%', '50%'],
      layoutSize: '100%',
      silent: true,
      itemStyle: { areaColor: '#e9e2d0', borderColor: 'rgba(255, 250, 238, .95)', borderWidth: .9 },
      emphasis: { disabled: true },
      regions
    },
    series: [
      // 甲乙所在纬线（东西向）与经线（南北向）
      guide([[73, a.lat], [136, a.lat]], '#a9432f'),
      guide([[73, b.lat], [136, b.lat]], '#3e7c99'),
      guide([[a.lng, 16], [a.lng, 55]], '#a9432f', 1.2, .5),
      guide([[b.lng, 16], [b.lng, 55]], '#3e7c99', 1.2, .5),
      // 两地连线
      guide([[a.lng, a.lat], [b.lng, b.lat]], 'rgba(31, 29, 25, .55)', 1.8, .85),
      {
        type: 'scatter',
        coordinateSystem: 'geo',
        symbolSize: 12,
        z: 10,
        data: [marker(a, '#a9432f'), marker(b, '#3e7c99')]
      }
    ]
  };
}

async function paintCompareMap(a, b, seasonKey) {
  const el = document.getElementById('cmp-map');
  if (!el) return;
  let geo;
  try {
    geo = await loadChinaGeo();
  } catch {
    el.innerHTML = '<p class="cmp-map-empty">地图暂时无法加载</p>';
    return;
  }
  if (!el.isConnected) return;
  if (!compareMapRegistered) {
    echarts.registerMap('compare-china', geo);
    compareMapRegistered = true;
  }
  try {
    if (!compareMap || compareMap.getDom() !== el) {
      disposeCompareMap();
      compareMap = echarts.init(el);
      compareMapResize = () => {
        window.clearTimeout(compareMapTimer);
        compareMapTimer = window.setTimeout(() => compareMap?.resize(), 120);
      };
      window.addEventListener('resize', compareMapResize);
      compareMap.setOption(compareMapOption(geo, a, b, seasonKey));
    } else {
      compareMap.setOption(compareMapOption(geo, a, b, seasonKey), true);
    }
  } catch {
    el.innerHTML = '<p class="cmp-map-empty">当前浏览器暂不支持地图显示</p>';
  }
}

function sectionCompare() {
  const seasonKey = (getCurrentTerm(store.terms) || {}).season || 'spring';
  const seasonCn = (SEASONS.find(s => s.key === seasonKey) || {}).cn || '春';
  const options = active => COMPARE_CITIES.map(c =>
    `<option value="${esc(c.name)}"${c.name === active ? ' selected' : ''}>${esc(c.name)} · ${esc(c.province)}</option>`).join('');

  return `
    <section class="panel subpage-panel">
      <div class="subpage compare-page">
        <a class="back-link" href="#cover">← 返回总览</a>
        <header class="subpage-head">
          <p class="eyebrow">REGIONAL CONTRAST</p>
          <h2 class="subpage-title">同一天，不同的山河</h2>
          <p class="subpage-desc">节气同刻交节，天光与季候却南北各异。选两处地方，在地图上看它们的经纬、季候带与这一天的太阳。</p>
        </header>
        <div class="cmp-controls">
          <label class="cmp-pick"><span>甲地</span><select id="cmp-a">${options('北京')}</select></label>
          <span class="cmp-vs" aria-hidden="true">对</span>
          <label class="cmp-pick"><span>乙地</span><select id="cmp-b">${options('广州')}</select></label>
        </div>
        <div class="cmp-stage">
          <div class="cmp-map-card">
            <div class="cmp-map" id="cmp-map" role="img" aria-label="甲乙两地在季候带地图上的位置与经纬"></div>
            <div class="cmp-coords" id="cmp-coords"></div>
          </div>
          <div class="cmp-board" id="cmp-board" data-season="${esc(seasonKey)}"></div>
        </div>
        <div class="cmp-scenes" id="cmp-scenes"></div>
        <p class="cmp-note">节气按太阳黄经每十五度划分，全国同一时刻交节；此处的差异来自纬度与地理，不是交节时刻的差别。日出日落按 NOAA 近似公式以北京时间计，季候带取当前节气所属的「${esc(seasonCn)}」。</p>
      </div>
    </section>`;
}

function renderCompareBoard(aName, bName) {
  const board = document.getElementById('cmp-board');
  if (!board) return;
  const now = new Date();
  const seasonKey = board.dataset.season || 'spring';
  const a = cityByName(aName);
  const b = cityByName(bName);
  const sunA = solarDay(now, a.lat, a.lng);
  const sunB = solarDay(now, b.lat, b.lng);
  const bandA = seasonBandOf(a.province, seasonKey);
  const bandB = seasonBandOf(b.province, seasonKey);
  const { colorOf } = compareSeasonBands(seasonKey);
  const bandDot = province => {
    const color = colorOf.get(province);
    return color ? `<i class="cmp-band-dot" style="background:${color}"></i>` : '';
  };
  const seasonCn = (SEASONS.find(s => s.key === seasonKey) || {}).cn || '春';
  const sceneA = nearbyScene(a, seasonKey);
  const sceneB = nearbyScene(b, seasonKey);

  const rows = [
    ['日出', clockText(sunA.sunrise), clockText(sunB.sunrise)],
    ['日落', clockText(sunA.sunset), clockText(sunB.sunset)],
    ['昼长', spanText(sunA.dayLength), spanText(sunB.dayLength)],
    ['正午太阳高度', `${sunA.noonAltitude.toFixed(1)}°`, `${sunB.noonAltitude.toFixed(1)}°`],
    ['季候带', `${bandDot(a.province)}${bandA}`, `${bandDot(b.province)}${bandB}`, true],
    ['附近物候', sceneA ? sceneA.mark.name : '—', sceneB ? sceneB.mark.name : '—']
  ];

  const diff = Math.abs(sunA.dayLength - sunB.dayLength);
  const longer = sunA.dayLength >= sunB.dayLength ? a : b;
  const shorter = longer === a ? b : a;
  const earlier = sunA.sunrise <= sunB.sunrise ? a : b;
  const gap = Math.abs(sunA.sunrise - sunB.sunrise);
  const altGap = Math.abs(sunA.noonAltitude - sunB.noonAltitude);
  const dayText = diff < 1
    ? '两地的昼长几乎相同'
    : `这一天，${longer.name}的昼比${shorter.name}长 ${spanText(diff)}`;
  const riseText = gap < 1 ? '日出几乎同时' : `日出${earlier.name}早 ${spanText(gap)}`;
  const latGap = Math.abs(a.lat - b.lat);
  const lngGap = Math.abs(a.lng - b.lng);

  board.innerHTML = `
    <div class="cmp-head">
      <span class="cmp-k">同一天</span>
      <span class="cmp-place">${esc(a.name)}<small>${esc(a.province)}</small></span>
      <span class="cmp-place">${esc(b.name)}<small>${esc(b.province)}</small></span>
    </div>
    ${rows.map(([k, x, y, raw]) => `
      <div class="cmp-row"><span class="cmp-k">${esc(k)}</span><span>${raw ? x : esc(x)}</span><span>${raw ? y : esc(y)}</span></div>`).join('')}
    <p class="cmp-summary">${esc(dayText)}；${esc(riseText)}；正午太阳高度相差 ${altGap.toFixed(1)}°。</p>
  `;

  const coords = document.getElementById('cmp-coords');
  if (coords) {
    coords.innerHTML = `
      <span class="cmp-coord"><i style="background:#a9432f"></i><b>${esc(a.name)}</b>${a.lat.toFixed(1)}°N · ${a.lng.toFixed(1)}°E</span>
      <span class="cmp-coord"><i style="background:#3e7c99"></i><b>${esc(b.name)}</b>${b.lat.toFixed(1)}°N · ${b.lng.toFixed(1)}°E</span>
      <span class="cmp-coord-gap">南北相距 ${latGap.toFixed(1)}° · 东西相距 ${lngGap.toFixed(1)}°</span>
      <span class="cmp-map-hint">省域底色为「${esc(seasonCn)}」季候带，虚线为甲乙所在经纬与两地连线</span>`;
  }

  const scenes = document.getElementById('cmp-scenes');
  if (scenes) {
    const count = (sceneA ? 1 : 0) + (sceneB ? 1 : 0);
    scenes.classList.toggle('is-single', count === 1);
    scenes.classList.toggle('is-empty', count === 0);
    scenes.innerHTML = count
      ? `${sceneA ? cmpSceneHtml(sceneA) : ''}${sceneB ? cmpSceneHtml(sceneB) : ''}`
      : '';
  }

  paintCompareMap(a, b, seasonKey);
}

function renderComparePage() {
  setSeason(null);
  const container = document.getElementById('scroll-container');
  container.innerHTML = sectionCompare();
  const a = document.getElementById('cmp-a');
  const b = document.getElementById('cmp-b');
  if (!a || !b) return;
  const paint = () => renderCompareBoard(a.value, b.value);
  a.addEventListener('change', paint);
  b.addEventListener('change', paint);
  paint();
}

function sectionMap() {
  if (!(store.terms || []).length) return '';
  const termIndex = defaultMapTermIndex();
  const theme = termInkTheme(termIndex);
  const key = theme.seasonKey || defaultMapSeason();
  return `<section class="panel panel-map atlas-panel" data-season="" data-map-season="${key}" data-title="物候地图" style="--ink-term:${theme.hex}">
      <header class="atlas-heading">
        <div><p class="eyebrow">二十四节气 · 立体物候地图</p><h2 class="map-title">山河有时</h2></div>
        <p class="map-desc">从北国冰雪，到江南花信。<br>沿着山河，读懂四季的不同步。</p>
      </header>
      <div class="atlas-layout">
        <div class="map-stage">
          <div class="map-toolbar">
            <div class="map-tabs" role="tablist" aria-label="季节图层">
              ${SEASONS.map(s => `<button class="map-tab${s.key === key ? ' active' : ''}" type="button"
                id="map-tab-${s.key}" data-season-key="${s.key}" role="tab" aria-controls="map-season-content"
                aria-selected="${s.key === key}" tabindex="${s.key === key ? '0' : '-1'}">${s.cn}<span>${s.en}</span></button>`).join('')}
            </div>
            <div class="map-tools">
              <label class="map-ink-ctl" title="拖动切换节气，地图墨色随当令色与雪线变化">
                <span class="map-ink-dot" id="map-ink-dot" style="background:${theme.hex}"></span>
                <span class="map-ink-term"><strong id="map-ink-term">${esc(theme.name)}</strong><em id="map-ink-cname">${esc(theme.cname)}</em></span>
                <input type="range" id="map-ink-range" min="0" max="23" step="1" value="${termIndex}" aria-label="选择节气切换地图墨色">
              </label>
              <button class="map-weather-toggle" type="button" id="map-weather-toggle" aria-pressed="false">天气图层</button>
              <button class="map-reset" type="button" data-map-reset disabled aria-label="复位地图视角">复位视角 ↗</button>
            </div>
          </div>
          <div class="map-stage-body">
            <div class="map-canvas-wrap">
              <div class="map-drill-bar" id="map-drill-bar" hidden>
                <button class="map-back" type="button" data-map-back>← 返回全国</button>
                <p class="map-drill-title"><strong id="map-drill-title"></strong><span>点击城市看旅游建议</span></p>
              </div>
              <div class="map-canvas" id="map-canvas" aria-label="可拖动旋转的中国立体物候地图">
                <p class="map-loading">正在展开山河……</p>
              </div>
              <canvas class="map-weather" aria-hidden="true"></canvas>
              <aside class="map-city-tip" id="map-city-tip" hidden aria-live="polite"></aside>
            </div>
            <div class="map-side">
              <div class="map-legend" id="map-legend">${mapLegendHtml(key, theme)}</div>
              <p class="map-hint">悬停地名 · 拖动旋转 · 滚轮缩放 · 点选地点看物候</p>
              <div class="map-forecast" id="map-weather">
                <div class="weather-head">
                  <span class="map-forecast-kicker">天气 · 未来三天</span>
                  <div class="weather-tools">
                    <button type="button" class="weather-locate" id="map-weather-locate">定位</button>
                    <select id="map-weather-city" aria-label="选择天气城市"></select>
                  </div>
                </div>
                <div class="weather-body"><p class="dash-sub">正在获取天气…</p></div>
              </div>
            </div>
          </div>
        </div>
        <aside class="map-aside" id="map-season-content" role="tabpanel" aria-labelledby="map-tab-${key}">
          <div class="map-province-panel" id="map-province-panel" aria-live="polite"></div>
          <div class="map-season-note" id="map-season-note">${mapSeasonNote(key)}</div>
          <div class="scene-picker" id="map-scenes" role="group" aria-label="物候地点">${mapScenePicker(key, 0)}</div>
          <div class="map-scene-detail" id="map-scene-detail" aria-live="polite">${mapSceneDetail(key, 0)}</div>
        </aside>
      </div>
      <nav class="map-term-strip" aria-label="本季节气资料">${mapTermLinks(key)}</nav>
    </section>`;
}

let mapChart = null;
let mapResizeObserver = null;
let mapWeatherCleanup = null;
let mapWeatherSync = null;
let chinaGeoPromise = null;

function disposeMapPanel() {
  mapWeatherCleanup?.();
  mapWeatherCleanup = null;
  mapResizeObserver?.disconnect();
  mapResizeObserver = null;
  mapChart?.dispose();
  mapChart = null;
}

function loadChinaGeo() {
  if (!chinaGeoPromise) {
    chinaGeoPromise = fetch('data/china.json').then(res => {
      if (!res.ok) throw new Error('china.json ' + res.status);
      return res.json();
    }).catch(error => {
      chinaGeoPromise = null;
      throw error;
    });
  }
  return chinaGeoPromise;
}

const provinceGeoCache = new Map();
function loadProvinceGeo(adcode) {
  if (!provinceGeoCache.has(adcode)) {
    provinceGeoCache.set(adcode, fetch(`data/provinces/${adcode}.json`).then(res => {
      if (!res.ok) throw new Error(`provinces/${adcode}.json ` + res.status);
      return res.json();
    }).catch(error => {
      provinceGeoCache.delete(adcode);
      throw error;
    }));
  }
  return provinceGeoCache.get(adcode);
}

let cityTipsPromise = null;
let cityTips = { cities: {}, provinces: {} };
function loadCityTips() {
  if (!cityTipsPromise) {
    cityTipsPromise = fetch('data/city-tips.json').then(res => {
      if (!res.ok) throw new Error('city-tips.json ' + res.status);
      return res.json();
    }).then(data => {
      cityTips = { cities: data.cities || {}, provinces: data.provinces || {} };
      return cityTips;
    }).catch(error => {
      cityTipsPromise = null;
      throw error;
    });
  }
  return cityTipsPromise;
}

/** 地图上的季节天气：春雨、夏雨疾风、秋叶风起、冬雪 */
function startMapWeather(panel, getSeason) {
  const canvas = panel.querySelector('.map-weather');
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const noop = { setSeason() {}, destroy() {} };
  if (!canvas || reduced) return noop;
  const ctx = canvas.getContext('2d');
  if (!ctx) return noop;

  const MODES = {
    spring: { rain: 24, petal: 18, leaf: 0, snow: 0, wind: 4 },
    summer: { rain: 54, petal: 0, leaf: 0, snow: 0, wind: 10 },
    autumn: { rain: 0, petal: 0, leaf: 26, snow: 0, wind: 12 },
    winter: { rain: 0, petal: 0, leaf: 0, snow: 58, wind: 6 }
  };
  const rand = (a, b) => a + Math.random() * (b - a);
  let width = 0;
  let height = 0;
  let raf = 0;
  let last = 0;
  let particles = [];
  let season = getSeason();

  function make(type, initial) {
    const p = {
      type,
      x: rand(-40, width + 40),
      y: initial ? rand(-height * .3, -8) : rand(0, height),
      phase: rand(0, Math.PI * 2)
    };
    if (type === 'rain') {
      p.vx = rand(-1.1, -.4);
      p.vy = rand(5.5, 9);
      p.len = rand(7, 15);
      p.alpha = rand(.14, .3);
    } else if (type === 'wind') {
      p.x = rand(-width, width);
      p.y = rand(height * .15, height * .95);
      p.vx = rand(1.1, 2.6);
      p.vy = rand(-.12, .12);
      p.len = rand(24, 70);
      p.alpha = rand(.04, .12);
    } else {
      p.vx = type === 'leaf' ? rand(-1.5, -.7) : rand(-.55, -.12);
      p.vy = type === 'snow' ? rand(.45, 1.15) : rand(.45, 1.0);
      p.size = type === 'leaf' ? rand(3, 6) : type === 'petal' ? rand(2, 3.6) : rand(1.2, 2.8);
      p.rot = rand(0, Math.PI * 2);
      p.vr = rand(-.03, .03);
      p.alpha = type === 'snow' ? rand(.35, .7) : rand(.3, .58);
    }
    return p;
  }

  function seed() {
    const mode = MODES[season] || MODES.spring;
    particles = [];
    Object.keys(mode).forEach(type => {
      for (let i = 0; i < mode[type]; i += 1) particles.push(make(type, false));
    });
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    seed();
  }

  const COLORS = {
    rain: 'rgba(73, 118, 136,',
    petal: 'rgba(206, 143, 155,',
    leaf: 'rgba(176, 118, 58,',
    snow: 'rgba(255, 255, 255,',
    wind: 'rgba(92, 118, 112,'
  };

  function paint(dt) {
    ctx.clearRect(0, 0, width, height);
    for (const p of particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.phase += .02 * dt;
      if (p.type === 'rain') {
        ctx.strokeStyle = COLORS.rain + p.alpha + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - p.vx * 2.2, p.y - p.len);
        ctx.stroke();
        if (p.y > height + 20) Object.assign(p, make('rain', true));
      } else if (p.type === 'wind') {
        ctx.strokeStyle = COLORS.wind + p.alpha + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.quadraticCurveTo(p.x + p.len * .5, p.y - 3, p.x + p.len, p.y);
        ctx.stroke();
        if (p.x > width + p.len) Object.assign(p, make('wind', false));
      } else if (p.type === 'snow') {
        ctx.fillStyle = COLORS.snow + p.alpha + ')';
        ctx.beginPath();
        ctx.arc(p.x + Math.sin(p.phase) * 6, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        if (p.y > height + 8) Object.assign(p, make('snow', true));
      } else {
        ctx.save();
        ctx.translate(p.x + Math.sin(p.phase) * 8, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = COLORS[p.type] + p.alpha + ')';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size, p.size * .45, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
        p.rot += p.vr * dt;
        if (p.y > height + 10 || p.x < -20) Object.assign(p, make(p.type, true));
      }
    }
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (document.hidden) { last = now; return; }
    const dt = Math.min(2.4, (now - last) / 16.67) || 1;
    last = now;
    if (width && height) paint(dt);
  }

  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  resize();
  raf = requestAnimationFrame(frame);

  return {
    setSeason(key) {
      if (key === season) return;
      season = key;
      seed();
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      ctx.clearRect(0, 0, width, height);
    }
  };
}

function hasWebGL() {
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
    if (!context) return false;
    context.getExtension('WEBGL_lose_context')?.loseContext();
    return true;
  } catch {
    return false;
  }
}

async function setupMapPanel(container) {
  const panel = container.querySelector('.atlas-panel');
  if (!panel) return;
  const el = panel.querySelector('#map-canvas');
  const tabs = [...panel.querySelectorAll('.map-tab')];
  const reset = panel.querySelector('[data-map-reset]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let seasonKey = panel.dataset.mapSeason;
  let termIndex = defaultMapTermIndex();
  let inkTheme = termInkTheme(termIndex);
  if (inkTheme.seasonKey !== seasonKey) {
    termIndex = seasonStartIndex(seasonKey);
    inkTheme = termInkTheme(termIndex);
  }
  let selectedScene = 0;
  let chart = null;
  let points = buildMapPoints(seasonKey);
  let geo;
  let inkStats = mapInkStats;
  let provinceAdcode = new Map();
  let provinceOpen = null;
  let provinceLoading = false;
  const drillBar = panel.querySelector('#map-drill-bar');
  const drillTitle = panel.querySelector('#map-drill-title');
  const cityTip = panel.querySelector('#map-city-tip');
  const provincePanel = panel.querySelector('#map-province-panel');
  const hint = panel.querySelector('.map-hint');
  const weatherToggle = panel.querySelector('#map-weather-toggle');
  const inkRange = panel.querySelector('#map-ink-range');
  const HINT_NATIONAL = '悬停地名 · 拖动旋转 · 滚轮缩放 · 点选省份进入市级地图';
  const HINT_PROVINCE = '悬停城市 · 拖动缩放 · 点击城市看旅游建议 · 返回全国可换省份';
  const HINT_WEATHER = '悬停城市看天气 · 拖动旋转 · 滚轮缩放 · 点击城市看三日预报';
  let weatherLayer = false;
  let weatherMap = null;
  function refreshHint() {
    if (hint) hint.textContent = weatherLayer ? HINT_WEATHER : (provinceOpen ? HINT_PROVINCE : HINT_NATIONAL);
  }
  refreshHint();
  const weather = startMapWeather(panel, () => seasonKey);
  mapWeatherCleanup = () => { mapWeatherSync = null; weather.destroy(); };
  initMapWeather();
  function homeView() {
    return { alpha: 53, beta: 0, distance: el.clientWidth < 520 ? 130 : 90, center: [0, 0, 0] };
  }

  function paintProvinceLisi(short, term) {
    if (!provincePanel) return;
    provincePanel.innerHTML = provinceLisiHtml(short, term);
  }

  provincePanel?.addEventListener('click', event => {
    const btn = event.target.closest('[data-lisi-term]');
    if (!btn || !provinceOpen) return;
    paintProvinceLisi(provinceOpen.short, btn.dataset.lisiTerm);
  });

  /** 省份墨色：季节带色 + 节气当令色 + 高程明暗 */
  function provinceInkColor(short, bandColor) {
    const base = bandColor || '#d7d3bf';
    const stat = inkStats && inkStats.get(short);
    if (!stat || !window.TerrainInk) return base;
    return window.TerrainInk.inkColor(base, stat.mean, stat.relief, stat.shade, inkTheme);
  }

  /** 同步节气墨色控件与地图外框底色 */
  function syncInkUi() {
    panel.style.setProperty('--ink-term', inkTheme.hex);
    if (inkRange) {
      inkRange.value = String(termIndex);
      inkRange.setAttribute('aria-valuetext', `${inkTheme.name} · ${inkTheme.cname}`);
    }
    const dot = panel.querySelector('#map-ink-dot');
    if (dot) dot.style.background = inkTheme.hex;
    const termEl = panel.querySelector('#map-ink-term');
    if (termEl) termEl.textContent = inkTheme.name;
    const cnameEl = panel.querySelector('#map-ink-cname');
    if (cnameEl) cnameEl.textContent = inkTheme.cname;
    if (window.TerrainInk) {
      panel.style.setProperty('--atlas-wash', window.TerrainInk.mix(inkTheme.hex, '#f7f3ea', .86));
      panel.style.setProperty('--atlas-line', window.TerrainInk.mix(inkTheme.hex, '#f7f3ea', .68));
    }
    const legend = panel.querySelector('#map-legend');
    if (legend && !weatherLayer) legend.innerHTML = mapLegendHtml(seasonKey, inkTheme);
  }

  /** 只更新省份颜色，保留当前相机视角 */
  function applyInkToChart() {
    if (!chart || weatherLayer || !geo) return;
    if (provinceOpen) {
      const season = MAP_SEASONS[seasonKey];
      const colors = new Map();
      season.bands.forEach(band => band.provinces.forEach(p => colors.set(p, band.color)));
      const areaColor = provinceInkColor(provinceOpen.short, colors.get(provinceOpen.short) || '#dfe1cc');
      try {
        if ((provinceOpen.geo?.features || []).length < 3) chart.setOption({ geo: { itemStyle: { areaColor } } });
        else chart.setOption({ series: [{ itemStyle: { areaColor } }] });
      } catch { /* 忽略视图更新异常 */ }
      return;
    }
    try {
      chart.setOption({ geo3D: { regions: mapRegions(false) } });
    } catch {
      chart.setOption(buildOption(), true);
    }
  }

  function setTermIndex(next) {
    termIndex = ((next % 24) + 24) % 24;
    inkTheme = termInkTheme(termIndex);
    if (inkTheme.seasonKey !== seasonKey) {
      syncInkUi();
      paintSeason(inkTheme.seasonKey);
      return;
    }
    syncInkUi();
    applyInkToChart();
  }

  inkRange?.addEventListener('input', () => setTermIndex(+inkRange.value));
  syncInkUi();

  function weatherCityByProvince(province) {
    return ((weatherMap && weatherMap.cities) || []).find(c => c.province === province) || null;
  }

  /** 点击地图上的城市或省份，把下方三日预报切到该城市 */
  function selectWeatherCity(data) {
    if (!data) return;
    saveWeatherCity({ name: data.city, lat: data.lat, lon: data.lon });
    const card = panel.querySelector('#map-weather');
    const select = card && card.querySelector('#map-weather-city');
    fillWeatherSelect(select, { name: data.city });
    loadMapWeather(true);
  }

  function weatherSeriesData() {
    const cities = (weatherMap && weatherMap.cities) || [];
    const current = weatherCity();
    const labelPos = {
      北京: 'right', 天津: 'left', 石家庄: 'left', 济南: 'right', 郑州: 'left',
      南京: 'right', 上海: 'right', 杭州: 'left', 合肥: 'left', 武汉: 'right',
      南昌: 'left', 长沙: 'left', 福州: 'right', 台北: 'right', 广州: 'right',
      香港: 'bottom', 澳门: 'left', 海口: 'right', 南宁: 'left', 贵阳: 'left',
      重庆: 'left', 成都: 'left', 昆明: 'left', 西安: 'left', 兰州: 'left',
      西宁: 'left', 银川: 'left', 太原: 'left', 呼和浩特: 'top', 沈阳: 'right',
      长春: 'right', 哈尔滨: 'right', 乌鲁木齐: 'left', 拉萨: 'left'
    };
    return cities.map(c => {
      const selected = c.city === current.name || c.province === current.name;
      const tiny = c.province === '香港' || c.province === '澳门';
      return {
        name: c.city,
        city: c.city,
        province: c.province,
        temp: c.temp,
        code: c.code,
        value: [c.lon, c.lat, 2.32],
        symbolSize: selected ? 13 : 8,
        itemStyle: {
          color: selected ? '#a9432f' : '#fffdf6',
          borderColor: selected ? '#fffdf6' : 'rgba(31,29,25,.72)',
          borderWidth: selected ? 2 : 1.2,
          opacity: 1
        },
        label: {
          show: !tiny,
          position: labelPos[c.city] || 'right',
          distance: 5,
          formatter: `${c.city} ${Number.isFinite(Number(c.temp)) ? Math.round(c.temp) + '°' : '--'}`,
          textStyle: {
            color: '#1f2d28', fontSize: 10, fontFamily: 'Microsoft YaHei',
            backgroundColor: 'rgba(252,249,241,.88)', padding: [2, 4], borderRadius: 2
          }
        },
        emphasis: { label: { show: true }, itemStyle: { color: '#a9432f', borderColor: '#fffdf6' } }
      };
    });
  }

  async function setWeatherLayer(on) {
    if (weatherToggle) {
      weatherToggle.disabled = true;
      weatherToggle.textContent = on ? '加载天气…' : '天气图层';
    }
    try {
      if (on && !weatherMap) weatherMap = await fetchWeatherMap();
      if (!panel.isConnected) return;
      weatherLayer = on;
      if (weatherToggle) {
        weatherToggle.disabled = false;
        weatherToggle.textContent = on ? '天气图层 · 开' : '天气图层';
        weatherToggle.classList.toggle('is-active', on);
        weatherToggle.setAttribute('aria-pressed', String(on));
      }
      panel.classList.toggle('weather-layer', on);
      const legend = panel.querySelector('#map-legend');
      if (legend) legend.innerHTML = on && weatherMap ? weatherLegendHtml(weatherMap) : mapLegendHtml(seasonKey, inkTheme);
      refreshHint();
      if (on && provinceOpen) { closeProvince(); return; }
      if (chart) chart.setOption(buildOption(), true);
    } catch (error) {
      weatherLayer = false;
      if (weatherToggle) {
        weatherToggle.disabled = false;
        weatherToggle.textContent = '天气图层';
        weatherToggle.classList.remove('is-active');
        weatherToggle.setAttribute('aria-pressed', 'false');
      }
      panel.classList.remove('weather-layer');
      if (hint) hint.textContent = error.message || '天气地图暂时不可用，请稍后再试。';
    }
  }

  // ECharts GL clips picking to the point-center bounding box. Invisible bounds
  // keep the full circles/diamonds clickable, including each layer's outermost point.
  function mapLayerBounds() {
    return [[70, 15, 0], [140, 60, 3.4]].map(value => ({
      value, symbolSize: 0, itemStyle: { opacity: 0 }, label: { show: false }
    }));
  }

  function sceneData() {
    return MAP_SEASONS[seasonKey].marks.map((mark, index) => ({
      name: mark.name,
      value: [mark.lng, mark.lat, surfaceHeight(seasonKey, mark.place)],
      symbolSize: index === selectedScene ? 16 : 10,
      itemStyle: { color: index === selectedScene ? '#a85138' : '#446f65', opacity: 1, borderColor: '#fffdf6', borderWidth: 2 },
      label: { show: index === selectedScene, formatter: mark.name, distance: 9,
        textStyle: { color: '#273f39', fontSize: 13, fontFamily: 'Microsoft YaHei', backgroundColor: 'rgba(252,249,241,.92)', padding: [4, 7] } },
      emphasis: { label: { show: true } }
    })).concat(mapLayerBounds());
  }

  /** 把折线切成虚线小段，用于寒潮路径等需要与实线区分的界线 */
  function splitDashes(coords, dash = .9, gap = .65) {
    const pieces = [];
    let current = [coords[0]];
    let drawing = true;
    let acc = 0;
    const span = () => (drawing ? dash : gap);
    for (let i = 1; i < coords.length; i++) {
      const [x0, y0] = coords[i - 1];
      const [x1, y1] = coords[i];
      const len = Math.hypot(x1 - x0, y1 - y0);
      if (!len) continue;
      let t = 0;
      while (t < len - 1e-9) {
        const step = Math.min(len - t, span() - acc);
        const point = [x0 + (x1 - x0) * (t + step) / len, y0 + (y1 - y0) * (t + step) / len];
        if (drawing) current.push(point);
        acc += step;
        if (acc >= span() - 1e-9) {
          if (drawing) { pieces.push(current); current = [point]; }
          drawing = !drawing;
          acc = 0;
        }
        t += step;
      }
    }
    if (drawing && current.length > 1) pieces.push(current);
    return pieces;
  }

  /** 沿折线等距取点，作为线条的悬停热区 */
  function sampleLine(coords, step = 1.1) {
    const result = [];
    for (let i = 1; i < coords.length; i++) {
      const [x0, y0] = coords[i - 1];
      const [x1, y1] = coords[i];
      const len = Math.hypot(x1 - x0, y1 - y0);
      const count = Math.max(1, Math.round(len / step));
      for (let k = 0; k < count; k++) {
        result.push([x0 + (x1 - x0) * k / count, y0 + (y1 - y0) * k / count]);
      }
    }
    const last = coords[coords.length - 1];
    if (last) result.push(last);
    return result;
  }

  function selectScene(index) {
    if (!MAP_SEASONS[seasonKey].marks[index]) return;
    selectedScene = index;
    panel.querySelectorAll('[data-scene-index]').forEach(button => {
      const selected = +button.dataset.sceneIndex === index;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    panel.querySelector('#map-scene-detail').innerHTML = mapSceneDetail(seasonKey, index);
    if (chart && !weatherLayer) chart.setOption({ series: [{ id: 'atlas-scenes', data: sceneData() }] });
  }

  function paintSeason(key) {
    if (provinceOpen) closeProvince();
    seasonKey = key;
    selectedScene = 0;
    points = buildMapPoints(key);
    panel.dataset.mapSeason = key;
    weather.setSeason(key);
    tabs.forEach(tab => {
      const selected = tab.dataset.seasonKey === key;
      tab.classList.toggle('active', selected);
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    panel.querySelector('.map-aside').setAttribute('aria-labelledby', 'map-tab-' + key);
    panel.querySelector('#map-season-note').innerHTML = mapSeasonNote(key);
    panel.querySelector('#map-legend').innerHTML = weatherLayer && weatherMap ? weatherLegendHtml(weatherMap) : mapLegendHtml(key, inkTheme);
    panel.querySelector('#map-scenes').innerHTML = mapScenePicker(key, 0);
    panel.querySelector('#map-scene-detail').innerHTML = mapSceneDetail(key, 0);
    panel.querySelector('.map-term-strip').innerHTML = mapTermLinks(key);
    if (chart) chart.setOption(buildOption(), true);
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      if (tab.dataset.seasonKey !== seasonKey) {
        termIndex = seasonStartIndex(tab.dataset.seasonKey);
        inkTheme = termInkTheme(termIndex);
        syncInkUi();
        paintSeason(tab.dataset.seasonKey);
      }
    });
    tab.addEventListener('keydown', event => {
      let next;
      if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
      if (event.key === 'ArrowLeft') next = (index + tabs.length - 1) % tabs.length;
      if (event.key === 'Home') next = 0;
      if (event.key === 'End') next = tabs.length - 1;
      if (next === undefined) return;
      event.preventDefault();
      tabs[next].focus();
      tabs[next].click();
    });
  });
  panel.querySelector('#map-scenes').addEventListener('click', event => {
    const button = event.target.closest('[data-scene-index]');
    if (button) selectScene(+button.dataset.sceneIndex);
  });
  drillBar?.querySelector('[data-map-back]')?.addEventListener('click', closeProvince);
  reset.addEventListener('click', () => {
    if (chart) chart.setOption({ geo3D: { viewControl: homeView() } });
  });
  weatherToggle?.addEventListener('click', () => setWeatherLayer(!weatherLayer));
  mapWeatherSync = () => {
    if (weatherLayer && chart && !provinceOpen) chart.setOption(buildOption(), true);
  };

  // geo3D 的省份合并成一个网格，不会产生 chart 级 click；直接从 GL 拾取结果反查区域名
  function geoBuilder() {
    try {
      const model = chart.getModel().getComponent('geo3D');
      const view = model && chart.getViewOfComponentModel(model);
      return view && view._geo3DBuilder;
    } catch {
      return null;
    }
  }

  function regionNameOfHit(target, hit, builder) {
    if (!target || !builder || !builder._data || !builder.rootNode) return '';
    let node = target;
    while (node && node !== builder.rootNode) node = node._parent;
    if (node !== builder.rootNode) return '';
    const indices = target.geometry && target.geometry.indices;
    const tri = hit.triangleIndex;
    if (indices == null || tri == null) return '';
    const dataIndex = builder._dataIndexOfVertex && builder._dataIndexOfVertex[indices[tri * 3]];
    return dataIndex == null ? '' : (builder._data._nameList?.[dataIndex] || '');
  }

  function pickRegionName(event) {
    const zr = chart && chart.getZr();
    const layers = zr && zr.__egl && zr.__egl._layers;
    if (!layers) return '';
    const rect = el.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const builder = geoBuilder();
    const hits = [];
    Object.keys(layers).forEach(key => {
      const layer = layers[key];
      if (!layer || typeof layer.pickObject !== 'function') return;
      try {
        const hit = layer.pickObject(x, y);
        if (hit) hits.push(hit);
      } catch { /* 忽略内部拾取异常 */ }
    });
    hits.sort((a, b) => (a.distance || 0) - (b.distance || 0));
    for (const hit of hits) {
      const name = regionNameOfHit(hit.target, hit, builder);
      if (name && provinceAdcode.has(shortProvince(name))) return name;
    }
    return '';
  }

  let downPoint = null;
  let weatherPointClickAt = 0;
  el.addEventListener('pointerdown', event => {
    downPoint = { x: event.clientX, y: event.clientY };
  });
  el.addEventListener('click', event => {
    if (provinceOpen || !chart) return;
    if (downPoint && Math.hypot(event.clientX - downPoint.x, event.clientY - downPoint.y) > 8) return;
    const name = pickRegionName(event);
    if (!name) return;
    if (weatherLayer) {
      if (Date.now() - weatherPointClickAt < 300) return;
      const city = weatherCityByProvince(shortProvince(name));
      if (city) selectWeatherCity(city);
      return;
    }
    openProvince(name);
  });

  function showCityTip(cityName) {
    if (!cityTip) return;
    const adcode = provinceOpen ? provinceOpen.adcode : '';
    const tip = cityTipFor(adcode, cityName, provinceOpen?.short || '');
    const more = tip.more ? `<p class="mct-more">省内推荐：${esc(tip.more)}</p>` : '';
    const travel = tip.travel ? `<p class="mct-more">节气行旅：${esc(tip.travel)}</p>` : '';
    cityTip.innerHTML = `<p class="mct-name">${esc(String(cityName).replace(/市$/, ''))}</p>
      <p class="mct-text">${esc(tip.text)}</p>${more}${travel}`;
    cityTip.hidden = false;
  }

  function provinceOption(adcode, shortName, provinceGeo) {
    const season = MAP_SEASONS[seasonKey];
    const colors = new Map();
    season.bands.forEach(band => band.provinces.forEach(province => colors.set(province, band.color)));
    const areaColor = provinceInkColor(shortName, colors.get(shortName) || '#dfe1cc');
    const tooltip = {
      appendToBody: true,
      backgroundColor: 'rgba(252,249,241,.98)',
      borderColor: '#d5d6c7',
      textStyle: { color: '#263c35', fontSize: 12 },
      extraCssText: 'max-width:240px;white-space:normal;line-height:1.8;box-shadow:0 10px 32px rgba(26,50,40,.1)',
      formatter: params => params.name
        ? `<strong>${esc(shortCity(params.name))}</strong><br>点击看旅游建议`
        : ''
    };
    // 个别地区只有省级边界（如台湾），改用散点标出主要城市
    if ((provinceGeo.features || []).length < 3) {
      return {
        backgroundColor: 'transparent',
        animation: !reducedMotion,
        tooltip,
        geo: {
          map: 'province-' + adcode, roam: true, zoom: 1.04,
          layoutCenter: ['50%', '50%'], layoutSize: '86%',
          itemStyle: { areaColor, borderColor: 'rgba(255,250,238,.95)', borderWidth: .8 },
          label: { show: false },
          emphasis: { itemStyle: { areaColor: '#e7cf9e' }, label: { show: false } }
        },
        series: [{
          type: 'scatter', coordinateSystem: 'geo', symbolSize: 7,
          itemStyle: { color: '#a85138', borderColor: '#fffdf6', borderWidth: 2 },
          label: { show: true, position: 'right', formatter: '{b}', color: '#2d443b', fontSize: 10 },
          emphasis: { label: { show: true, color: '#7a3b26', fontSize: 12, fontWeight: 'bold' } },
          data: TAIWAN_CITIES.map(([name, lng, lat]) => ({ name, value: [lng, lat] }))
        }]
      };
    }
    return {
      backgroundColor: 'transparent',
      animation: !reducedMotion,
      animationDuration: 450,
      tooltip,
      series: [{
        type: 'map',
        map: 'province-' + adcode,
        roam: true,
        zoom: 1.02,
        layoutCenter: ['50%', '49%'],
        layoutSize: '88%',
        selectedMode: 'single',
        label: { show: true, color: '#2d443b', fontSize: 10, formatter: params => shortCity(params.name) },
        itemStyle: { areaColor, borderColor: 'rgba(255,250,238,.95)', borderWidth: .8 },
        emphasis: {
          label: { show: true, color: '#263c35', fontSize: 12, fontWeight: 'bold' },
          itemStyle: { areaColor: '#e7cf9e' }
        },
        select: {
          label: { show: true, color: '#7a3b26', fontSize: 12, fontWeight: 'bold' },
          itemStyle: { areaColor: '#e2c58c' }
        },
        data: []
      }]
    };
  }

  function bind3DClick() {
    if (!chart) return;
    chart.on('click', params => {
      if (params.seriesId === 'atlas-line-tags') return;
      if (params.seriesId === 'atlas-weather') {
        const city = (weatherMap && weatherMap.cities || [])[params.dataIndex];
        if (city) { weatherPointClickAt = Date.now(); selectWeatherCity(city); }
        return;
      }
      if (params.seriesId === 'atlas-scenes') { selectScene(params.dataIndex); return; }
      if (params.seriesId === 'atlas-terms') {
        const term = points[params.dataIndex]?.term;
        if (term) location.hash = '#/term/' + term.id;
        return;
      }
      if (weatherLayer) return;
      const regionName = params.name || params.region?.name;
      if (regionName) openProvince(regionName);
    });
  }

  async function openProvince(rawName) {
    const short = shortProvince(rawName);
    const adcode = provinceAdcode.get(short);
    if (!adcode || provinceLoading) return;
    if (provinceOpen && provinceOpen.adcode === adcode) return;
    provinceLoading = true;
    let provinceGeo;
    try {
      [provinceGeo] = await Promise.all([loadProvinceGeo(adcode), loadCityTips().catch(() => null)]);
    } catch {
      if (cityTip) {
        cityTip.innerHTML = `<p class="mct-text">${esc(short)}地图暂时无法加载，请稍后再试。</p>`;
        cityTip.hidden = false;
      }
      return;
    } finally {
      provinceLoading = false;
    }
    if (!panel.isConnected) return;
    provinceOpen = { short, adcode, geo: provinceGeo };
    panel.classList.add('is-province');
    paintProvinceLisi(short, lisiSeasonTerm(seasonKey));
    weather.setSeason(seasonKey);
    if (chart) { chart.dispose(); chart = null; mapChart = null; }
    el.innerHTML = '';
    echarts.registerMap('province-' + adcode, provinceGeo);
    chart = echarts.init(el);
    mapChart = chart;
    chart.setOption(provinceOption(adcode, short, provinceGeo));
    chart.on('click', params => { if (params.name) showCityTip(params.name); });
    drillBar.hidden = false;
    cityTip.hidden = true;
    drillTitle.textContent = short;
    reset.hidden = true;
    refreshHint();
  }

  function closeProvince() {
    if (!provinceOpen) return;
    provinceOpen = null;
    panel.classList.remove('is-province');
    if (drillBar) drillBar.hidden = true;
    if (cityTip) cityTip.hidden = true;
    reset.hidden = false;
    refreshHint();
    if (chart) { chart.dispose(); chart = null; mapChart = null; }
    el.innerHTML = '';
    chart = echarts.init(el);
    mapChart = chart;
    chart.setOption(buildOption());
    bind3DClick();
    reset.disabled = false;
  }

  function mapRegions(weatherOn) {
    const season = MAP_SEASONS[seasonKey];
    const heights = seasonProvinceHeights(seasonKey);
    const colors = new Map();
    season.bands.forEach(band => band.provinces.forEach(province => colors.set(province, band.color)));
    const tempByProvince = new Map(weatherOn ? weatherMap.cities.map(c => [c.province, c.temp]) : []);
    return geo.features.map(feature => {
      const name = feature.properties?.name || '';
      const short = shortProvince(name);
      const temp = tempByProvince.get(short);
      return {
        name,
        height: weatherOn ? (name ? 2.2 : 0) : (name ? (heights.get(short) ?? 2.2) : 0),
        itemStyle: {
          color: weatherOn ? tempColor(temp) : provinceInkColor(short, colors.get(short) || '#d7d3bf'),
          opacity: 1, borderWidth: name ? .7 : 0,
          borderColor: weatherOn ? 'rgba(255,253,246,.7)' : 'rgba(255,251,235,.78)'
        }
      };
    });
  }

  function buildOption() {
    const season = MAP_SEASONS[seasonKey];
    const heights = seasonProvinceHeights(seasonKey);
    const maxHeight = Math.max(2.2, ...heights.values());
    const weatherOn = weatherLayer && weatherMap && Array.isArray(weatherMap.cities) && weatherMap.cities.length > 0;
    const regions = mapRegions(weatherOn);
    const lines = season.lines || [];
    const solidLines = lines.filter(line => !line.dash);
    const dashedLines = lines.filter(line => line.dash);
    const solidData = solidLines.map(line => ({
      coords: line.coords.map(([lng, lat]) => [lng, lat, maxHeight + .12]),
      lineStyle: { color: line.color }
    }));
    const dashedData = dashedLines.flatMap(line =>
      splitDashes(line.coords).filter(piece => piece.length > 1).map(piece => ({
        coords: piece.map(([lng, lat]) => [lng, lat, maxHeight + .12]),
        lineStyle: { color: line.color }
      })));
    const lineTags = lines.flatMap(line => sampleLine(line.coords).map(([lng, lat]) => ({
      name: line.label, desc: line.desc || '', value: [lng, lat, maxHeight + .2]
    })));
    const weatherSeries = weatherOn ? {
      id: 'atlas-weather', name: '城市天气', type: 'scatter3D', coordinateSystem: 'geo3D',
      symbol: 'circle', itemStyle: { opacity: 1 }, label: { show: false },
      data: weatherSeriesData()
    } : null;
    return {
      backgroundColor: 'transparent',
      animation: !reducedMotion,
      animationDuration: 450,
      animationDurationUpdate: 250,
      tooltip: {
        appendToBody: true,
        backgroundColor: 'rgba(252,249,241,.98)',
        borderColor: '#d5d6c7',
        textStyle: { color: '#263c35', fontSize: 12 },
        extraCssText: 'max-width:240px;white-space:normal;line-height:1.8;box-shadow:0 10px 32px rgba(26,50,40,.1)',
        formatter: params => {
          if (params.seriesId === 'atlas-weather') {
            const c = ((weatherMap && weatherMap.cities) || [])[params.dataIndex];
            if (!c) return '';
            const num = v => Number.isFinite(Number(v)) ? Math.round(v) : '--';
            return `<strong>${esc(c.city)} · ${weatherIcon(c.code)} ${esc(weatherLabel(c.code))}</strong><br>
              气温 ${num(c.temp)}℃（体感 ${num(c.feels)}℃）<br>
              今日 ${num(c.min)}° / ${num(c.max)}° · 湿度 ${num(c.humidity)}% · 风 ${num(c.wind)} km/h<br>
              <span style="color:#8a8375">点击查看三日预报</span>`;
          }
          if (params.seriesId === 'atlas-line-tags') {
            const line = lines.find(item => item.label === params.name);
            return `<strong>${esc(params.name)}</strong>${line?.desc ? `<br>${esc(line.desc)}` : ''}`;
          }
          if (params.seriesId === 'atlas-scenes') {
            const mark = season.marks[params.dataIndex];
            return `<strong>${esc(mark.name)}</strong><br>${esc(mark.place)}<br>点选查看物候`;
          }
          if (params.seriesId === 'atlas-terms') {
            const point = points[params.dataIndex];
            return point ? `<strong>${esc(point.term.name)}</strong> · ${esc(point.place.label)}<br>查看节气资料 →` : '';
          }
          return params.name ? `<strong>${esc(shortProvince(params.name))}</strong>` : '';
        }
      },
      geo3D: {
        map: 'china', boxWidth: 106, boxHeight: 10, regionHeight: 2.2,
        itemStyle: { color: '#c5cfb9', borderWidth: .7, borderColor: 'rgba(255,251,235,.78)' },
        regions,
        label: { show: false, formatter: p => shortProvince(p.name) },
        emphasis: { itemStyle: { color: weatherOn ? '#fff3d6' : '#e7cf9e' }, label: { show: true, formatter: p => shortProvince(p.name),
          textStyle: { color: '#273f39', fontSize: 12, backgroundColor: 'rgba(252,249,241,.9)', padding: [3, 6] } } },
        shading: 'lambert',
        light: { main: { color: weatherOn ? '#fff7e6' : season.light.main.color, intensity: .85, shadow: false, alpha: 50, beta: 18 },
          ambient: { intensity: .35 } },
        viewControl: { ...homeView(), autoRotate: false, minDistance: 70, maxDistance: 180,
          minAlpha: 25, maxAlpha: 85, animationDurationUpdate: reducedMotion ? 0 : 650 },
        groundPlane: { show: false },
        temporalSuperSampling: { enable: true }
      },
      series: [
        weatherSeries,
        ...(!weatherOn ? [
          solidData.length ? { id: 'atlas-line-solid', name: '气候界线', type: 'lines3D', coordinateSystem: 'geo3D',
            polyline: true, silent: true, lineStyle: { width: 1.6, opacity: .55 }, data: solidData } : null,
          dashedData.length ? { id: 'atlas-line-dash', name: '季风路径', type: 'lines3D', coordinateSystem: 'geo3D',
            polyline: true, silent: true, lineStyle: { width: 1.5, opacity: .7 },
            effect: { show: true, period: 4.2, trailLength: .12, symbol: 'arrow', symbolSize: 3.6, color: dashedLines[0].color },
            data: dashedData } : null,
          { id: 'atlas-line-tags', name: '界线名称', type: 'scatter3D', coordinateSystem: 'geo3D',
            symbol: 'circle', symbolSize: 16,
            itemStyle: { color: '#5b6b7f', opacity: .001 },
            label: { show: false },
            emphasis: { itemStyle: { opacity: .001 }, label: { show: false } },
            data: lineTags },
          { id: 'atlas-scenes', name: '物候地点', type: 'scatter3D', coordinateSystem: 'geo3D',
            symbol: 'circle', itemStyle: { opacity: 1 }, label: { show: false },
            data: sceneData() },
          { id: 'atlas-terms', name: '节气资料', type: 'scatter3D', coordinateSystem: 'geo3D',
            symbol: 'diamond', symbolSize: 7, label: { show: false },
            itemStyle: { color: '#b38b48', borderWidth: 1, borderColor: '#fff8e6', opacity: .95 },
            emphasis: { label: { show: true, formatter: p => p.name, textStyle: { color: '#273f39', fontSize: 12,
              backgroundColor: 'rgba(252,249,241,.9)', padding: [3, 6] } } },
            data: points.map(point => ({ name: point.term.name, value: [point.place.lng, point.place.lat, surfaceHeight(seasonKey, point.place.label)],
              termId: point.term.id })).concat(mapLayerBounds()) }
        ] : [])
      ].filter(Boolean)
    };
  }

  if (typeof echarts === 'undefined' || !hasWebGL()) {
    el.innerHTML = '<p class="map-loading">立体地图暂不可用，可从物候地点继续探索。</p>';
    return;
  }
  try {
    geo = await loadChinaGeo();
    if (!el.isConnected) return;
    if (window.TerrainInk) {
      if (!mapInkStats) mapInkStats = window.TerrainInk.provinceStats(geo);
      inkStats = mapInkStats;
    }
    echarts.registerMap('china', geo);
    provinceAdcode = new Map((geo.features || [])
      .filter(feature => feature.properties?.name)
      .map(feature => [shortProvince(feature.properties.name), String(feature.properties.adcode)]));
    el.innerHTML = '';
    chart = echarts.init(el);
    mapChart = chart;
    chart.setOption(buildOption());
    reset.disabled = false;
    bind3DClick();
    let compact = el.clientWidth < 520;
    mapResizeObserver = new ResizeObserver(() => {
      if (!chart || chart.isDisposed()) return;
      chart.resize();
      if (provinceOpen) return;
      const nextCompact = el.clientWidth < 520;
      if (nextCompact !== compact) {
        compact = nextCompact;
        chart.setOption({ geo3D: { viewControl: homeView() } });
      }
    });
    mapResizeObserver.observe(el);
  } catch {
    if (!el.isConnected) return;
    chart?.dispose();
    chart = null;
    mapChart = null;
    el.innerHTML = '<p class="map-loading">地图暂时加载失败，可从物候地点继续探索。</p>';
  }
}

function renderAtlasPage() {
  setSeason(null);
  const container = document.getElementById('scroll-container');
  container.innerHTML = (sectionMap() || emptyState('地图资料未就绪')) + sectionBookCharts();
  setupMapPanel(container);
  setupBookCharts(container);
}

/* ---------- 书中图表：四季疆域与节气色谱 ---------- */

/* 各节气日的四季疆域面积（万平方千米），合计约 960；据书中气候纪事整理，未明确处按上下文推算 */
const SEASON_TERRITORY = [
  ['立春', 70, 0, 0, 890],
  ['雨水', 100, 1, 0, 859],
  ['惊蛰', 169, 5, 0, 786],
  ['春分', 250, 5, 0, 705],
  ['清明', 380, 15, 0, 565],
  ['谷雨', 510, 100, 0, 350],
  ['立夏', 610, 115, 0, 235],
  ['小满', 605, 150, 0, 205],
  ['芒种', 490, 330, 0, 140],
  ['夏至', 430, 433, 0, 97],
  ['小暑', 280, 560, 50, 70],
  ['大暑', 0, 600, 300, 60],
  ['立秋', 0, 530, 365, 65],
  ['处暑', 0, 280, 520, 160],
  ['白露', 0, 210, 600, 150],
  ['秋分', 0, 120, 630, 210],
  ['寒露', 0, 50, 330, 580],
  ['霜降', 0, 25, 235, 700],
  ['立冬', 0, 5, 235, 720],
  ['小雪', 0, 0, 180, 780],
  ['大雪', 0, 0, 90, 870],
  ['冬至', 0, 0, 60, 900],
  ['小寒', 0, 0, 55, 905],
  ['大寒', 20, 0, 35, 905]
];

/* 节气色谱：四季基准色与各节气当令色（据书中色彩描述整理） */
const SEASON_PALETTE = [
  { cn: '春', base: '桑绿', items: [
    ['立春', '柳黄', '#c8b95c'], ['雨水', '芽绿', '#a9c46c'], ['惊蛰', '桃夭', '#e2a6a2'],
    ['春分', '桑绿', '#7c9a6d'], ['清明', '青绿', '#6fa08a'], ['谷雨', '牡丹', '#c05c72']
  ] },
  { cn: '夏', base: '莲红', items: [
    ['立夏', '莲红', '#c96a6e'], ['小满', '麦黄', '#d9b45a'], ['芒种', '稻青', '#7fa66b'],
    ['夏至', '朱砂', '#c05a45'], ['小暑', '荷粉', '#e0a8b6'], ['大暑', '骄阳', '#d76a3a']
  ] },
  { cn: '秋', base: '桐黄', items: [
    ['立秋', '桐黄', '#c99a4a'], ['处暑', '秋香', '#b5a05a'], ['白露', '月白', '#d5e0e6'],
    ['秋分', '桂黄', '#d4a94e'], ['寒露', '蟹青', '#6f8b8a'], ['霜降', '柿红', '#c05a3a']
  ] },
  { cn: '冬', base: '天青', items: [
    ['立冬', '玄青', '#4f5b6b'], ['小雪', '银白', '#dbe3e8'], ['大雪', '雪白', '#edf1f3'],
    ['冬至', '墨蓝', '#3b4a5f'], ['小寒', '冰蓝', '#a7c4d4'], ['大寒', '冬青', '#4a6a6a']
  ] }
];

function paletteTextColor(hex) {
  const n = parseInt(hex.slice(1), 16);
  const lum = 0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255);
  return lum > 165 ? '#2b2a24' : '#fffdf5';
}

/* 二十四节气按顺序平铺：立春 → 大寒，含当令色与所属季节 */
const TERM_INK_LIST = SEASON_PALETTE.flatMap((season, si) => season.items.map(([name, cname, hex]) => ({
  name, cname, hex, seasonKey: SEASON_KEYS[si], seasonCn: season.cn
})));

/** 某节气的墨色主题：当令色 + 季节墨影/雪线，雪线随节气前后微调 */
function termInkTheme(index) {
  const i = ((index % 24) + 24) % 24;
  const item = TERM_INK_LIST[i] || TERM_INK_LIST[0];
  const base = window.TerrainInk
    ? window.TerrainInk.seasonTheme(item.seasonKey)
    : { ink: '#4b5a55', snow: '#f1f3ec', snowLine: 1, tint: .3 };
  const within = i % 6;
  const snowShift = {
    spring: -.03 + within * .012,
    summer: within * .01,
    autumn: -.02 + within * .008,
    winter: .04 - within * .016
  }[item.seasonKey] || 0;
  return {
    ...item,
    index: i,
    color: item.hex,
    ink: base.ink,
    snow: base.snow,
    tint: base.tint,
    snowLine: base.snowLine + snowShift
  };
}

function defaultMapTermIndex() {
  const current = getCurrentTerm(store.terms);
  const index = current ? TERM_INK_LIST.findIndex(t => t.name === current.name) : -1;
  return index >= 0 ? index : 0;
}

function seasonStartIndex(seasonKey) {
  const i = SEASON_KEYS.indexOf(seasonKey);
  return i >= 0 ? i * 6 : 0;
}

const TERRITORY_SEASONS = {
  spring: { cn: '春', color: '#6f8b57' },
  summer: { cn: '夏', color: '#3e7c99' },
  autumn: { cn: '秋', color: '#b06e39' },
  winter: { cn: '冬', color: '#5b6b7f' }
};

/* 各省气候近似参数：[常年均温近似, 气温年振幅]，用于推算节气日各省所处季节 */
const PROVINCE_CLIMATE = {
  黑龙江: [1.5, 20.5], 吉林: [4, 19], 辽宁: [7.5, 16.5], 内蒙古: [4.5, 17.5],
  新疆: [8.5, 16.5], 西藏: [1, 9], 青海: [3.5, 11.5], 甘肃: [9, 13],
  宁夏: [8, 15], 陕西: [13, 13], 山西: [9, 14], 河北: [11.5, 14.5],
  北京: [12, 15], 天津: [11.75, 14.75], 山东: [12.5, 13.5], 河南: [14, 13],
  江苏: [15, 12], 上海: [16.5, 11.5], 安徽: [15.5, 12.5], 浙江: [17, 11],
  江西: [18, 11], 湖南: [17, 12], 湖北: [16, 12], 四川: [15.5, 9.5],
  重庆: [18, 10], 贵州: [14.5, 9.5], 云南: [15, 6], 福建: [20, 9],
  广东: [21.5, 7.5], 广西: [20.5, 7.5], 海南: [23.5, 5.5], 台湾: [22, 6],
  香港: [22.5, 6.5], 澳门: [22.5, 6.5]
};

/** 四立分季：每个节气所属的季节 */
function territoryTermSeason(index) {
  return ['spring', 'summer', 'autumn', 'winter'][Math.floor(index / 6)] || 'winter';
}

/** 按气温近似推算某省在某节气所处的季节：夏 ≥22℃、冬 <10℃，其余春（升温）或秋（降温） */
function territoryProvinceSeason(province, termIndex) {
  const climate = PROVINCE_CLIMATE[province];
  if (!climate) return null;
  const phase = Math.cos(Math.PI * 2 * (termIndex - 11) / 24);
  const temp = climate[0] + climate[1] * phase;
  if (temp >= 22) return 'summer';
  if (temp < 10) return 'winter';
  return termIndex >= 11 ? 'autumn' : 'spring';
}

function territoryDefaultIndex() {
  const current = getCurrentTerm(store.terms);
  const index = current ? SEASON_TERRITORY.findIndex(row => row[0] === current.name) : -1;
  return index >= 0 ? index : 0;
}

/** 去掉南海诸岛等远南小岛，避免地图包围盒被拉高、版图显得扁平 */
function territoryMapGeo(geo) {
  const features = [];
  (geo.features || []).forEach(feature => {
    const name = feature.properties?.name;
    const geometry = feature.geometry;
    if (!name || !geometry) return;
    const hasMainland = ring => ring.some(([, lat]) => lat >= 17.5);
    if (geometry.type === 'MultiPolygon') {
      const coordinates = geometry.coordinates.filter(poly => poly.some(hasMainland));
      if (coordinates.length) features.push({ ...feature, geometry: { ...geometry, coordinates } });
    } else if (geometry.type === 'Polygon') {
      if (geometry.coordinates.some(hasMainland)) features.push(feature);
    } else {
      features.push(feature);
    }
  });
  return { ...geo, features };
}

function territoryStatsHtml(index) {
  const row = SEASON_TERRITORY[index];
  const total = row[1] + row[2] + row[3] + row[4];
  return ['spring', 'summer', 'autumn', 'winter'].map((key, k) => {
    const value = row[k + 1];
    const meta = TERRITORY_SEASONS[key];
    return `<li class="territory-stat" data-season="${key}">
      <span class="ts-name"><i style="background:${meta.color}"></i>${meta.cn}</span>
      <span class="ts-val">${value}<small> 万 km²</small></span>
      <span class="ts-bar"><i style="width:${(value / total * 100).toFixed(1)}%;background:${meta.color}"></i></span>
      <span class="ts-pct">${Math.round(value / total * 100)}%</span>
    </li>`;
  }).join('');
}

function sectionBookCharts() {
  if (!(store.terms || []).length) return '';
  const palette = SEASON_PALETTE.map(season => `
    <div class="palette-season">
      <div class="palette-season-head"><span>${season.cn}</span><em>基准色 · ${season.base}</em></div>
      <div class="palette-swatches">${season.items.map(([name, cname, hex]) =>
        `<div class="palette-swatch" style="background:${hex};color:${paletteTextColor(hex)}" title="${esc(name)} · ${esc(cname)} ${hex}">
          <b>${esc(name)}</b><span>${esc(cname)}</span></div>`).join('')}</div>
    </div>`).join('');
  const index = territoryDefaultIndex();
  const row = SEASON_TERRITORY[index];
  const termMeta = TERRITORY_SEASONS[territoryTermSeason(index)];
  const termButtons = SEASON_TERRITORY.map(([name], i) => {
    const key = territoryTermSeason(i);
    return `<button type="button" class="territory-term-btn${i === index ? ' active' : ''}" data-territory-index="${i}"
      data-season="${key}" role="tab" aria-selected="${i === index}" tabindex="${i === index ? '0' : '-1'}">${esc(name)}</button>`;
  }).join('');
  return `
    <section class="atlas-charts" aria-label="书中图表">
      <header class="atlas-charts-head">
        <p class="eyebrow">二十四节气 · 书中图表</p>
        <h2 class="map-title">时序有图</h2>
        <p class="map-desc">四季疆域随节气消长，二十四节气各有一色。<br>数据与色彩据宋英杰《二十四节气百科全书》整理。</p>
      </header>
      <div class="book-chart-card territory-card" style="--tc-current:${termMeta.color}">
        <div class="book-chart-head">
          <h3>四季疆域</h3>
          <p>全国陆地面积约 960 万平方千米，春、夏、秋、冬随节气推移此消彼长。拖动进度条或点选节气，看四季在版图上的颜色变化。</p>
        </div>
        <div class="territory-layout">
          <div class="territory-map-wrap">
            <div class="territory-map" id="territory-map" role="img" aria-label="二十四节气四季疆域地图"></div>
            <div class="territory-slider">
              <button type="button" class="territory-step" data-territory-step="-1" aria-label="上一节气">‹</button>
              <input type="range" id="territory-range" min="0" max="23" step="1" value="${index}" aria-label="拖动选择节气">
              <button type="button" class="territory-step" data-territory-step="1" aria-label="下一节气">›</button>
            </div>
            <div class="territory-terms" id="territory-terms" role="tablist" aria-label="选择节气">${termButtons}</div>
          </div>
          <aside class="territory-side" aria-live="polite">
            <div class="territory-now">
              <span class="territory-now-season" id="territory-now-season">${termMeta.cn}</span>
              <strong class="territory-now-name" id="territory-now-name">${esc(row[0])}</strong>
            </div>
            <ul class="territory-stats" id="territory-stats">${territoryStatsHtml(index)}</ul>
            <p class="territory-tip">省份颜色表示该节气所处的季节；面积数据据书中四季疆域整理，合计约 960 万平方千米。</p>
          </aside>
        </div>
        <p class="book-chart-note">数据据书中各节气日季节疆域描述整理，未明确给出的季节面积按相邻描述推算；面积单位：万平方千米。地图按各省常年气温近似推算季节归属，仅作示意。</p>
      </div>
      <div class="book-chart-card palette-card">
        <div class="book-chart-head">
          <h3>节气色谱</h3>
          <p>以四立分季，四季各有基准色；二十四节气又各有当令色。</p>
        </div>
        <div class="term-palette">${palette}</div>
      </div>
    </section>`;
}

let bookMap = null;
let bookMapResize = null;
let bookTerritoryGeo = null;

function disposeBookCharts() {
  bookMapResize?.disconnect();
  bookMapResize = null;
  bookMap?.dispose();
  bookMap = null;
  bookTerritoryGeo = null;
}

function setupBookCharts(container) {
  disposeBookCharts();
  const el = container.querySelector('#territory-map');
  const range = container.querySelector('#territory-range');
  if (!el || !range || typeof echarts === 'undefined') return;
  const card = el.closest('.territory-card');
  const statsEl = container.querySelector('#territory-stats');
  const nameEl = container.querySelector('#territory-now-name');
  const seasonEl = container.querySelector('#territory-now-season');
  const termBtns = [...container.querySelectorAll('.territory-term-btn')];
  const steps = [...container.querySelectorAll('.territory-step')];
  const styles = getComputedStyle(document.body);
  const ink = styles.getPropertyValue('--ink').trim() || '#1f1d19';
  let index = Math.min(SEASON_TERRITORY.length - 1, Math.max(0, +range.value || 0));

  bookMap = echarts.init(el);

  function mapData(i) {
    return ((bookTerritoryGeo && bookTerritoryGeo.features) || []).map(feature => {
      const full = feature.properties?.name;
      if (!full) return null;
      const season = territoryProvinceSeason(shortProvince(full), i) || 'winter';
      return { name: full, season, itemStyle: { areaColor: TERRITORY_SEASONS[season].color } };
    }).filter(Boolean);
  }

  function syncInfo() {
    const row = SEASON_TERRITORY[index];
    const meta = TERRITORY_SEASONS[territoryTermSeason(index)];
    card?.style.setProperty('--tc-current', meta.color);
    if (nameEl) nameEl.textContent = row[0];
    if (seasonEl) seasonEl.textContent = meta.cn;
    if (statsEl) statsEl.innerHTML = territoryStatsHtml(index);
    range.value = String(index);
    range.setAttribute('aria-valuetext', row[0]);
    termBtns.forEach((btn, i) => {
      const active = i === index;
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-selected', String(active));
      btn.tabIndex = active ? 0 : -1;
    });
    if (bookMap && bookTerritoryGeo) bookMap.setOption({ series: [{ data: mapData(index) }] });
  }

  function setIndex(next) {
    index = ((next % SEASON_TERRITORY.length) + SEASON_TERRITORY.length) % SEASON_TERRITORY.length;
    syncInfo();
  }

  range.addEventListener('input', () => setIndex(+range.value));
  termBtns.forEach(btn => {
    btn.addEventListener('click', () => setIndex(+btn.dataset.territoryIndex));
    btn.addEventListener('keydown', event => {
      if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
      event.preventDefault();
      const next = (index + (event.key === 'ArrowRight' ? 1 : -1) + 24) % 24;
      setIndex(next);
      termBtns[next]?.focus();
    });
  });
  steps.forEach(btn => btn.addEventListener('click', () => setIndex(index + (+btn.dataset.territoryStep))));
  syncInfo();

  loadChinaGeo().then(geo => {
    if (!el.isConnected || !bookMap) return;
    bookTerritoryGeo = territoryMapGeo(geo);
    echarts.registerMap('territory-china', bookTerritoryGeo);
    bookMap.setOption({
      backgroundColor: 'transparent',
      animation: true,
      animationDuration: 600,
      animationDurationUpdate: 280,
      tooltip: {
        trigger: 'item',
        backgroundColor: 'rgba(252,249,241,.97)',
        borderColor: '#d5d6c7',
        textStyle: { color: '#263c35', fontSize: 12 },
        extraCssText: 'line-height:1.7;box-shadow:0 10px 32px rgba(26,50,40,.12)',
        formatter: params => {
          const data = params.data;
          if (!data || !data.season) return '';
          const meta = TERRITORY_SEASONS[data.season];
          return `<strong>${esc(shortProvince(params.name))}</strong><br><span style="display:inline-block;width:8px;height:8px;border-radius:50%;background:${meta.color};margin-right:6px"></span>${meta.cn}季`;
        }
      },
      series: [{
        type: 'map',
        map: 'territory-china',
        roam: false,
        aspectScale: 0.85,
        zoom: 1.16,
        selectedMode: false,
        label: { show: false },
        itemStyle: { areaColor: '#d9d5c4', borderColor: 'rgba(252,249,241,.85)', borderWidth: .8 },
        emphasis: {
          label: { show: true, color: ink, fontSize: 11 },
          itemStyle: { areaColor: '#e7cf9e', borderColor: 'rgba(252,249,241,.95)' }
        },
        data: mapData(index)
      }]
    });
    bookMapResize = new ResizeObserver(() => bookMap?.resize());
    bookMapResize.observe(el);
  }).catch(() => {
    if (!el.isConnected) return;
    el.innerHTML = '<p class="map-loading">地图暂时无法加载。</p>';
  });
}


/* ---------- 全屏翻页 ---------- */

function renderScrollPage() {
  const container = document.getElementById('scroll-container');
  const panels = [
    sectionCover(),
    sectionToday(),
    sectionMap(),
    ...SEASONS.map(sectionSeason),
    sectionFeatures(),
    sectionData()
  ].filter(Boolean);

  disposeMapPanel();
  container.innerHTML = panels.join('');
  refreshToday();
  setupCoverSeasons(container);
  setupMapPanel(container);

  const dots = document.getElementById('section-dots');
  const sections = [...container.querySelectorAll('.panel')];
  dots.innerHTML = sections.map((s, i) =>
    `<a class="dot" data-idx="${i}" title="${esc(s.dataset.title)}"></a>`
  ).join('');

  dots.querySelectorAll('.dot').forEach(d => {
    d.addEventListener('click', () => {
      const target = sections[+d.dataset.idx];
      if (!target) return;
      /* mandatory 吸附会打断平滑滚动，跳转期间暂时关闭，结束后恢复 */
      container.style.scrollSnapType = 'none';
      container.scrollTo({ top: target.offsetTop, behavior: 'smooth' });
      window.setTimeout(() => { container.style.scrollSnapType = ''; }, 700);
    });
  });

  const animObserver = new IntersectionObserver(entries => {
    entries.forEach(e => e.target.classList.toggle('in-view', e.isIntersecting));
    const topIdx = sections.findIndex(s => s.classList.contains('in-view'));
    document.body.classList.toggle('header-solid', topIdx > 0);
  }, { threshold: 0.25 });
  sections.forEach(s => animObserver.observe(s));

  const snapObserver = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (!e.isIntersecting) return;
      const idx = sections.indexOf(e.target);
      dots.querySelectorAll('.dot').forEach(d => d.classList.toggle('active', +d.dataset.idx === idx));
      setSeason(e.target.dataset.season || null);
    });
  }, { threshold: 0.55 });
  sections.forEach(s => snapObserver.observe(s));
}

/* ---------- 节气详情 ---------- */

function renderTermDetail(termId) {
  const container = document.getElementById('scroll-container');
  const terms = store.terms || [];
  const t = terms.find(x => x.id === termId);

  if (!t) {
    container.innerHTML = `
      <section class="panel subpage-panel"><div class="subpage">
        ${emptyState(`未找到节气「${termId || ''}」`)}
      </div></section>`;
    return;
  }

  setSeason(t.season);

  const idx = terms.indexOf(t);
  const prev = terms[idx - 1];
  const next = terms[idx + 1];

  const houNotes = (store.houNotes || {})[t.id] || [];
  const hou = t.phenology.map((x, i) => `
    <div class="hou">
      <span class="hou-label">${HOU_LABELS[i] || `${cnNum(i + 1)}候`}</span>
      <span class="hou-text">${esc(stripHou(x))}</span>
      ${houNotes[i] ? `<span class="hou-note">${esc(houNotes[i])}</span>` : ''}
    </div>`).join('');

  const customs = t.customs.length
    ? `<div class="tag-list">${t.customs.map(c => noteHtml(c, 'tag', customLabel(c))).join('')}</div>`
    : `<p class="muted">资料未覆盖</p>`;

  const foods = t.foods.length
    ? `<ul class="food-list">${t.foods.map(f => `<li>${foodNoteHtml(f)}</li>`).join('')}</ul>`
    : `<p class="muted">资料未覆盖</p>`;

  const sources = t.sources.length
    ? `<ul class="source-list">${t.sources.map(s => `
        <li>${s.url
          ? sourceLink(s.text, s.url)
          : esc(s.text)}</li>`).join('')}</ul>`
    : `<p class="muted">资料未覆盖</p>`;

  /* 书中摘录：气候纪事、农谚、补充诗词 */
  const book = (store.bookExcerpts || {})[t.id];
  const explainHtml = book?.explain
    ? book.explain.split(/\n+/).filter(Boolean)
        .map((p, i) => `<p class="book-explain${i === 0 ? ' lead' : ''}">${esc(p)}</p>`).join('')
    : '';
  const climateFacts = book?.climate?.length
    ? `<section class="d-card d-wide">
        <h3>气候纪事<small class="book-tag">书摘</small></h3>
        <ul class="fact-list">${book.climate.map(x => `<li>${esc(x)}</li>`).join('')}</ul>
      </section>`
    : '';
  const proverbs = book?.proverbs?.length
    ? `<section class="d-card d-wide">
        <h3>农谚<small class="book-tag">书中引谚</small></h3>
        <div class="proverb-list">${book.proverbs.map(p => `<span class="proverb">${esc(p)}</span>`).join('')}</div>
      </section>`
    : '';
  const primaryPoem = t.poem ? String(t.poem.content).replace(/[「」]/g, '').trim() : '';
  const extraPoems = (book?.poems || [])
    .filter(p => p.text.trim() !== primaryPoem).slice(0, 2)
    .map(p => `<div class="poem-extra"><p class="poem-line">${esc(p.text)}</p>
      <cite class="poem-cite">${esc(`${p.who || ''}${p.title ? `《${p.title}》` : ''}`)}</cite></div>`).join('');
  const bookNote = book
    ? `<p class="book-note">气候纪事、农谚与补充诗词据宋英杰《二十四节气百科全书》（中信出版集团，2025）整理，原文有删节。</p>`
    : '';

  const termNotes = (store.bookNotes || []).filter(n => (n.terms || []).includes(t.id));
  const bookNotesCard = termNotes.length
    ? `<section class="d-card d-wide">
        <h3>书中名词<small class="book-tag">书摘详解</small></h3>
        <div class="note-list">${termNotes.map(n => `
          <article class="note-item"><h4>${esc(n.name)}</h4><p>${esc(n.text)}</p></article>`).join('')}</div>
      </section>`
    : '';

  const poem = t.poem
    ? `<section class="d-card d-wide poem-card">
        <h3>诗词</h3>
        <p class="poem-line">${esc(t.poem.content)}</p>
        <cite class="poem-cite">${esc(t.poem.title)}</cite>
        ${t.poemNote ? `<p class="muted">${esc(t.poemNote)}</p>` : ''}
        ${extraPoems}
      </section>`
    : `<section class="d-card d-wide"><h3>诗词</h3><p class="muted">资料未覆盖</p></section>`;

  container.innerHTML = `
    <section class="panel subpage-panel">
      <div class="subpage detail season-${esc(t.season)}">
        <a class="back-link" href="#cover">← 返回总览</a>

        <header class="detail-hero">
          <div>
            <p class="detail-kicker">第${cnNum(t.index + 1)}节气 · ${esc(t.seasonCn)}</p>
            <h2 class="detail-title">${esc(t.name)}</h2>
            <p class="detail-rule">${t.sun ? `太阳黄经${cnNum(t.sun)}度　｜　` : ''}${esc(cnText(t.calendar))}</p>
          </div>
          <span class="detail-glyph" aria-hidden="true">${esc(t.seasonCn)}</span>
        </header>

        ${readingPanel(t)}
        <div class="detail-grid">
          <section class="d-card d-wide"><h3>气候${explainHtml ? '<small class="book-tag">书摘解读</small>' : ''}</h3><p>${esc(t.climate) || '资料未覆盖'}</p>
            ${explainHtml ? `<div class="explain-block">${explainHtml}</div>` : ''}
          </section>

          ${climateFacts}

          <section class="d-card d-wide"><h3>三候<small class="gloss-hint">五日一候</small></h3>
            <p class="hou-intro">古人把每个节气约十五天分为三候，每候约五天，各取一种草木鸟兽的物候变化作为「候应」，一年合为七十二候。下面依次是${esc(t.name)}的一候、二候、三候。</p>
            ${hou ? `<div class="hou-row">${hou}</div>` : '<p class="muted">资料未覆盖</p>'}
          </section>

          ${proverbs}

          ${bookNotesCard}

          <section class="d-card"><h3>习俗<small class="gloss-hint">悬停看释义</small></h3>${customs}</section>
          <section class="d-card"><h3>食俗<small class="gloss-hint">悬停看做法</small></h3>${foods}</section>

          ${poem}

          <section class="d-card d-wide"><h3>资料来源</h3>${sources}</section>
        </div>${bookNote}

        <nav class="term-pager">
          ${prev ? `<a class="pager-link" href="#/term/${esc(prev.id)}"><span>← 上一节气</span>${esc(prev.name)}</a>` : '<span></span>'}
          ${next ? `<a class="pager-link pager-next" href="#/term/${esc(next.id)}"><span>下一节气 →</span>${esc(next.name)}</a>` : '<span></span>'}
        </nav>
      </div>
    </section>`;
  bindReadingPanel(container);
}

/* ---------- 关系图谱 ---------- */

const KG_CATEGORY = {
  phenology: { color: '#6f8b57', angle: -90 },
  custom:    { color: '#a9432f', angle: -38.6 },
  food:      { color: '#b06e39', angle: 12.9 },
  poem:      { color: '#3e7c99', angle: 64.3 },
  farming:   { color: '#8a7a3f', angle: 115.7 },
  similar:   { color: '#7a5a7f', angle: 167.1 },
  region:    { color: '#7a6a53', angle: 218.6 }
};

function shortText(text, max = 8) {
  const s = String(text || '');
  return s.length > max ? s.slice(0, max) + '…' : s;
}

/* ---------- 地域索引：按资料 region 原文归并到省域 ----------
   只认原文里出现过的地名，不改写、不外推；跨省泛称单独成组。 */

const REGION_PLACES = [
  ['衢州', '浙江'], ['宁波', '浙江'], ['湖州', '浙江'], ['嘉兴', '浙江'],
  ['海宁', '浙江'], ['台州', '浙江'], ['象山', '浙江'], ['舟山', '浙江'],
  ['绍兴', '浙江'], ['杭州', '浙江'], ['三门', '浙江'],
  ['南京', '江苏'], ['苏州', '江苏'], ['常熟', '江苏'], ['无锡', '江苏'],
  ['太湖', '江苏'], ['姑苏', '江苏'], ['苏南', '江苏'], ['苏北', '江苏'],
  ['荣成', '山东'], ['临沂', '山东'], ['烟台', '山东'], ['即墨', '山东'],
  ['莱阳', '山东'], ['鲁南', '山东'],
  ['石阡', '贵州'], ['肇兴', '贵州'],
  ['铜川', '陕西'], ['渭南', '陕西'], ['白水', '陕西'], ['晋南', '山西'],
  ['内乡', '河南'], ['漠河', '黑龙江'], ['哈尔滨', '黑龙江'],
  ['武汉', '湖北'], ['高明', '广东'], ['佛山', '广东'], ['潮汕', '广东'],
  ['广州', '广东'], ['粤东南', '广东'],
  ['安庆', '安徽'], ['皖南', '安徽'], ['资兴', '湖南'], ['湘中湘北', '湖南'],
  ['莆田', '福建'], ['闽南', '福建'], ['闽西', '福建'],
  ['川西', '四川'], ['台湾中南部', '台湾'], ['台湾西部沿海', '台湾']
];

const REGION_ZONES = [
  ['黄河流域', '黄河流域'], ['黄河以北', '黄河以北'],
  ['江南', '江南'], ['岭南', '岭南'], ['江浙', '江浙'],
  ['客家地区', '客家地区'], ['土家族地区', '土家族地区'],
  ['北方', '北方'], ['南方', '南方']
];

const PROVINCE_NAMES = ['北京', '天津', '上海', '重庆', '河北', '山西', '内蒙古',
  '辽宁', '吉林', '黑龙江', '江苏', '浙江', '安徽', '福建', '江西', '山东',
  '河南', '湖北', '湖南', '广东', '广西', '海南', '四川', '贵州', '云南',
  '西藏', '陕西', '甘肃', '青海', '宁夏', '新疆', '台湾', '香港', '澳门'];

const REGION_DICT = [
  ...REGION_ZONES.map(([word, label]) => ({ word, label, kind: 'zone', generic: false })),
  ...REGION_PLACES.map(([word, label]) => ({ word, label, kind: 'province', generic: false })),
  ...PROVINCE_NAMES.map(name => ({ word: name, label: name, kind: 'province', generic: true }))
];

/** 从一段地域原文里认出归属；同一省域若出现具体地名，就不再记省名 */
function matchRegionHits(text) {
  const found = new Map();
  REGION_DICT.forEach(item => {
    if (!text.includes(item.word)) return;
    const g = found.get(item.label) || { label: item.label, kind: item.kind, places: [] };
    if (!item.generic && !g.places.includes(item.word)) g.places.push(item.word);
    found.set(item.label, g);
  });
  return [...found.values()].map(g => ({
    label: g.label,
    kind: g.kind,
    places: g.places.length ? g.places : [g.label]
  }));
}

/** 建立地区索引：条目保留资料原文，多个地区共享同一段原文时各记一份 */
function buildRegionIndex(terms) {
  const groups = new Map();
  terms.forEach(term => {
    (term.regions || []).forEach(text => {
      matchRegionHits(text).forEach(hit => {
        let group = groups.get(hit.label);
        if (!group) {
          group = { label: hit.label, kind: hit.kind, entries: [], places: [] };
          groups.set(hit.label, group);
        }
        let entry = group.entries.find(e => e.term.id === term.id && e.text === text);
        if (!entry) {
          entry = { term, text, places: [] };
          group.entries.push(entry);
        }
        hit.places.forEach(place => {
          if (!entry.places.includes(place)) entry.places.push(place);
          if (!group.places.includes(place)) group.places.push(place);
        });
      });
    });
  });
  /* 未出现资料原文的省域与泛称区域也保留入口，便于查看地区知识卡与行旅建议 */
  PROVINCE_NAMES.forEach(label => {
    if (!groups.has(label)) groups.set(label, { label, kind: 'province', entries: [], places: [] });
  });
  REGION_ZONES.forEach(([, label]) => {
    if (!groups.has(label)) groups.set(label, { label, kind: 'zone', entries: [], places: [] });
  });
  return [...groups.values()]
    .sort((a, b) => b.entries.length - a.entries.length || a.label.localeCompare(b.label, 'zh'));
}

function kgItemLabel(it) {
  return (it.relation && it.relation.display_text) || (it.node && it.node.name) || it.text || '';
}

const KG_GROUP_HINTS = {
  phenology: '气候在草木鸟兽身上的可见信号',
  custom: '人们顺时应候的仪式与活动',
  food: '当季物产决定的餐桌选择 · 悬停看做法',
  poem: '诗人对眼前物候的书写',
  farming: '顺着节气安排的田间农活',
  similar: '物候节律可以对照阅读的节气',
  travel: '按这个节气的时令风物，去当地看什么、怎么玩'
};

/* 同一条目出现在多个节气时的呼应解读 */
const KG_SHARED_NOTES = {
  '鸿雁来': '雨水二候与白露一候都见鸿雁：春天北归繁殖，秋天南飞越冬，同一候应标记着候鸟的两次迁徙。',
  '放风筝': '清明、谷雨风大而稳，纸鸢容易借风而起，是春日的时令游戏。',
  '竖蛋': '春分、秋分昼夜平分，民间以竖蛋游戏取“阴阳相半、天地平衡”之意。',
  '粘雀子嘴': '春分、秋分都以汤圆粘雀嘴，祈求鸟雀不啄食庄稼。',
  '汤圆': '春分、秋分的汤圆既祭祖，也用来“粘雀子嘴”，把节气食物与农事祈愿连在一起。',
  '蟹': '秋分、寒露正是蟹肥之时，所谓“秋风起，蟹脚痒”。',
  '饺子': '立冬、冬至北方吃饺子，取“交子”谐音，也借热食御寒。',
  '糯米饭': '小寒、大寒吃糯米饭，糯米性温，是抵御湿冷的地方食俗。'
};

/** 单个关系条目的释义：物候取三候解释，习俗食俗取词表，诗词取原句 */
function relationItemNote(groupKey, it, cur) {
  if (groupKey === 'phenology') {
    const notes = (store.houNotes || {})[cur.id] || [];
    const order = Number(it.relation.order) || 0;
    return order ? notes[order - 1] || '' : '';
  }
  if (groupKey === 'poem') return it.node.quote || '';
  const full = it.relation.source_value || it.node.name || '';
  const isFood = groupKey === 'food';
  const label = isFood ? foodLabel(full) : customLabel(full);
  return glossaryNote(isFood ? 'food-label' : 'custom-label', full, label) || '';
}

/** 找出被两个以上节气共用的节点，构成跨节气的呼应 */
function buildSharedLinks(terms) {
  const map = new Map();
  terms.forEach(t => {
    REL_GROUPS.forEach(g => {
      uniqueRelationItems(t.relations[g.key]).forEach(it => {
        const key = (it.node && it.node.id) || kgItemLabel(it);
        if (!map.has(key)) {
          map.set(key, {
            name: (it.node && it.node.name) || kgItemLabel(it),
            quote: it.node && it.node.quote,
            groupKey: g.key,
            groupLabel: g.label,
            terms: []
          });
        }
        const entry = map.get(key);
        if (!entry.terms.includes(t.id)) entry.terms.push(t.id);
      });
    });
  });
  return [...map.values()].filter(x => x.terms.length > 1);
}

/** 当前节气的农事条目 */
function kgFarming(termId) {
  return ((store.kgExtra || {}).farming || {})[termId] || [];
}

/** 当前节气的地区旅行建议 */
function termTravelFor(term) {
  if (!term) return [];
  return ((store.termTravel || {})[term.name]) || [];
}

/** 当前节气的物候相似节气，按相似度从高到低 */
function kgSimilarList(termId, terms) {
  const pool = terms || store.terms || [];
  return ((store.kgExtra || {}).similarity || [])
    .filter(e => e.a === termId || e.b === termId)
    .map(e => {
      const otherId = e.a === termId ? e.b : e.a;
      const term = pool.find(t => t.id === otherId);
      if (!term) return null;
      return {
        id: term.id,
        name: term.name,
        seasonCn: term.seasonCn,
        score: Number(e.score) || 0,
        basis: e.basis || '',
        note: e.note || ''
      };
    })
    .filter(Boolean)
    .sort((x, y) => y.score - x.score || x.id.localeCompare(y.id));
}

/** 以当前节气为中心、四类关系为分支的径向关系图 */
function buildKgGraph(cur) {
  const W = 1000, H = 640, CX = 500, CY = 320;
  const HUB_R = 138, LEAF_R = 234;
  const edges = [], hubs = [], leaves = [];

  const branches = REL_GROUPS.map(g => ({
    key: g.key,
    label: g.label,
    color: KG_CATEGORY[g.key].color,
    angle: KG_CATEGORY[g.key].angle,
    items: uniqueRelationItems(cur.relations[g.key])
  }));
  branches.push({
    key: 'farming',
    label: '农事',
    color: KG_CATEGORY.farming.color,
    angle: KG_CATEGORY.farming.angle,
    items: kgFarming(cur.id).map(it => ({ node: { name: it.name }, note: it.note || '' }))
  });
  branches.push({
    key: 'similar',
    label: '相似节气',
    color: KG_CATEGORY.similar.color,
    angle: KG_CATEGORY.similar.angle,
    items: kgSimilarList(cur.id).map(s => ({ node: { name: s.name }, sim: s }))
  });
  branches.push({
    key: 'travel',
    label: '旅行建议',
    color: KG_CATEGORY.region.color,
    angle: KG_CATEGORY.region.angle,
    items: termTravelFor(cur).map(item => ({
      node: { name: item.label || item.place || item.region },
      note: `${item.title} · ${item.text}`,
      travel: item
    }))
  });

  branches.forEach(b => {
    const rad = b.angle * Math.PI / 180;
    const hx = CX + HUB_R * Math.cos(rad);
    const hy = CY + HUB_R * Math.sin(rad);

    edges.push(`<line class="kg-edge" x1="${CX}" y1="${CY}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" style="--c:${b.color}"/>`);
    hubs.push(`<g class="kg-hub" style="--c:${b.color}">
      <rect x="${(hx - 45).toFixed(1)}" y="${(hy - 17).toFixed(1)}" width="90" height="34" rx="17"/>
      <text x="${hx.toFixed(1)}" y="${(hy + 4).toFixed(1)}" text-anchor="middle">${b.label} · ${cnNum(b.items.length)}</text>
    </g>`);

    if (b.items.length === 0) {
      const lx = CX + (LEAF_R - 16) * Math.cos(rad);
      const ly = CY + (LEAF_R - 16) * Math.sin(rad);
      leaves.push(`<text class="kg-empty" x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" text-anchor="middle" style="--c:${b.color}">资料未收录</text>`);
      return;
    }

    const n = b.items.length;
    const span = n === 1 ? 0 : Math.min(42, 9 * n);

    b.items.forEach((it, i) => {
      const t = n === 1 ? 0 : i / (n - 1) - 0.5;
      const a = (b.angle + t * span) * Math.PI / 180;
      const r = LEAF_R + (i % 3) * 22;
      const x = CX + r * Math.cos(a);
      const y = CY + r * Math.sin(a);
      const label = kgItemLabel(it);
      const cos = Math.cos(a), sin = Math.sin(a);
      const anchor = cos > .28 ? 'start' : cos < -.28 ? 'end' : 'middle';
      const dx = anchor === 'start' ? 10 : anchor === 'end' ? -10 : 0;
      const dy = anchor === 'middle' ? (sin < 0 ? -12 : 18) : 4;
      const tip = it.sim
        ? `${it.node.name} · 相似 ${Math.round(it.sim.score * 100)}%${it.sim.basis ? ` · ${it.sim.basis}` : ''}`
        : it.note || label;

      const simAttr = it.sim ? ` data-sim="${esc(it.sim.id)}"` : '';
      edges.push(`<line class="kg-edge thin" x1="${hx.toFixed(1)}" y1="${hy.toFixed(1)}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" style="--c:${b.color}"/>`);
      leaves.push(`<g class="kg-leaf" style="--c:${b.color}" data-key="${esc(label)}"${simAttr}>
        <title>${esc(tip)}</title>
        <circle class="kg-hit" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="14"/>
        <circle class="kg-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5"/>
        <text x="${(x + dx).toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${anchor}">${esc(shortText(label))}</text>
      </g>`);
    });
  });

  return `
    <div class="kg-graph-card">
      <div class="kg-graph-cap">
        <span>关系网络 · ${esc(cur.name)}</span>
        <span class="kg-graph-hint">点击图中节点，可在下方定位对应条目</span>
      </div>
      <div class="kg-graph-scroll">
        <svg class="kg-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(cur.name)}关系图谱">
          <circle class="kg-ring" cx="${CX}" cy="${CY}" r="258"/>
          <circle class="kg-ring subtle" cx="${CX}" cy="${CY}" r="190"/>
          <g>${edges.join('')}</g>
          <g>${hubs.join('')}</g>
          <g>${leaves.join('')}</g>
          <g class="kg-center">
            <circle class="kg-center-halo" cx="${CX}" cy="${CY}" r="78"/>
            <circle class="kg-center-ring" cx="${CX}" cy="${CY}" r="56"/>
            <text class="kg-center-name" x="${CX}" y="${CY - 2}" text-anchor="middle">${esc(cur.name)}</text>
            <text class="kg-center-sub" x="${CX}" y="${CY + 22}" text-anchor="middle">第${cnNum(cur.index + 1)}节气 · ${esc(cur.seasonCn)}</text>
          </g>
        </svg>
      </div>
    </div>`;
}

/* 具体地点与泛称区域的代表坐标 [经度, 纬度]；其余地名优先复用 MAP_CITIES / MAP_REGIONS / MAP_PROVINCES */
const REGION_PLACE_COORDS = {
  湖州: [120.09, 30.89], 即墨: [120.45, 36.39], 莱阳: [120.71, 36.98],
  鲁南: [117.6, 35.0], 肇兴: [109.18, 25.9], 渭南: [109.51, 34.5], 白水: [109.59, 35.18],
  苏北: [119.0, 34.2], 苏南: [120.3, 31.6], 闽西: [116.9, 25.4], 闽南: [117.6, 24.9],
  粤东南: [115.8, 23.4], 皖南: [118.3, 30.0], 湘中湘北: [112.3, 28.2], 晋南: [111.4, 35.6],
  台湾中南部: [120.7, 23.6], 台湾西部沿海: [120.3, 23.8],
  江南: [120.2, 30.8], 岭南: [113.3, 23.1], 江浙: [120.3, 31.0],
  黄河流域: [113.6, 34.8], 黄河以北: [114.5, 38.0], 北方: [116.4, 39.9],
  南方: [112.9, 26.0], 客家地区: [116.1, 24.3], 土家族地区: [109.5, 29.5]
};

function placeCoord(name) {
  const city = MAP_CITIES.find(c => c[0] === name);
  if (city) return [city[2], city[3]];
  const region = MAP_REGIONS.find(r => r[0] === name);
  if (region) return [region[2], region[3]];
  const province = MAP_PROVINCES.find(p => p[0] === name);
  if (province) return [province[1], province[2]];
  return REGION_PLACE_COORDS[name] || null;
}

function provinceCenterFromGeo(geo, label) {
  const short = shortProvince(label);
  const feature = ((geo && geo.features) || []).find(f => shortProvince(f.properties?.name || '') === short);
  const center = feature?.properties?.center || feature?.properties?.centroid;
  return Array.isArray(center) && center.length >= 2 ? [center[0], center[1]] : null;
}

/** 地区图谱中的地点：同名地点合并，并记录它关联的节气 */
function regionGraphPlaces(region) {
  const map = new Map();
  region.entries.forEach(entry => {
    const names = entry.places && entry.places.length ? entry.places : [region.label];
    names.forEach(name => {
      if (!name) return;
      if (!map.has(name)) map.set(name, { name, termIds: [], termNames: [] });
      const place = map.get(name);
      if (!place.termIds.includes(entry.term.id)) {
        place.termIds.push(entry.term.id);
        place.termNames.push(entry.term.name);
      }
    });
  });
  /* 已有具体地点时，不再重复标注与地区同名的泛称点 */
  if (map.size > 1) map.delete(region.label);
  if (!map.size) map.set(region.label, { name: region.label, termIds: [], termNames: [] });
  return [...map.values()];
}

/** 以地区为中心、节气环绕、地点落在真实地图上的关系图 */
function buildRegionKgGraph(region) {
  const W = 1000, H = 660, CX = 500, CY = 330;
  const RX = 412, RY = 292;
  const color = KG_CATEGORY.region.color;
  const termNodes = [];

  const byTerm = new Map();
  region.entries.forEach(entry => {
    if (!byTerm.has(entry.term.id)) byTerm.set(entry.term.id, { term: entry.term });
  });
  const nodes = [...byTerm.values()].sort((a, b) => a.term.index - b.term.index);
  const n = nodes.length;
  const places = regionGraphPlaces(region);
  const subText = n
    ? `${cnNum(n)}个节气 · ${cnNum(places.length)}处地点`
    : '节气资料原文待收录 · 行旅建议见下方地区知识卡';

  nodes.forEach((node, i) => {
    const a = (n === 1 ? -90 : -90 + i * 360 / n) * Math.PI / 180;
    const x = CX + RX * Math.cos(a);
    const y = CY + RY * Math.sin(a);
    const cos = Math.cos(a), sin = Math.sin(a);
    const anchor = cos > .28 ? 'start' : cos < -.28 ? 'end' : 'middle';
    const dx = anchor === 'start' ? 11 : anchor === 'end' ? -11 : 0;
    const dy = anchor === 'middle' ? (sin < 0 ? -12 : 18) : 4;
    termNodes.push(`<g class="kg-leaf kg-region-term-node" style="--c:${color}" data-term="${esc(node.term.id)}" data-x="${x.toFixed(1)}" data-y="${y.toFixed(1)}">
      <title>${esc(node.term.name)} · ${esc(node.term.seasonCn)}</title>
      <circle class="kg-hit" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="16"/>
      <circle class="kg-dot" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="5"/>
      <text x="${(x + dx).toFixed(1)}" y="${(y + dy).toFixed(1)}" text-anchor="${anchor}">${esc(node.term.name)}</text>
    </g>`);
  });

  return `
    <div class="kg-graph-card">
      <div class="kg-graph-cap">
        <span>地区关系 · ${esc(region.label)}</span>
        <span class="kg-graph-hint">点击节气或地图上的地点，可在下方定位资料原文</span>
      </div>
      <div class="kg-graph-scroll">
        <svg class="kg-svg kg-region-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(region.label)}地区关系图谱">
          <text class="kg-region-map-title" x="34" y="46">${esc(region.label)}</text>
          <text class="kg-region-map-sub" x="34" y="68">${subText}</text>
          <g class="kg-region-map" data-region-map aria-hidden="true"></g>
          <g data-region-links></g>
          <g>${termNodes.join('')}</g>
          <g class="kg-region-places" data-region-places></g>
        </svg>
      </div>
    </div>`;
}

/* ---------- 地区图谱底图：省域或全国地图与真实地点投影 ---------- */

const PROVINCE_ADCODE = { promise: null };
function loadProvinceAdcode() {
  if (!PROVINCE_ADCODE.promise) {
    PROVINCE_ADCODE.promise = loadChinaGeo().then(geo => {
      const map = new Map();
      (geo.features || []).forEach(feature => {
        const p = feature.properties || {};
        if (p.adcode && p.name) map.set(shortProvince(p.name), String(p.adcode));
      });
      return map;
    }).catch(error => {
      PROVINCE_ADCODE.promise = null;
      throw error;
    });
  }
  return PROVINCE_ADCODE.promise;
}

function outlineRings(geo) {
  const rings = [];
  (geo.features || []).forEach(feature => {
    const geometry = feature.geometry;
    if (!geometry) return;
    if (geometry.type === 'Polygon') rings.push(...geometry.coordinates);
    else if (geometry.type === 'MultiPolygon') geometry.coordinates.forEach(poly => rings.push(...poly));
  });
  return rings.filter(ring => ring.length > 2);
}

/** 经纬度按等距圆柱投影铺进指定区域，返回底图路径与投影函数 */
function geoProjection(geo, box) {
  const rings = outlineRings(geo);
  if (!rings.length) return null;
  const points = rings.flat();
  const midLat = points.reduce((sum, p) => sum + p[1], 0) / points.length;
  const k = Math.cos(midLat * Math.PI / 180);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  rings.forEach(ring => ring.forEach(([lng, lat]) => {
    const x = lng * k, y = -lat;
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }));
  const spanX = maxX - minX || 1, spanY = maxY - minY || 1;
  const scale = Math.min(box.w / spanX, box.h / spanY);
  const ox = box.x + (box.w - spanX * scale) / 2 - minX * scale;
  const oy = box.y + (box.h - spanY * scale) / 2 - minY * scale;
  const project = ([lng, lat]) => [lng * k * scale + ox, -lat * scale + oy];
  const path = rings.map(ring => 'M' + ring.map(([lng, lat]) => {
    const [x, y] = project([lng, lat]);
    return `${x.toFixed(1)} ${y.toFixed(1)}`;
  }).join('L') + 'Z').join('');
  return { path, project };
}

async function paintRegionGraph(container, region) {
  const svg = container.querySelector('.kg-region-svg');
  if (!svg) return;
  const mapGroup = svg.querySelector('[data-region-map]');
  const linksGroup = svg.querySelector('[data-region-links]');
  const placesGroup = svg.querySelector('[data-region-places]');
  if (!mapGroup || !linksGroup || !placesGroup) return;
  const color = KG_CATEGORY.region.color;
  const termPos = new Map();
  svg.querySelectorAll('.kg-region-term-node').forEach(el => {
    termPos.set(el.dataset.term, { x: +el.dataset.x, y: +el.dataset.y });
  });

  let geo = null;
  let chinaGeo = null;
  let isProvinceGeo = false;
  try {
    chinaGeo = await loadChinaGeo();
    if (region.kind === 'province') {
      const adcodes = await loadProvinceAdcode();
      const adcode = adcodes.get(region.label);
      if (adcode) {
        geo = await loadProvinceGeo(adcode);
        isProvinceGeo = true;
      }
    }
    if (!geo) geo = territoryMapGeo(chinaGeo);
  } catch (error) {
    /* 底图加载失败时仍保留节气环与下方资料 */
  }
  if (!svg.isConnected) return;

  const box = isProvinceGeo ? { x: 250, y: 108, w: 500, h: 444 } : { x: 232, y: 100, w: 536, h: 460 };
  const proj = geo ? geoProjection(geo, box) : null;
  if (proj) mapGroup.innerHTML = `<path class="kg-region-shape" d="${proj.path}"/>`;

  const placed = [];
  regionGraphPlaces(region).forEach(place => {
    let coord = placeCoord(place.name);
    if (!coord && chinaGeo) coord = provinceCenterFromGeo(chinaGeo, place.name);
    if (!coord && region.kind === 'province') coord = provinceCenterFromGeo(geo, place.name);
    if (!coord) return;
    const [x, y] = proj ? proj.project(coord) : [500, 330];
    placed.push({ ...place, x, y });
  });

  /* 标签避让：依次尝试右、左、上、下四个位置，避免地名互相压住 */
  const labelBoxes = [];
  function labelPos(x, y, name) {
    const width = name.length * 12 + 4;
    const height = 14;
    const candidates = [
      { x: x + 9, y: y + 4, anchor: 'start' },
      { x: x - 9, y: y + 4, anchor: 'end' },
      { x, y: y - 11, anchor: 'middle' },
      { x, y: y + 19, anchor: 'middle' }
    ];
    for (const c of candidates) {
      const left = c.anchor === 'start' ? c.x : c.anchor === 'end' ? c.x - width : c.x - width / 2;
      const top = c.y - height;
      const boxRect = { left, right: left + width, top, bottom: top + height };
      const hit = labelBoxes.some(b => !(boxRect.right < b.left || boxRect.left > b.right || boxRect.bottom < b.top || boxRect.top > b.bottom));
      if (!hit) { labelBoxes.push(boxRect); return c; }
    }
    return candidates[0];
  }

  const linkPaths = [];
  const placeMarkup = placed.map(place => {
    const pos = labelPos(place.x, place.y, place.name);
    const termIds = place.termIds.join(',');
    place.termIds.forEach(termId => {
      const from = termPos.get(termId);
      if (!from) return;
      const mx = (from.x + place.x) / 2;
      const my = (from.y + place.y) / 2;
      const qx = mx + (500 - mx) * 0.16;
      const qy = my + (330 - my) * 0.16;
      linkPaths.push(`<path class="kg-edge thin kg-region-link" d="M${from.x.toFixed(1)} ${from.y.toFixed(1)} Q${qx.toFixed(1)} ${qy.toFixed(1)} ${place.x.toFixed(1)} ${place.y.toFixed(1)}" style="--c:${color}"/>`);
    });
    const tip = `${place.name}${place.termNames.length ? ' · ' + place.termNames.join('、') : ''}`;
    return `<g class="kg-leaf kg-region-place" style="--c:${color}" data-term="${esc(termIds)}">
      <title>${esc(tip)}</title>
      <circle class="kg-hit" cx="${place.x.toFixed(1)}" cy="${place.y.toFixed(1)}" r="12"/>
      <circle class="kg-dot" cx="${place.x.toFixed(1)}" cy="${place.y.toFixed(1)}" r="3.8"/>
      <text x="${pos.x.toFixed(1)}" y="${pos.y.toFixed(1)}" text-anchor="${pos.anchor}">${esc(place.name)}</text>
    </g>`;
  }).join('');

  linksGroup.innerHTML = linkPaths.join('');
  placesGroup.innerHTML = placeMarkup;
  bindRegionGraph(container);
}

function regionPickerHtml(regions, activeLabel) {
  const block = (title, list) => {
    if (!list.length) return '';
    return `
      <div class="kg-term-group">
        <p class="kg-term-group-label">${title}</p>
        <div class="kg-term-buttons">
          ${list.map(r => `<button type="button" class="kg-term-btn kg-region-btn${r.label === activeLabel ? ' active' : ''}" data-region="${esc(r.label)}">${esc(r.label)}${r.entries.length ? `<span>${cnNum(r.entries.length)}</span>` : ''}</button>`).join('')}
        </div>
      </div>`;
  };
  return block('省域', regions.filter(r => r.kind === 'province')) +
    block('泛称区域', regions.filter(r => r.kind === 'zone'));
}

/** 地区知识卡里的四立物候：立春、立夏、立秋、立冬，当前季节对应的一栏默认展开 */
function lisiKnowledgeHtml(lisi) {
  if (!lisi) return '';
  const currentTerm = lisiSeasonTerm((getCurrentTerm(store.terms) || {}).season || 'spring');
  const blocks = LISI_TERMS.map(term => {
    const entry = lisi[term];
    if (!entry) return '';
    const preview = String(entry.phenology || '').slice(0, 18);
    return `<details class="kg-lisi-item"${term === currentTerm ? ' open' : ''}>
      <summary><span>${term}</span><em>${esc(preview)}${String(entry.phenology || '').length > 18 ? '…' : ''}</em></summary>
      <div class="kg-lisi-body">
        ${Object.keys(LISI_FIELD_LABELS).map(key =>
          `<p><b>${LISI_FIELD_LABELS[key]}</b>${esc(entry[key] || '—')}</p>`).join('')}
      </div>
    </details>`;
  }).join('');
  if (!blocks) return '';
  return `<div class="kg-rk-field kg-rk-lisi">
    <h5>四立物候</h5>
    <div class="kg-lisi-grid">${blocks}</div>
    <p class="kg-lisi-note">据《中国物候地图·四立》整理；当前季节对应的立日默认展开。</p>
  </div>`;
}

/** 地区知识卡：展示地方气候、物候、习俗、饮食、农事等特色；无资料时显示待补充框架 */
function regionKnowledgeHtml(region) {
  const kb = store.regionKnowledge || {};
  const fields = kb.fields && kb.fields.length ? kb.fields : [
    { key: 'climate', label: '气候与物候' },
    { key: 'customs', label: '时令习俗' },
    { key: 'foods', label: '时令饮食' },
    { key: 'farming', label: '农事节律' },
    { key: 'places', label: '地方风物' },
    { key: 'travel', label: '行旅建议' }
  ];
  const data = (kb.regions || {})[region.label] || {};
  const lisi = lisiProvince(region.label);
  const has = key => Array.isArray(data[key]) ? data[key].length > 0 : Boolean(data[key]);
  const any = Boolean(data.summary) || fields.some(f => has(f.key)) || Boolean(lisi);

  if (!any) {
    return `<section class="kg-region-knowledge is-empty">
      <div class="kg-rk-head">
        <h4>地区知识卡<small>待补充</small></h4>
        <p>${esc(kb.note || '该地区的地方特色资料正在整理中。')}</p>
      </div>
      <div class="kg-rk-pending">${fields.map(f => `<span title="${esc(f.hint || '')}">${esc(f.label)}<em>待补充</em></span>`).join('')}</div>
    </section>`;
  }

  const items = value => (Array.isArray(value) ? value : [value]).filter(Boolean).map(it => {
    const text = typeof it === 'string' ? it : it.text || '';
    const source = typeof it === 'object' ? it.source || '' : '';
    if (!text) return '';
    return `<li>${esc(text)}${source ? `<small class="kg-rk-source">${esc(source)}</small>` : ''}</li>`;
  }).join('');

  return `<section class="kg-region-knowledge">
    <div class="kg-rk-head">
      <h4>地区知识卡<small>${esc(region.label)}</small></h4>
      ${data.summary ? `<p class="kg-rk-summary">${esc(data.summary)}</p>` : ''}
    </div>
    ${fields.filter(f => has(f.key)).map(f => `
      <div class="kg-rk-field">
        <h5>${esc(f.label)}</h5>
        <ul>${items(data[f.key])}</ul>
      </div>`).join('')}
    ${lisiKnowledgeHtml(lisi)}
    ${Array.isArray(data.sources) && data.sources.length
      ? `<p class="kg-rk-foot">资料来源：${data.sources.map(esc).join('；')}</p>` : ''}
  </section>`;
}

/** 地区图谱中的按节气游玩建议：由节气旅行建议数据反查 */
function regionTravelHtml(region) {
  const terms = store.terms || [];
  const rows = [];
  terms.forEach(term => {
    termTravelFor(term).forEach(item => {
      if (item.region === region.label) rows.push({ term, item });
    });
  });
  if (!rows.length) return '';
  return `<section class="kg-region-travel">
    <div class="kg-rk-head"><h4>按节气游玩<small>${esc(region.label)}</small></h4></div>
    <div class="kg-region-travel-list">${rows.map(({ term, item }) => `
      <article class="kg-region-travel-item">
        <a class="kg-rt-term" href="#/relations/${esc(term.id)}">${esc(term.name)}</a>
        <div class="kg-rt-copy">
          <strong>${esc(item.label || item.place || item.region)} · ${esc(item.title)}</strong>
          <p>${esc(item.text)}</p>
        </div>
      </article>`).join('')}</div>
  </section>`;
}

function regionDetailHtml(region) {
  const byTerm = new Map();
  region.entries.forEach(entry => {
    if (!byTerm.has(entry.term.id)) byTerm.set(entry.term.id, { term: entry.term, entries: [] });
    byTerm.get(entry.term.id).entries.push(entry);
  });
  const list = [...byTerm.values()].sort((a, b) => a.term.index - b.term.index);

  const meta = list.length
    ? `${cnNum(list.length)} 个节气 · ${cnNum(region.places.length)} 处地点 · ${cnNum(region.entries.length)} 条资料原文`
    : '节气资料原文待收录 · 地区知识卡与行旅建议如下';
  const entriesHtml = list.length
    ? `<div class="kg-region-list">
      ${list.map(({ term, entries }) => {
        const places = [...new Set(entries.flatMap(e => e.places))];
        return `
          <section class="kg-region-item" data-term="${esc(term.id)}">
            <div class="kg-region-item-head">
              <a class="kg-region-term" href="#/relations/${esc(term.id)}">${esc(term.name)}</a>
              <span class="kg-region-term-meta">第${cnNum(term.index + 1)}节气 · ${esc(term.seasonCn)}</span>
              <a class="text-link" href="#/term/${esc(term.id)}">节气资料 →</a>
            </div>
            ${entries.map(e => `<p class="kg-region-text">${esc(e.text)}</p>`).join('')}
            ${places.length ? `<div class="kg-region-places">${places.map(p => `<span>${esc(p)}</span>`).join('')}</div>` : ''}
          </section>`;
      }).join('')}
    </div>`
    : '<p class="kg-region-empty-note">该地区的节气资料原文暂未收录，可先阅读上方地区知识卡与行旅建议，也可在“物候地图”中查看当地节气风物。</p>';

  return `
    <div class="kg-detail-head">
      <div>
        <h3>${esc(region.label)}</h3>
        <p class="kg-detail-meta">${meta}</p>
      </div>
    </div>
    ${regionKnowledgeHtml(region)}
    ${regionTravelHtml(region)}
    ${entriesHtml}`;
}

/** 全部节气的物候相似网络：外圈为二十四节气，内部连线为相似关系 */
function buildSimilarityNetwork(cur, terms, extra) {
  const W = 1000, H = 640, CX = 500, CY = 320, R = 232;
  const edges = [], nodes = [];
  const pos = new Map();
  terms.forEach((t, i) => {
    const a = (-90 + i * 360 / terms.length) * Math.PI / 180;
    pos.set(t.id, { x: CX + R * Math.cos(a), y: CY + R * Math.sin(a), a });
  });

  (extra.similarity || []).forEach(e => {
    const p1 = pos.get(e.a), p2 = pos.get(e.b);
    if (!p1 || !p2) return;
    const score = Number(e.score) || 0;
    const active = e.a === cur.id || e.b === cur.id;
    const mx = (p1.x + p2.x) / 2, my = (p1.y + p2.y) / 2;
    const qx = CX + (mx - CX) * 0.38, qy = CY + (my - CY) * 0.38;
    const opacity = Math.max(.16, Math.min(.7, .1 + (score - .55) * 1.45));
    edges.push(`<path class="kg-sim-edge${active ? ' is-active' : ''}" d="M${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Q${qx.toFixed(1)} ${qy.toFixed(1)} ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}" style="--o:${opacity.toFixed(2)}">
      <title>${esc(`${e.a === cur.id ? cur.name : (terms.find(t => t.id === e.a) || {}).name || e.a} ↔ ${e.b === cur.id ? cur.name : (terms.find(t => t.id === e.b) || {}).name || e.b} · 相似 ${Math.round(score * 100)}% · ${e.basis || ''}`)}</title>
    </path>`);
  });

  terms.forEach(t => {
    const p = pos.get(t.id);
    const cos = Math.cos(p.a), sin = Math.sin(p.a);
    const isCur = t.id === cur.id;
    nodes.push(`<g class="kg-sim-node${isCur ? ' is-current' : ''}" data-term="${esc(t.id)}" style="--c:${MAP_SEASON_COLOR[t.season]}" transform="translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})">
      <title>${esc(t.name)}${isCur ? '（当前节气）' : ' · 点击查看'}</title>
      <circle r="${isCur ? 16 : 13}"/>
      <text y="4" text-anchor="middle">${esc(t.name)}</text>
    </g>`);
  });

  return `
    <div class="kg-graph-card kg-sim-card">
      <div class="kg-graph-cap">
        <span>物候相似网络 · 二十四节气</span>
        <span class="kg-graph-hint">高亮连线为与「${esc(cur.name)}」相似的节气 · 点击圆点切换</span>
      </div>
      <div class="kg-graph-scroll">
        <svg class="kg-svg kg-sim-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="二十四节气物候相似网络">
          <g>${edges.join('')}</g>
          <g>${nodes.join('')}</g>
        </svg>
      </div>
      <p class="kg-sim-note">${esc(extra.similarityNote || '')}</p>
    </div>`;
}

let relationsMode = 'term';
let selectedRegion = null;

function renderRelations(selectedId) {
  const container = document.getElementById('scroll-container');
  const kg = store.kg;
  const terms = store.terms || [];
  setSeason(null);

  if (!kg || terms.length === 0) {
    container.innerHTML = `<section class="panel subpage-panel"><div class="subpage">
      ${emptyState('关系数据未就绪')}
    </div></section>`;
    return;
  }

  const cur = terms.find(t => t.id === selectedId) ||
    getCurrentTerm(terms) || terms[0];

  const regionIndex = buildRegionIndex(terms);
  if (!regionIndex.some(r => r.label === selectedRegion)) {
    selectedRegion = regionIndex.length ? regionIndex[0].label : null;
  }

  const termPicker = SEASONS.map(s => {
    const list = terms.filter(t => t.season === s.key);
    if (!list.length) return '';
    return `
      <div class="kg-term-group">
        <p class="kg-term-group-label season-${s.key}">${s.cn}</p>
        <div class="kg-term-buttons">
          ${list.map(t => `<a class="kg-term-btn${t.id === cur.id ? ' active' : ''}" href="#/relations/${esc(t.id)}">${esc(t.name)}</a>`).join('')}
        </div>
      </div>`;
  }).join('');

  const total = REL_GROUPS.reduce((sum, g) => sum + uniqueRelationItems(cur.relations[g.key]).length, 0);
  const farmItems = kgFarming(cur.id);
  const similarItems = kgSimilarList(cur.id, terms);
  const extra = store.kgExtra || { farming: {}, similarity: [] };
  const groups = REL_GROUPS.map(g => {
    const items = uniqueRelationItems(cur.relations[g.key]);
    const first = items[0];
    const isFood = g.key === 'food';
    return `
      <section class="kg-group" data-group="${g.key}">
        <h4>${g.label}<span>${cnNum(items.length)}</span><em>${KG_GROUP_HINTS[g.key]}</em></h4>
        ${items.length
          ? `<div class="kg-items">${items.map(it => {
              const order = Number(it.relation.order) || 0;
              const label = g.key === 'phenology' && order
                ? `<b>${HOU_LABELS[order - 1]}</b>`
                : '';
              const name = it.node.name || kgItemLabel(it);
              const note = isFood ? '' : relationItemNote(g.key, it, cur);
              const tip = isFood ? foodHoverNote(it.relation.source_value || name, name) : '';
              return `<article class="kg-item" data-key="${esc(kgItemLabel(it))}">
                <p class="kg-item-name${tip ? ' has-gloss' : ''}"${tip ? ` tabindex="0" data-note="${esc(tip)}"` : ''}>${label}${esc(name)}</p>
                ${note ? `<p class="kg-item-note">${esc(note)}</p>` : ''}
              </article>`;
            }).join('')}</div>`
          : '<p class="muted">资料未覆盖</p>'}
        ${first && first.relation.source_url
          ? `<a class="kg-source" href="${esc(first.relation.source_url)}" target="_blank" rel="noopener">资料页 ↗</a>`
          : ''}
      </section>`;
  }).join('');

  const farmingGroup = `
    <section class="kg-group" data-group="farming">
      <h4>农事<span>${cnNum(farmItems.length)}</span><em>${KG_GROUP_HINTS.farming}</em></h4>
      ${farmItems.length
        ? `<div class="kg-items">${farmItems.map(it => `
            <article class="kg-item" data-key="${esc(it.name)}">
              <p class="kg-item-name">${esc(it.name)}</p>
              ${it.note ? `<p class="kg-item-note">${esc(it.note)}</p>` : ''}
            </article>`).join('')}</div>
          ${extra.farmingNote ? `<p class="kg-extra-note">${esc(extra.farmingNote)}</p>` : ''}`
        : '<p class="muted">资料未覆盖</p>'}
    </section>`;

  const similarGroup = `
    <section class="kg-group" data-group="similar">
      <h4>相似节气<span>${cnNum(similarItems.length)}</span><em>${KG_GROUP_HINTS.similar}</em></h4>
      ${similarItems.length
        ? `<div class="kg-items">${similarItems.map(s => `
            <a class="kg-item kg-item-link" href="#/relations/${esc(s.id)}" data-key="${esc(s.name)}">
              <p class="kg-item-name">${esc(s.name)}<b class="kg-score">相似 ${Math.round(s.score * 100)}%</b></p>
              ${s.basis ? `<p class="kg-item-note">${esc(s.basis)}</p>` : ''}
              ${s.note ? `<p class="kg-item-note kg-item-sub">${esc(s.note)}</p>` : ''}
            </a>`).join('')}</div>
          ${extra.similarityNote ? `<p class="kg-extra-note">${esc(extra.similarityNote)}</p>` : ''}`
        : '<p class="muted">资料未覆盖</p>'}
    </section>`;

  const travels = termTravelFor(cur);
  const travelGroup = `
    <section class="kg-group" data-group="travel">
      <h4>旅行建议<span>${cnNum(travels.length)}</span><em>${KG_GROUP_HINTS.travel}</em></h4>
      ${travels.length
        ? `<div class="kg-travel-list">${travels.map(item => {
            const label = item.label || item.place || item.region;
            return `<article class="kg-item kg-travel-item" data-key="${esc(label)}">
              <p class="kg-item-name">${esc(label)}<b class="kg-travel-title">${esc(item.title)}</b><span class="kg-travel-region">${esc(item.region)}</span></p>
              <p class="kg-item-note">${esc(item.text)}</p>
              <button type="button" class="kg-travel-link" data-region-link="${esc(item.region)}">查看${esc(item.region)}地区图谱 →</button>
            </article>`;
          }).join('')}</div>`
        : '<p class="muted">旅行建议资料未覆盖</p>'}
    </section>`;

  const bookCur = (store.bookExcerpts || {})[cur.id];
  const bookExplain = bookCur?.explain
    ? `<section class="kg-book">
        <h4>书中解读<small>书摘</small></h4>
        ${bookCur.explain.split(/\n+/).filter(Boolean).map(p => `<p>${esc(p)}</p>`).join('')}
      </section>`
    : '';

  const bookNotes = store.bookNotes || [];
  const bookNotesHtml = bookNotes.length
    ? `<section class="kg-notes">
        <div class="kg-notes-head">
          <h3>书中名词详解</h3>
          <p>摘自宋英杰《二十四节气百科全书》专题章节，可按关联节气跳转查看。</p>
        </div>
        <div class="kg-note-grid">${bookNotes.map(n => {
          const links = (n.terms || [])
            .map(id => terms.find(x => x.id === id)).filter(Boolean)
            .map(tm => `<a href="#/relations/${esc(tm.id)}">${esc(tm.name)}</a>`).join('');
          return `<article class="kg-note"><h4>${esc(n.name)}</h4><p>${esc(n.text)}</p>${links ? `<p class="kg-note-terms">${links}</p>` : ''}</article>`;
        }).join('')}</div>
      </section>`
    : '';

  const sharedLinks = buildSharedLinks(terms);
  const sharedLinksHtml = sharedLinks.length
    ? `<section class="kg-links">
        <div class="kg-links-head">
          <h3>节气之间的呼应</h3>
          <p>同一件物候、习俗或食物出现在不同节气，说明它们共享同一种气候条件或农事节律，而不是孤立的标签。</p>
        </div>
        <div class="kg-link-grid">${sharedLinks.map(item => {
          const note = KG_SHARED_NOTES[item.name] ||
            (item.groupKey === 'poem'
              ? item.quote
              : glossaryNote(item.groupKey === 'food' ? 'food-label' : 'custom-label', item.name, item.name)) || '';
          const links = item.terms
            .map(id => terms.find(t => t.id === id)).filter(Boolean)
            .map(t => `<a href="#/relations/${esc(t.id)}">${esc(t.name)}</a>`).join('');
          return `<article class="kg-link">
            <span class="kg-link-type">${esc(item.groupLabel)}</span>
            <h4>${esc(item.name)}</h4>
            <p>${esc(note || '在多个节气中重复出现，是跨节气的共同物候或做法。')}</p>
            <div class="kg-link-terms">${links}</div>
          </article>`;
        }).join('')}</div>
      </section>`
    : '';

  const regionMode = relationsMode === 'region' && regionIndex.length > 0;
  const region = regionMode
    ? (regionIndex.find(r => r.label === selectedRegion) || regionIndex[0])
    : null;

  const graphHtml = regionMode ? buildRegionKgGraph(region) : buildKgGraph(cur);
  const detailInner = regionMode
    ? regionDetailHtml(region)
    : `<div class="kg-detail-head">
            <div>
              <h3>${esc(cur.name)}</h3>
              <p class="kg-detail-meta">${esc(cnDate(cur))} · 共${cnNum(total + farmItems.length + similarItems.length + travels.length)}条关系 · ${cnNum(travels.length)}条旅行建议</p>
            </div>
            <a class="text-link" href="#/term/${esc(cur.id)}">查看节气资料 →</a>
          </div>
          ${bookExplain}
          ${groups}
          ${farmingGroup}
          ${similarGroup}
          ${travelGroup}`;
  const layout = `<div class="kg-layout">
      <aside class="kg-terms">${regionMode ? regionPickerHtml(regionIndex, region.label) : termPicker}</aside>
      <div class="kg-main">
        ${graphHtml}
        <div class="kg-detail">${detailInner}</div>
      </div>
    </div>`;

  container.innerHTML = `
    <section class="panel subpage-panel">
      <div class="subpage relations">
        <a class="back-link" href="#cover">← 返回总览</a>

        <div class="subpage-head">
          <p class="eyebrow">KNOWLEDGE GRAPH</p>
          <h2 class="subpage-title">关系图谱</h2>
          <p class="subpage-desc">同一个节气里，天时、物候、人事与诗文原本是一件事的四面：物候是气候留下的信号，习俗与食俗是人顺应时令的做法，诗词把眼前的景候写成句子。图谱把它们放在一张网上，并找出一件事在不同节气之间的呼应。</p>
          <div class="kg-tabs" role="group" aria-label="图谱视角">
            <button type="button" class="kg-tab${regionMode ? '' : ' is-active'}" data-kg-mode="term">按节气</button>
            <button type="button" class="kg-tab${regionMode ? ' is-active' : ''}" data-kg-mode="region">按地区</button>
          </div>
        </div>

        <div class="kg-reading">
          <strong>怎么读这张图</strong>
          <p>左侧选择节气或地区，右侧图谱同步切换。按节气看，中心是节气，七条枝分别是物候、习俗、食俗、诗词、农事、相似节气与旅行建议，旅行建议会按这个节气推荐适合去的地区和玩法，并可跳转到对应地区图谱；按地区看，节气环绕省域或全国地图，连线落在真实地点上，地区知识卡下方还会列出按节气安排的游玩建议。点击图中节点，下方会定位到对应条目并给出释义；页末“节气之间的呼应”列出被多个节气共用的条目，说明它们共享的气候条件或农事节律。</p>
        </div>

        ${layout}

        ${regionMode ? '' : buildSimilarityNetwork(cur, terms, extra)}

        ${sharedLinksHtml}

        ${bookNotesHtml}
      </div>
    </section>`;

  bindKgTabs(container, cur.id);
  bindRegionChips(container, cur.id);
  bindTravelLinks(container, cur.id);
  if (regionMode) { bindRegionGraph(container); paintRegionGraph(container, region); }
  else { bindKgGraph(container); bindSimilarityNetwork(container); }
}

/** 从节气旅行建议跳到对应地区的图谱 */
function bindTravelLinks(container, termId) {
  container.querySelectorAll('[data-region-link]').forEach(btn => {
    btn.addEventListener('click', () => {
      const label = btn.dataset.regionLink;
      if (!label) return;
      relationsMode = 'region';
      selectedRegion = label;
      renderRelations(termId);
      const scroll = document.getElementById('scroll-container');
      const target = scroll.querySelector('.kg-layout');
      if (target) {
        scroll.style.scrollBehavior = 'auto';
        scroll.scrollTop = Math.max(0, target.offsetTop - 86);
        scroll.style.scrollBehavior = '';
      }
    });
  });
}

function bindKgTabs(container, termId) {
  container.querySelectorAll('[data-kg-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      if (relationsMode === btn.dataset.kgMode) return;
      relationsMode = btn.dataset.kgMode;
      renderRelations(termId);
    });
  });
}

function bindRegionChips(container, termId) {
  container.querySelectorAll('[data-region]').forEach(btn => {
    btn.addEventListener('click', () => {
      selectedRegion = btn.dataset.region;
      renderRelations(termId);
    });
  });
}

function bindRegionGraph(container) {
  container.querySelectorAll('.kg-region-term-node, .kg-region-place').forEach(node => {
    if (node.dataset.bound) return;
    node.dataset.bound = '1';
    node.addEventListener('click', () => {
      const ids = String(node.dataset.term || '').split(',').filter(Boolean);
      if (!ids.length) return;
      const targets = [...container.querySelectorAll('.kg-region-item')]
        .filter(el => ids.includes(el.dataset.term));
      if (!targets.length) return;
      targets[0].scrollIntoView({ block: 'center', behavior: 'smooth' });
      targets.forEach(target => {
        target.classList.remove('is-flash');
        void target.offsetWidth;
        target.classList.add('is-flash');
        setTimeout(() => target.classList.remove('is-flash'), 1600);
      });
    });
  });
}

/** 点击图谱叶节点，定位并高亮下方对应条目；相似节气节点直接跳转 */
function bindKgGraph(container) {
  const leaves = container.querySelectorAll('.kg-leaf');
  if (!leaves.length) return;

  leaves.forEach(leaf => {
    leaf.addEventListener('click', () => {
      const simId = leaf.dataset.sim;
      if (simId) { location.hash = `#/relations/${simId}`; return; }
      const key = leaf.dataset.key;
      const chip = [...container.querySelectorAll('.kg-item, .kg-chip')]
        .find(el => el.dataset.key === key);
      if (!chip) return;
      chip.scrollIntoView({ block: 'center', behavior: 'smooth' });
      chip.classList.remove('is-flash');
      void chip.offsetWidth;
      chip.classList.add('is-flash');
      setTimeout(() => chip.classList.remove('is-flash'), 1600);
    });
  });
}

/** 点击物候相似网络中的节气节点，切换到该节气的图谱 */
function bindSimilarityNetwork(container) {
  container.querySelectorAll('.kg-sim-node').forEach(node => {
    node.addEventListener('click', () => {
      const id = node.dataset.term;
      if (id) location.hash = `#/relations/${id}`;
    });
  });
}

/* ---------- 空状态 ---------- */

function emptyState(title) {
  const missing = store.problems.length
    ? `<ul>${store.problems.map(p => `<li class="missing">✕ ${esc(p)}</li>`).join('')}</ul>`
    : '';
  return `
    <div class="empty-state">
      <h2>${esc(title)}</h2>
      <p>数据未就绪，本页面不使用写死内容。</p>
      ${missing || '<p>请确认交付目录中的 solar_terms.json 与 relations.json 可访问。</p>'}
    </div>`;
}

/* ---------- 节气集章 ---------- */

const SEAL_KEY = 'solar-terms-seals';

/* 每个节气一枚专属肖形：草木、云雨、虫鸟、日月与器物 */
const SEAL_ICONS = {
  '立春': '<path d="M0 20V-1" stroke="#000" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M0 6C-11 4-15-6-6-11C-1-13 0-5 0 6Z" fill="#000"/><path d="M1-2C10-6 15-16 5-19C1-20 0-11 1-2Z" fill="#000"/><path d="M-13 20H13" stroke="#000" stroke-width="1.8" stroke-linecap="round"/>',
  '雨水': '<path d="M-16 2C-16-5-10-9-5-8C-3-15 6-17 10-11C16-11 19-6 17-2Z" fill="#000"/><circle cx="-8" cy="10" r="2.2" fill="#000"/><circle cx="0" cy="16" r="2.2" fill="#000"/><circle cx="8" cy="9" r="2.2" fill="#000"/>',
  '惊蛰': '<ellipse cx="0" cy="3" rx="7.5" ry="11" fill="#000"/><circle cx="0" cy="-11" r="4.2" fill="#000"/><path d="M-2-14L-8-20M2-14L8-20" stroke="#000" stroke-width="1.6" stroke-linecap="round"/><path d="M-7-3L-14-7M-7 3L-14 7M-6 9L-12 13M7-3L14-7M7 3L14 7M6 9L12 13" stroke="#000" stroke-width="1.6" stroke-linecap="round"/>',
  '春分': '<path d="M0-14C8-12 12-4 10 4L22 14L6 12L0 20L-6 12L-22 14L-10 4C-12-4-8-12 0-14Z" fill="#000"/>',
  '清明': '<path d="M-16-18C-6-12 2-2 7 20" stroke="#000" stroke-width="2.2" fill="none" stroke-linecap="round"/><ellipse cx="-10" cy="-8" rx="5" ry="2.2" transform="rotate(-35 -10 -8)" fill="#000"/><ellipse cx="-2" cy="-1" rx="5" ry="2.2" transform="rotate(-20 -2 -1)" fill="#000"/><ellipse cx="4" cy="7" rx="5" ry="2.2" transform="rotate(10 4 7)" fill="#000"/><ellipse cx="-6" cy="4" rx="4.6" ry="2" transform="rotate(-10 -6 4)" fill="#000"/>',
  '谷雨': '<path d="M0 20V-18" stroke="#000" stroke-width="2" stroke-linecap="round"/><g fill="#000"><ellipse cx="-4" cy="-12" rx="4" ry="2.2" transform="rotate(-35 -4 -12)"/><ellipse cx="4" cy="-12" rx="4" ry="2.2" transform="rotate(35 4 -12)"/><ellipse cx="-4" cy="-4" rx="4" ry="2.2" transform="rotate(-35 -4 -4)"/><ellipse cx="4" cy="-4" rx="4" ry="2.2" transform="rotate(35 4 -4)"/><ellipse cx="-4" cy="4" rx="4" ry="2.2" transform="rotate(-35 -4 4)"/><ellipse cx="4" cy="4" rx="4" ry="2.2" transform="rotate(35 4 4)"/></g>',
  '立夏': '<path d="M0 4C-15 4-19-6-9-13C-3-17 3-17 9-13C19-6 15 4 0 4Z" fill="#000"/><path d="M0 4V20" stroke="#000" stroke-width="2" stroke-linecap="round"/><path d="M-12 18H12" stroke="#000" stroke-width="1.6" stroke-linecap="round"/>',
  '小满': '<path d="M0 20V-16" stroke="#000" stroke-width="2" stroke-linecap="round"/><g fill="#000"><ellipse cx="-3.4" cy="-11" rx="3.4" ry="1.9" transform="rotate(-30 -3.4 -11)"/><ellipse cx="3.4" cy="-11" rx="3.4" ry="1.9" transform="rotate(30 3.4 -11)"/><ellipse cx="-3.6" cy="-4" rx="3.6" ry="2" transform="rotate(-30 -3.6 -4)"/><ellipse cx="3.6" cy="-4" rx="3.6" ry="2" transform="rotate(30 3.6 -4)"/><ellipse cx="-3.4" cy="3" rx="3.4" ry="1.9" transform="rotate(-30 -3.4 3)"/><ellipse cx="3.4" cy="3" rx="3.4" ry="1.9" transform="rotate(30 3.4 3)"/></g>',
  '芒种': '<path d="M0 20C-1 8-8 0-16-6M0 20C0 6-2-6-6-14M0 20C1 8 8 0 15-5" stroke="#000" stroke-width="2.2" fill="none" stroke-linecap="round"/><path d="M-14 20H14" stroke="#000" stroke-width="1.6" stroke-linecap="round"/>',
  '夏至': '<circle r="8.5" fill="#000"/><g stroke="#000" stroke-width="2" stroke-linecap="round"><path d="M0-13V-20M0 13V20M-13 0H-20M13 0H20M-9.2-9.2L-14-14M9.2 9.2L14 14M-9.2 9.2L-14 14M9.2-9.2L14-14"/></g>',
  '小暑': '<path d="M0 18L-16-7A18 18 0 0 1 16-7Z" fill="#000"/><path d="M0 18L-8-3M0 18L0-11M0 18L8-3" stroke="#fff" stroke-width="1.4"/><circle cx="0" cy="18" r="2.4" fill="#fff"/>',
  '大暑': '<ellipse cx="0" cy="4" rx="6.5" ry="11" fill="#000"/><circle cx="0" cy="-9" r="3.6" fill="#000"/><path d="M-6-2C-16-8-18 2-13 8M6-2C16-8 18 2 13 8" stroke="#000" stroke-width="2" fill="none"/><path d="M-2-12L-6-18M2-12L6-18" stroke="#000" stroke-width="1.5" stroke-linecap="round"/>',
  '立秋': '<path d="M0-20C8-16 14-8 13 0C12 9 5 15 0 20C-5 15-12 9-13 0C-14-8-8-16 0-20Z" fill="#000"/><path d="M0-16V20M0 2L-7 9M0 2L7 9M0-6L-6-1M0-6L6-1" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>',
  '处暑': '<path d="M-16 0C-16-7-10-11-5-10C-3-17 6-19 10-13C16-13 19-8 17-4H-16Z" fill="#000"/><path d="M-14 9H8M-6 15H16" stroke="#000" stroke-width="2" stroke-linecap="round"/>',
  '白露': '<path d="M0-19C5-11 11-3 11 3A11 11 0 0 1-11 3C-11-3-5-11 0-19Z" fill="#000"/><path d="M-14 17C-10 14-6 14-2 17M2 17C6 14 10 14 14 17" stroke="#000" stroke-width="1.8" fill="none" stroke-linecap="round"/>',
  '秋分': '<path d="M5-17A16 16 0 1 0 5 17A13 13 0 1 1 5-17Z" fill="#000"/><circle cx="14" cy="-8" r="1.8" fill="#000"/><circle cx="17" cy="3" r="1.3" fill="#000"/>',
  '寒露': '<g fill="#000"><circle cx="0" cy="-9" r="4"/><circle cx="8.6" cy="-2.8" r="4"/><circle cx="5.3" cy="7.3" r="4"/><circle cx="-5.3" cy="7.3" r="4"/><circle cx="-8.6" cy="-2.8" r="4"/><circle r="4.6"/></g>',
  '霜降': '<circle cx="0" cy="4" r="12" fill="#000"/><path d="M0-20V-9" stroke="#000" stroke-width="2.2" stroke-linecap="round"/><path d="M-8-8L0-12L8-8L0-4Z" fill="#000"/><path d="M8-13C14-15 17-11 16-7C12-7 9-9 8-13Z" fill="#000"/>',
  '立冬': '<path d="M-16 2C-16 14-8 20 0 20C8 20 16 14 16 2Z" fill="#000"/><path d="M-10 2L-8-4M-4 2L-2-5M2 2L3-5M8 2L8-4" stroke="#fff" stroke-width="1.5"/>',
  '小雪': '<g stroke="#000" stroke-width="1.8" stroke-linecap="round"><path d="M0-10V10M-8.7-5L8.7 5M-8.7 5L8.7-5M0-10L-3-12M0-10L3-12M0 10L-3 12M0 10L3 12M-8.7-5L-10.7-2M-8.7-5L-9.4-8M8.7 5L10.7 2M8.7 5L9.4 8M-8.7 5L-9.4 8M-8.7 5L-10.7 2M8.7-5L9.4-8M8.7-5L10.7-2"/></g>',
  '大雪': '<path d="M-20 14L-7-8L1 4L9-12L21 14Z" fill="#000"/><path d="M-12 2L-7-8L-2 0M8-4L9-12L13-4" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
  '冬至': '<path d="M-16 6H16C16 14 9 18 0 18C-9 18-16 14-16 6Z" fill="#000"/><circle cx="-8" cy="-4" r="5" fill="#000"/><circle cx="3" cy="-8" r="5" fill="#000"/><circle cx="10" cy="-1" r="4.4" fill="#000"/><path d="M-8 11H8" stroke="#fff" stroke-width="1.4" stroke-linecap="round"/>',
  '小寒': '<path d="M-20 14C-8 10-2 0 4-10C8-16 14-18 19-16" stroke="#000" stroke-width="2.2" fill="none" stroke-linecap="round"/><g fill="#000"><circle cx="-8.5" cy="-2" r="2"/><circle cx="-13.5" cy="-1" r="2"/><circle cx="-11" cy="-6" r="2"/><circle cx="-11" cy="2.5" r="2"/><circle cx="-6" cy="-5" r="2"/><circle cx="8" cy="-11" r="1.8"/><circle cx="5" cy="-8" r="1.8"/><circle cx="11" cy="-8" r="1.8"/><circle cx="8" cy="-4.5" r="1.8"/></g>',
  '大寒': '<path d="M0-19L16-10V10L0 19L-16 10V-10Z" fill="none" stroke="#000" stroke-width="2"/><path d="M0-19V19M-16-10L16 10M-16 10L16-10M0-8L-7-12M0-8L7-12M0 8L-7 12M0 8L7 12" stroke="#000" stroke-width="1.4" stroke-linecap="round"/>'
};

function sealRecords() {
  try {
    const data = JSON.parse(localStorage.getItem(SEAL_KEY) || '{}');
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch (error) {
    return {};
  }
}

function saveSeal(id) {
  const records = sealRecords();
  records[id] = new Date().toISOString();
  try { localStorage.setItem(SEAL_KEY, JSON.stringify(records)); } catch (error) { /* 隐私模式下仅本次有效 */ }
}

function sealDateText(iso) {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? '' : `${date.getFullYear()}.${pad2(date.getMonth() + 1)}.${pad2(date.getDate())}`;
}

/* ---------- 印章册页：本机照片 ---------- */

const SEAL_PHOTO_KEY = 'solar-terms-seal-photos';
const SEAL_PHOTO_MAX = 6;

function sealPhotoStore() {
  try {
    const data = JSON.parse(localStorage.getItem(SEAL_PHOTO_KEY) || '{}');
    return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
  } catch (error) {
    return {};
  }
}

function saveSealPhotos(termId, list) {
  const all = sealPhotoStore();
  all[termId] = list;
  try {
    localStorage.setItem(SEAL_PHOTO_KEY, JSON.stringify(all));
    return true;
  } catch (error) {
    window.alert('本机浏览器存储空间不足，请先移除部分图片再试。');
    return false;
  }
}

/** 压到 1000px 内再存，避免 localStorage 很快占满 */
function readPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('read'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('decode'));
      img.onload = () => {
        const scale = Math.min(1, 1000 / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', .82));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });
}

function albumPhotoMarkup(photo) {
  return `<figure class="album-photo" data-id="${esc(photo.id)}"
      style="left:${Number(photo.x) || 0}%;top:${Number(photo.y) || 0}%;width:${Number(photo.w) || 34}%">
      <img src="${photo.src}" alt="节气照片" draggable="false">
      <button type="button" class="photo-del" aria-label="移除图片">×</button>
      <span class="photo-handle" aria-hidden="true"></span>
    </figure>`;
}

/* ---------- 图集导出：节气知识与诗词水印 ---------- */

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image'));
    img.src = src;
  });
}

/* 节气无收录诗词时的默认题诗 */
const DEFAULT_SEAL_POEM = {
  who: '宋代慧开', title: '颂古四十八首',
  text: '春有百花秋有月，夏有凉风冬有雪。若无闲事挂心头，便是人间好时节。'
};

/** 可选的诗词：本站收录 + 交付资料补充，去重；没有收录时给默认诗词 */
function sealPoemChoices(term) {
  const list = [];
  if (term.poem && term.poem.content) {
    list.push({ who: term.poem.title, title: '', text: term.poem.content });
  }
  for (const item of store.termPoems?.[term.id] || []) {
    if (!item || !item.text) continue;
    if (list.some(p => p.text === item.text)) continue;
    list.push({ who: item.who || '', title: item.title || '', text: item.text });
  }
  if (!list.length) list.push(DEFAULT_SEAL_POEM);
  return list;
}

function sealPoemTitle(poem) {
  return `${poem.who || ''}${poem.title ? `《${poem.title}》` : ''}`;
}

/** 题跋只题诗词：按当前节气选诗，没有收录时用默认诗词 */
function sealPosterCopy(term, choice) {
  const poem = choice || sealPoemChoices(term)[0];
  return {
    label: '题诗',
    title: sealPoemTitle(poem),
    lines: [poem.text].filter(Boolean)
  };
}

/** 按宽度断行，超出 maxLines 时末行截断加省略号 */
function wrapText(ctx, text, maxWidth, maxLines) {
  const lines = [];
  let line = '';
  for (const ch of [...String(text || '')]) {
    if (line && ctx.measureText(line + ch).width > maxWidth) {
      lines.push(line);
      line = ch;
    } else {
      line += ch;
    }
  }
  if (line) lines.push(line);
  const clipped = lines.slice(0, Math.max(1, maxLines));
  if (lines.length > maxLines) clipped[clipped.length - 1] = clipped[clipped.length - 1].slice(0, -1) + '…';
  return clipped;
}

/** 4:3 册页 + 节气印 + 诗词题跋，合成一张可下载的图 */
async function composeSealPoster(term, photos, stampIso, choice) {
  const W = 1240;
  const M = 60;
  /* 册页保持 4:3，与页面里的册页比例一致；画布只留标题、册页与署款 */
  const A = { x: M, y: 300, w: W - M * 2, h: 840 };
  const H = A.y + A.h + 180;
  const kai = '"STKaiti","KaiTi","Kaiti SC","Songti SC","Noto Serif SC",serif';
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#f7f3ea';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(31,29,25,.18)';
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 26, W - 52, H - 52);

  ctx.fillStyle = '#8b8375';
  ctx.font = `15px ${kai}`;
  ctx.letterSpacing = '8px';
  ctx.fillText('T I M E   O F   S E A S O N S', M, 92);
  ctx.letterSpacing = '0px';
  ctx.fillStyle = '#1f1d19';
  ctx.font = `62px ${kai}`;
  ctx.fillText(`${term.name}印`, M, 188);
  ctx.fillStyle = '#8b8375';
  ctx.font = `17px ${kai}`;
  ctx.letterSpacing = '3px';
  ctx.fillText(`二十四节气 · ${term.seasonCn} · 盖印于 ${sealDateText(stampIso)}`, M, 236);
  ctx.letterSpacing = '0px';

  try {
    const svg = sealStampSvg(term, term.index, 'export')
      .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="108" height="108" style="color:#a9432f" ')
      .replace('fill="currentColor"', 'fill="#a9432f"');
    const seal = await loadImage(`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
    ctx.drawImage(seal, W - M - 228, 58, 228, 228);
  } catch (error) { /* 印图失败时仍导出文字与照片 */ }

  ctx.save();
  ctx.beginPath();
  ctx.rect(A.x, A.y, A.w, A.h);
  ctx.clip();
  ctx.fillStyle = '#fbf8f1';
  ctx.fillRect(A.x, A.y, A.w, A.h);

  for (const photo of photos) {
    try {
      const img = await loadImage(photo.src);
      const px = A.x + (Number(photo.x) || 0) / 100 * A.w;
      const py = A.y + (Number(photo.y) || 0) / 100 * A.h;
      const pw = Math.max(60, (Number(photo.w) || 34) / 100 * A.w);
      const ph = pw * img.height / img.width;
      const mat = 9;
      ctx.save();
      ctx.shadowColor = 'rgba(31,29,25,.26)';
      ctx.shadowBlur = 22;
      ctx.shadowOffsetY = 9;
      ctx.fillStyle = '#fdfbf5';
      ctx.fillRect(px, py, pw + mat * 2, ph + mat * 2 + 6);
      ctx.restore();
      ctx.drawImage(img, px + mat, py + mat, pw, ph);
    } catch (error) { /* 跳过损坏图片 */ }
  }

  ctx.fillStyle = 'rgba(169,67,47,.07)';
  ctx.font = `34px ${kai}`;
  ctx.translate(A.x + A.w / 2, A.y + A.h / 2);
  ctx.rotate(-0.34);
  for (let gx = -3; gx <= 3; gx += 1) {
    for (let gy = -3; gy <= 3; gy += 1) {
      ctx.fillText('时序知微', gx * 270, gy * 205);
    }
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(31,29,25,.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(A.x - 1, A.y - 1, A.w + 2, A.h + 2);

  /* 题跋直接落进册页右下角，像钤在册页上的一方小印 */
  const seasonInk = { spring: '#6f8b57', summer: '#3e7c99', autumn: '#b06e39', winter: '#5b6b7f' }[term.season] || '#a9432f';
  const copy = sealPosterCopy(term, choice);
  const inset = 26;
  const padX = 20;
  const padY = 16;
  const panelW = Math.round(A.w * .54);
  const bodySize = 24;
  const lead = 38;
  const maxBodyLines = 6;
  const maxTextW = panelW - padX * 2 - 10;
  ctx.font = `${bodySize}px ${kai}`;
  ctx.letterSpacing = '0px';
  const bodyLines = [];
  for (const line of copy.lines) {
    const room = maxBodyLines - bodyLines.length;
    if (room <= 0) break;
    bodyLines.push(...wrapText(ctx, line, maxTextW, room));
  }
  const labelH = 24;
  const titleH = copy.title ? 32 : 0;
  const panelH = padY * 2 + labelH + titleH + Math.max(1, bodyLines.length) * lead;
  const px = A.x + A.w - inset - panelW;
  const py = A.y + A.h - inset - panelH;

  /* 题跋水印：与册页一致，正放、随季节换色、半透明如钤在照片上的一枚闲章 */
  ctx.save();
  ctx.globalAlpha = .55;
  ctx.strokeStyle = seasonInk;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(px + .75, py + .75, panelW - 1.5, panelH - 1.5);

  const rx = px + panelW - padX - 8;
  ctx.textAlign = 'right';
  ctx.fillStyle = seasonInk;
  ctx.font = `15px ${kai}`;
  ctx.letterSpacing = '6px';
  ctx.fillText(copy.label, rx, py + padY + 14);
  ctx.letterSpacing = '0px';
  let ty = py + padY + labelH;
  if (copy.title) {
    ctx.fillStyle = seasonInk;
    ctx.font = `22px ${kai}`;
    ctx.fillText(copy.title, rx, ty + 22);
    ty += titleH;
  }
  ctx.fillStyle = seasonInk;
  ctx.font = `${bodySize}px ${kai}`;
  bodyLines.forEach((row, i) => ctx.fillText(row, rx, ty + 24 + i * lead));
  ctx.restore();
  ctx.textAlign = 'left';

  ctx.fillStyle = 'rgba(31,29,25,.16)';
  ctx.fillRect(M, H - 108, W - M * 2, 1);

  ctx.fillStyle = '#8b8375';
  ctx.font = `15px ${kai}`;
  ctx.letterSpacing = '3px';
  ctx.fillText('时序知微 · 察时序之变，知天地精微', M, H - 72);
  ctx.textAlign = 'right';
  ctx.fillText(`${term.name}印 · 二十四节气`, W - M, H - 72);
  ctx.textAlign = 'left';
  ctx.letterSpacing = '0px';

  return new Promise((resolve, reject) => {
    canvas.toBlob(blob => (blob ? resolve(blob) : reject(new Error('blob'))), 'image/png');
  });
}

/** 一枚印章：朱底、节气肖形、镂空节气名与毛边 */
function sealStampSvg(term, index, scope) {
  const uid = `seal-${scope}-${term.id}`;
  const chars = [...term.name];
  const step = 28;
  const startX = 54 - (chars.length - 1) * step / 2;
  /* 字一律正放：只让墨色深浅有别，不做歪斜，瑕疵交给滤镜的侵蚀与毛边 */
  const glyphs = chars.map((ch, i) => {
    const seed = index * 31 + i * 17 + ch.charCodeAt(0);
    const x = startX + i * step;
    const op = (0.9 + (seed % 5) / 50).toFixed(2);
    return `<text x="${x.toFixed(1)}" y="94" fill="#000"
      font-family="STKaiti, KaiTi, 'Kaiti SC', serif" font-size="27" text-anchor="middle"
      opacity="${op}">${esc(ch)}</text>`;
  }).join('');
  const specks = Array.from({ length: 7 }, (_, i) => {
    const seed = index * 53 + i * 29 + 11;
    const cx = 12 + (seed * 7) % 84;
    const cy = 12 + (seed * 13) % 84;
    const r = 0.5 + (seed % 4) * 0.3;
    return `<circle cx="${cx}" cy="${cy}" r="${r.toFixed(1)}" fill="#000" opacity=".55"/>`;
  }).join('');
  return `<svg class="seal-svg" viewBox="0 0 108 108" role="img" aria-label="${esc(term.name)}印章">
    <defs>
      <filter id="${uid}-rough" x="-12%" y="-12%" width="124%" height="124%">
        <feTurbulence type="fractalNoise" baseFrequency=".055" numOctaves="3" seed="${index * 7 + 5}"/>
        <feDisplacementMap in="SourceGraphic" scale="3"/>
      </filter>
      <filter id="${uid}-ink" x="-20%" y="-20%" width="140%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency=".13" numOctaves="3" seed="${index * 11 + 3}"/>
        <feDisplacementMap in="SourceGraphic" scale="2.3"/>
      </filter>
      <filter id="${uid}-wear" x="-12%" y="-12%" width="124%" height="124%">
        <feTurbulence type="fractalNoise" baseFrequency=".5" numOctaves="2" seed="${index * 13 + 7}" result="grain"/>
        <feColorMatrix in="grain" type="matrix" result="holes"
          values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 13 -7.4"/>
        <feComposite in="SourceGraphic" in2="holes" operator="out" result="eaten"/>
        <feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="${index * 5 + 2}" result="edge"/>
        <feDisplacementMap in="eaten" in2="edge" scale="1.4" xChannelSelector="R" yChannelSelector="G"/>
      </filter>
      <mask id="${uid}-cut">
        <rect width="108" height="108" fill="#fff"/>
        <g filter="url(#${uid}-ink)" transform="translate(54 35)">${SEAL_ICONS[term.name] || ''}</g>
        <g filter="url(#${uid}-wear)">${glyphs}</g>
        <rect x="9" y="9" width="90" height="90" fill="none" stroke="#000" stroke-width="1.6"
          opacity=".55" filter="url(#${uid}-ink)"/>
        ${specks}
      </mask>
    </defs>
    <rect x="4" y="4" width="100" height="100" rx="3" fill="currentColor"
      filter="url(#${uid}-rough)" mask="url(#${uid}-cut)"/>
  </svg>`;
}

function renderSealsPage() {
  const terms = store.terms || [];
  const period = solarTermPeriod(store.termTimes);
  const current = getCurrentTerm(terms, period);
  const progress = termProgress(period);
  const records = sealRecords();
  const total = terms.length || 24;
  const count = terms.filter(term => records[term.id]).length;
  const collectedAt = current && records[current.id] ? sealDateText(records[current.id]) : '';
  const houText = current && progress && current.phenology[progress.hou] ? stripHou(current.phenology[progress.hou]) : '';

  const card = (term, index) => {
    const collected = Boolean(records[term.id]);
    const now = Boolean(current && term.id === current.id);
    return `<a class="seal-card${collected ? ' is-collected' : ''}${now ? ' is-current' : ''}"
      href="#/seal/${esc(term.id)}" data-seal="${esc(term.id)}">
      <span class="seal-figure" style="--rot:${((index % 5) - 2) * 1.1}deg">${sealStampSvg(term, index, 'card')}</span>
      <span class="seal-name">${esc(term.name)}</span>
      <span class="seal-note">${collected ? '已集' : now ? '今日可集' : '待集'}</span>
    </a>`;
  };

  const seasonBlock = season => {
    const list = terms.filter(term => term.season === season.key);
    if (!list.length) return '';
    const got = list.filter(term => records[term.id]).length;
    return `<section class="seal-season season-${season.key}">
      <header class="seal-season-head">
        <span class="seal-season-cn">${season.cn}</span>
        <span class="seal-season-en">${season.en}</span>
        <em>${got} / ${list.length}</em>
      </header>
      <div class="seal-grid">${list.map(term => card(term, terms.indexOf(term))).join('')}</div>
    </section>`;
  };

  const nowBlock = current ? `<section class="seal-now">
      <span class="seal-now-mark">${sealStampSvg(current, terms.indexOf(current), 'now')}</span>
      <div class="seal-now-body">
        <p class="seal-now-k">当下节气 · 北京时间</p>
        <h3>${esc(current.name)}<span>${period.current ? esc(period.current.start.slice(5, 16).replace('T', ' ')) : ''} 交节</span></h3>
        <p class="seal-now-desc">${esc(houText || '候应资料未覆盖')}</p>
        ${collectedAt
          ? `<span class="seal-done">已集此印 · ${esc(collectedAt)}</span>`
          : `<button type="button" class="seal-stamp" id="stamp-now">盖下「${esc(current.name)}」之印</button>`}
      </div>
    </section>` : '';

  const page = aiPage('节气集章', `<div class="seal-intro">
      <div>
        <p class="qa-kicker">SEAL OF THE SEASONS</p>
        <p class="seal-lead">二十四节气，一节气一印。逢交节之时为当下盖一枚朱印；集满一年，便是一册自己的时序。点开任意印章，还可以放入自己的照片。</p>
      </div>
      <div class="seal-progress">
        <span class="seal-count"><strong>${count}</strong><i>/ ${total}</i></span>
        <span class="seal-bar"><b style="width:${total ? (count / total * 100).toFixed(1) : 0}%"></b></span>
        <button type="button" class="seal-reset" id="seal-reset">清空集章</button>
      </div>
    </div>
    ${nowBlock}
    <div class="seal-book">${SEASONS.map(seasonBlock).join('')}</div>`);
  page.classList.add('seals-page');

  page.addEventListener('click', event => {
    const reset = event.target.closest('#seal-reset');
    if (reset) {
      if (window.confirm('清空已经收集的节气印章？')) {
        try { localStorage.removeItem(SEAL_KEY); } catch (error) { /* 忽略 */ }
        renderSealsPage();
      }
      return;
    }
    const stamp = event.target.closest('#stamp-now');
    if (stamp && current) {
      saveSeal(current.id);
      showSealGain(current, renderSealsPage);
      return;
    }
  });
}

/** 盖印后明确告知：这枚印已经收入印章册 */
function showSealGain(term, onClose) {
  document.querySelector('.seal-gain')?.remove();
  const terms = store.terms || [];
  const records = sealRecords();
  const count = terms.filter(item => records[item.id]).length;
  const box = document.createElement('div');
  box.className = 'seal-gain';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', `${term.name}印已收入印章册`);
  box.innerHTML = `<div class="seal-gain-card">
    <p class="seal-gain-kicker">SEAL ACQUIRED · 收入印章册</p>
    <div class="seal-gain-mark">${sealStampSvg(term, terms.indexOf(term), 'gain')}</div>
    <h3>${esc(term.name)}印</h3>
    <p class="seal-gain-date">盖印于 ${sealDateText(new Date().toISOString())}</p>
    <p class="seal-gain-count">已集 <strong>${count}</strong> / ${terms.length || 24}</p>
    <div class="seal-gain-actions">
      <a class="seal-gain-primary" href="#/seal/${esc(term.id)}">打开册页</a>
      <button type="button" class="seal-gain-close">继续集章</button>
    </div>
  </div>`;
  document.body.appendChild(box);
  let closed = false;
  const close = () => {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', key);
    box.remove();
    if (onClose) onClose();
  };
  const key = event => { if (event.key === 'Escape') close(); };
  box.querySelector('.seal-gain-close').addEventListener('click', close);
  box.querySelector('.seal-gain-primary').addEventListener('click', () => {
    closed = true;
    document.removeEventListener('keydown', key);
    box.remove();
    if (location.hash === `#/seal/${term.id}` && onClose) onClose();
  });
  box.addEventListener('click', event => { if (event.target === box) close(); });
  document.addEventListener('keydown', key);
}

/** 单枚印章的册页：放入照片，自由拖动与缩放 */
function renderSealDetail(id) {
  const terms = store.terms || [];
  const term = terms.find(item => item.id === id);
  if (!term) {
    const page = aiPage('印章未找到', `<div class="empty-state"><h2>没有找到这枚印章</h2>
      <p>请返回<a class="text-link" href="#/seals">印章册</a>重新选择。</p></div>`);
    return;
  }
  const index = terms.indexOf(term);
  const records = sealRecords();
  const collected = Boolean(records[term.id]);
  const period = solarTermPeriod(store.termTimes);
  const current = getCurrentTerm(terms, period);
  const isCurrent = Boolean(current && current.id === term.id);
  const photos = collected ? (sealPhotoStore()[term.id] || []).slice(0, SEAL_PHOTO_MAX) : [];
  const poemChoices = collected ? sealPoemChoices(term) : [];
  const poemLabel = poem => `${poem.who || '佚名'}「${poem.text.slice(0, 10)}${poem.text.length > 10 ? '…' : ''}」`;

  const album = collected ? `<section class="seal-album-wrap">
      <div class="seal-album-head">
        <div>
          <h4>我的册页</h4>
          <p>为这枚${esc(term.name)}印添几张照片：拖动摆放，右下角缩放。</p>
        </div>
        <div class="seal-album-tools">
          <label class="seal-watermark">题诗
            <select id="seal-watermark">
              ${poemChoices.map((poem, i) =>
                `<option value="${i}">${esc(poemLabel(poem))}</option>`).join('')}
            </select>
          </label>
          <label class="seal-upload">添加图片<input type="file" accept="image/*" multiple id="seal-file" hidden></label>
          <button type="button" class="seal-export" id="seal-export">导出图集</button>
          <button type="button" class="seal-reset" id="seal-clear-photos">清空图片</button>
        </div>
      </div>
      <div class="seal-album" id="seal-album">
        <span class="seal-album-seal" aria-hidden="true">${sealStampSvg(term, index, 'album')}</span>
        <p class="seal-album-empty"${photos.length ? ' hidden' : ''}>还没有照片。点“添加图片”，把这一刻放进印章里。</p>
        ${photos.map(albumPhotoMarkup).join('')}
        <div class="seal-inscription season-${esc(term.season)}" id="seal-inscription" aria-hidden="true"></div>
      </div>
      <p class="seal-album-note">图片只保存在本机浏览器；水印就落在册页右下角，导出时会一并带上。</p>
    </section>` : '';

  const body = `<div class="seal-detail">
    <div class="seal-detail-head">
      <span class="seal-detail-mark">${sealStampSvg(term, index, 'detail')}</span>
      <div class="seal-detail-body">
        <p class="qa-kicker">${esc(term.seasonEn)} · ${esc(term.seasonCn)}</p>
        <h3>${esc(term.name)}<span>印</span></h3>
        <p class="seal-detail-state">${collected
          ? `已于 ${sealDateText(records[term.id])} 收入印章册`
          : isCurrent
            ? '此印尚待收集，可在下方盖下当下之印。'
            : '此印尚未收集。只有交节当令时可盖，待它再来。'}</p>
        <div class="seal-detail-actions">
          ${!collected && isCurrent ? `<button type="button" class="seal-stamp" id="stamp-detail">盖下「${esc(term.name)}」之印</button>` : ''}
          <a class="seal-back" href="#/seals">← 返回印章册</a>
          <a class="text-link" href="#/term/${esc(term.id)}">查看节气资料 →</a>
        </div>
      </div>
    </div>
    ${album || `<p class="seal-locked">收集此印后，可在这里放入自己的照片。</p>`}
  </div>`;

  const page = aiPage(`${term.name} · 印章`, body);
  page.classList.add('seals-page');
  page.addEventListener('click', event => {
    if (event.target.closest('#stamp-detail')) {
      saveSeal(term.id);
      showSealGain(term, () => renderSealDetail(id));
    }
  });
  if (collected) initSealAlbum(page, term, photos, records[term.id], poemChoices);
}

function initSealAlbum(page, term, initial, stampIso, choices) {
  const album = page.querySelector('#seal-album');
  if (!album) return;
  let photos = initial.map(photo => ({ ...photo }));
  const poems = choices || [];
  const empty = album.querySelector('.seal-album-empty');
  const persist = () => saveSealPhotos(term.id, photos);
  const paint = () => {
    album.querySelectorAll('.album-photo').forEach(node => node.remove());
    album.insertAdjacentHTML('beforeend', photos.map(albumPhotoMarkup).join(''));
    if (empty) empty.hidden = photos.length > 0;
  };

  const watermark = page.querySelector('#seal-watermark');
  const currentWatermark = () => {
    const index = Number(watermark?.value);
    return poems[Number.isInteger(index) && poems[index] ? index : 0] || poems[0];
  };
  /* 册页上的题跋：随题诗下拉即时改写，所见即导出后的样子 */
  const inscription = page.querySelector('#seal-inscription');
  const renderInscription = () => {
    if (!inscription) return;
    const copy = sealPosterCopy(term, currentWatermark());
    inscription.innerHTML = [
      `<span class="seal-inscription-label">${esc(copy.label)}</span>`,
      copy.title ? `<span class="seal-inscription-title">${esc(copy.title)}</span>` : '',
      `<span class="seal-inscription-body">${copy.lines.map(esc).join('<br>')}</span>`
    ].join('');
  };
  watermark?.addEventListener('change', renderInscription);
  renderInscription();

  const input = page.querySelector('#seal-file');
  if (input) {
    input.addEventListener('change', async () => {
      const files = [...input.files].filter(file => file.type.startsWith('image/'));
      const room = SEAL_PHOTO_MAX - photos.length;
      if (room <= 0) {
        window.alert(`每个节气最多放 ${SEAL_PHOTO_MAX} 张图片。`);
        input.value = '';
        return;
      }
      input.disabled = true;
      for (const file of files.slice(0, room)) {
        try {
          const src = await readPhoto(file);
          const n = photos.length;
          photos.push({ id: `p${Date.now()}-${n}`, src, x: 8 + (n % 3) * 16, y: 10 + (n % 2) * 20, w: 34 });
        } catch (error) { /* 跳过无法读取的图片 */ }
      }
      input.disabled = false;
      input.value = '';
      if (photos.length) {
        if (persist()) paint();
      }
    });
  }

  page.querySelector('#seal-clear-photos')?.addEventListener('click', () => {
    if (!photos.length || !window.confirm('清空这枚印章里的照片？')) return;
    photos = [];
    persist();
    paint();
  });

  const exportBtn = page.querySelector('#seal-export');
  if (exportBtn) {
    exportBtn.addEventListener('click', async () => {
      if (exportBtn.disabled) return;
      const choice = currentWatermark();
      const label = exportBtn.textContent;
      exportBtn.disabled = true;
      exportBtn.textContent = '正在导出…';
      try {
        const blob = await composeSealPoster(term, photos, stampIso, choice);
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `时序知微-${term.name}印.png`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 3000);
      } catch (error) {
        window.alert('导出失败，请稍后重试。');
      }
      exportBtn.disabled = false;
      exportBtn.textContent = label;
    });
  }

  album.addEventListener('pointerdown', event => {
    const figure = event.target.closest('.album-photo');
    if (!figure) return;
    const photo = photos.find(item => item.id === figure.dataset.id);
    if (!photo) return;
    if (event.target.closest('.photo-del')) {
      photos = photos.filter(item => item.id !== photo.id);
      persist();
      paint();
      return;
    }
    event.preventDefault();
    const resizing = Boolean(event.target.closest('.photo-handle'));
    const rect = album.getBoundingClientRect();
    const startX = event.clientX;
    const startY = event.clientY;
    const originX = photo.x;
    const originY = photo.y;
    const originW = photo.w;
    figure.classList.add('is-active');
    try { figure.setPointerCapture(event.pointerId); } catch (error) { /* 忽略 */ }

    const move = ev => {
      if (resizing) {
        photo.w = Math.min(70, Math.max(12, originW + (ev.clientX - startX) / rect.width * 100));
        figure.style.width = `${photo.w}%`;
      } else {
        photo.x = Math.min(100 - photo.w, Math.max(0, originX + (ev.clientX - startX) / rect.width * 100));
        photo.y = Math.min(84, Math.max(0, originY + (ev.clientY - startY) / rect.height * 100));
        figure.style.left = `${photo.x}%`;
        figure.style.top = `${photo.y}%`;
      }
    };
    const end = () => {
      figure.classList.remove('is-active');
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      window.removeEventListener('pointercancel', end);
      persist();
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
    window.addEventListener('pointercancel', end);
  });
}

/* ---------- 顶部菜单悬浮板块 ---------- */

const NAV_MENUS = {
  overview: [
    ['封面 · 今日节气', '实时天光与今日节气卡', '.panel-cover'],
    ['今日仪表盘', '交节进度、物候、太阳与月相', '.panel-today'],
    ['物候地图', '立体山河、天气图层与三日预报', '.panel-map'],
    ['四季风物', '春、夏、秋、冬二十四个节气', '.panel-season'],
    ['探索与数据', '图谱、问答、地域对比入口', '.panel-features'],
    ['数据说明', '资料范围与来源说明', '.panel-data']
  ],
  atlas: [
    ['立体物候地图', '可旋转的中国立体地形地图', '.atlas-layout'],
    ['天气与三日预报', '实时气温、天气状态与预报', '.map-forecast'],
    ['四季疆域', '二十四节气四季版图消长', '.book-chart-card'],
    ['节气色谱', '四季基准色与节气当令色', '.term-palette']
  ],
  relations: [
    ['关系图谱', '当前节气的关系网络', '.kg-graph-card'],
    ['物候相似网络', '二十四节气相似关系一览', '.kg-sim-card'],
    ['书中解读', '《二十四节气百科全书》节气解读', '.kg-book'],
    ['书中名词详解', '七十二候、花信风、数九、三伏…', '.kg-notes'],
    ['节气之间的呼应', '跨节气共享的物候与习俗', '.kg-links']
  ],
  qa: [
    ['向节气提问', '节气、时令与传统文化问答', '.qa-stage'],
    ['会话与偏好', '历史问答与节气上下文', '.qa-topbar']
  ],
  studio: [
    ['开始创作', '选节气与体裁生成时令文字', '.studio-shell'],
    ['支持体裁', '朋友圈文案、科普短文、海报题签、节气小诗', '.studio-kinds'],
    ['创作说明', '生成结果的复制与重写', '.studio-intro']
  ],
  seals: [
    ['节气印章册', '一节气一印，集满一年', '.seal-grid'],
    ['当下节气印', '当令可盖的节气印章', '.seal-now'],
    ['集章说明', '印章与册页使用说明', '.seal-intro']
  ]
};

let pendingNavScroll = null;

function goToNavTarget(route, target) {
  const scrollNow = () => {
    const el = target && document.querySelector(target);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };
  if (location.hash === route) { scrollNow(); return; }
  pendingNavScroll = target || '';
  location.hash = route;
}

function initNavMenus() {
  document.querySelectorAll('.site-nav a[data-nav]').forEach(link => {
    const items = NAV_MENUS[link.dataset.nav];
    if (!items) return;
    const route = link.getAttribute('href');
    const wrap = document.createElement('div');
    wrap.className = 'nav-item';
    link.parentNode.insertBefore(wrap, link);
    wrap.appendChild(link);
    const panel = document.createElement('div');
    panel.className = 'nav-submenu';
    panel.innerHTML = `<div class="nav-submenu-inner">${items.map(([label, desc, target]) => `
      <a class="nav-subitem" href="${esc(route)}" data-target="${esc(target)}">
        <strong>${esc(label)}</strong><span>${esc(desc)}</span>
      </a>`).join('')}</div>`;
    wrap.appendChild(panel);
    panel.addEventListener('click', event => {
      const item = event.target.closest('.nav-subitem');
      if (!item) return;
      event.preventDefault();
      goToNavTarget(route, item.dataset.target);
    });
  });
}

/* ---------- 路由 ---------- */

function parseHash() {
  const h = location.hash.replace(/^#\/?/, '');
  const parts = h.split('/');
  return { name: parts[0] || 'cover', param: parts[1] };
}

let lastRoute = null;

function render() {
  disposeMapPanel();
  disposeBookCharts();
  disposeCompareMap();
  stopCoverSeasons();
  window.clearTimeout(todayTimer);
  const { name, param } = parseHash();
  const container = document.getElementById('scroll-container');
  const dots = document.getElementById('section-dots');
  const isScroll = name === 'cover' || name === 'overview';
  const prevRoute = lastRoute;
  const prevScrollTop = container.scrollTop;
  /* 关系图谱里切换节气时保留当前滚动位置，直接看到新节气的图谱与资料 */
  const keepScroll = Boolean(prevRoute && prevRoute.name === 'relations' && name === 'relations'
    && (prevRoute.param || '') !== (param || '') && relationsMode !== 'region');
  lastRoute = { name, param: param || '' };

  document.body.classList.remove('header-solid');
  document.body.classList.toggle('is-subpage', !isScroll);
  document.body.classList.toggle('is-atlas', name === 'atlas');
  document.body.classList.toggle('qa-view', name === 'qa');
  dots.style.display = isScroll ? '' : 'none';

  document.querySelectorAll('[data-nav]').forEach(a => {
    a.classList.toggle('active', a.dataset.nav === (name === 'seal' ? 'seals' : name));
  });

  const views = {
    cover:     renderScrollPage,
    overview:  renderScrollPage,
    atlas:     renderAtlasPage,
    compare:   renderComparePage,
    term:      () => renderTermDetail(param),
    relations: () => renderRelations(param),
    qa:        () => renderQa(param),
    studio:    renderStudio,
    seals:     renderSealsPage,
    seal:      () => renderSealDetail(param)
  };

  if (isScroll) setSeason(null);
  (views[name] || renderScrollPage)();

  /* 子页面切换时立即回到顶部，避免被 scroll-behavior 拖成平滑滚动；
     关系图谱内切换节气则停在原位置，直接呈现新节气内容 */
  container.style.scrollBehavior = 'auto';
  if (keepScroll) {
    const maxTop = Math.max(0, container.scrollHeight - container.clientHeight);
    container.scrollTop = Math.min(prevScrollTop, maxTop);
  } else {
    container.scrollTop = 0;
  }
  container.style.scrollBehavior = '';
  updateSky();
  if (pendingNavScroll !== null) {
    const target = pendingNavScroll;
    pendingNavScroll = null;
    window.requestAnimationFrame(() => {
      const el = target && document.querySelector(target);
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }
}

/* ---------- 启动 ---------- */

async function init() {
  initBgLayer();
  initTheme();
  initNavMenus();
  store = await loadAllData();

  const container = document.getElementById('scroll-container');
  container.addEventListener('scroll', () => {
    if (!document.body.classList.contains('is-subpage')) return;
    document.body.classList.toggle('header-solid', container.scrollTop > 10);
  }, { passive: true });

  window.addEventListener('hashchange', render);
  window.addEventListener('pageshow', refreshToday);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refreshToday();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && todayCalOpen) closeTodayCalendar();
  });
  render();
}

init();
