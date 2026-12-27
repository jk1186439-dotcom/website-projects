// 灵感引擎核心逻辑：模板、文案组合、分镜计时、导出、IndexedDB
export interface Shot {
  id: string;
  duration: number; // 秒
  scene: string;
  action: string;
  camera: string;
  subtitle: string;
  sound: string;
  material: string;
}
export interface ScriptParts {
  title: string;
  hook: string;
  body: string;
  ending: string;
  tags: string;
  cover: string;
}
export interface Project {
  id: string;
  name: string;
  platform: string;
  category: string;
  field: string;
  audience: string;
  duration: number;
  emotion: string;
  purpose: string;
  topic: string;
  script: ScriptParts;
  shots: Shot[];
  favorite: boolean;
  updatedAt: number;
}
export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36);
export const PLATFORMS = ['抖音', '小红书', '快手', 'B站'];
export const CATEGORIES = ['校园生活', '情侣', '旅行', '情感', '科技', 'AI工具', '风景治愈', '美食日常'];

export interface TopicTemplate { category: string; title: string; angle: string; hook: string }
const T = (category: string, title: string, angle: string, hook: string): TopicTemplate => ({ category, title, angle, hook });
export const TOPIC_TEMPLATES: TopicTemplate[] = [
  // 校园生活 8
  T('校园生活', '早八人的一天被我拍成电影', '把普通上课日剪出仪式感', '谁说早八没有高光时刻？'),
  T('校园生活', '图书馆靠窗座位争夺战', '用夸张叙事讲抢座日常', '早上六点，战争已经开始了'),
  T('校园生活', '食堂阿姨多给一勺的秘密', '观察式记录食堂人情味', '这一勺，藏着三年的默契'),
  T('校园生活', '宿舍夜聊聊到天亮', '真实对话切片加金句字幕', '有些话只能在熄灯后说'),
  T('校园生活', '期末周自救指南', '时间管理实操清单', '还剩七天，真的来得及'),
  T('校园生活', '操场夜跑遇见晚霞', '运动加风景的治愈组合', '跑到第三圈，天空变色了'),
  T('校园生活', '毕业前打卡校园十个角落', '清单式告别打卡', '最后一个角落，我哭了'),
  T('校园生活', '社团招新现场大赏', '快剪展示各社团绝活', '这届社团，卷出新高度'),
  // 情侣 8
  T('情侣', '异地恋的晚安仪式', '屏幕两端同步小动作', '距离一千公里，晚安零距离'),
  T('情侣', '他偷偷记住了我的喜好', '细节观察清单', '爱都藏在不起眼的地方'),
  T('情侣', '情侣吵架后如何和好', '复盘式沟通示范', '先别讲道理，先抱一下'),
  T('情侣', '一百块约会挑战', '预算内玩出花样', '一百块，能有多浪漫？'),
  T('情侣', '交换手机一天', '信任测试加反转', '打开相册的那一刻我愣住了'),
  T('情侣', '纪念日手作礼物', '低成本高心意教程', '花了三小时，只为这一秒'),
  T('情侣', '一起做饭翻车现场', '喜剧向共同下厨', '盐和糖，终究是分不清'),
  T('情侣', '给十年后的我们写信', '时光胶囊仪式', '十年后拆开，会是什么表情'),
  // 旅行 8
  T('旅行', '人均五百玩转一座城', '穷游路线实测', '五百块，玩到不想回家'),
  T('旅行', '凌晨四点的海边日出', '等待与惊喜的叙事', '闹钟响的时候我后悔了'),
  T('旅行', '小众古镇避开人潮', '反向旅游攻略', '没人排队的古镇长这样'),
  T('旅行', '火车硬座二十四小时', '慢旅行观察记录', '车窗外，是流动的中国'),
  T('旅行', '本地人带我吃遍老街', '跟随向导探店', '这家店连招牌都没有'),
  T('旅行', '一个人旅行的安全感', '独行经验分享', '一个人，也能玩得很尽兴'),
  T('旅行', '山顶露营看银河', '户外装备与星空', '抬头那一刻，值了'),
  T('旅行', '城市夜景最佳机位', '机位清单加参数', '这三个机位，拍爆内存'),
  // 情感 8
  T('情感', '成年人的崩溃只在一瞬间', '共鸣向情绪切片', '那天我蹲在路边哭了很久'),
  T('情感', '和父母和解的那顿饭', '家庭关系修复记录', '一句对不起，等了十年'),
  T('情感', '朋友渐行渐远怎么办', '关系维护思考', '不是绝交，是慢慢没了消息'),
  T('情感', '学会独处的第一百天', '自我成长日记', '孤独和自由，原来是一回事'),
  T('情感', '被陌生人温暖的瞬间', '善意收集计划', '他递伞的时候，我没忍住'),
  T('情感', '放下前任的五个信号', '疗愈向清单', '第三个信号出现时，你就自由了'),
  T('情感', '给焦虑的你一封信', '朗读式安慰文案', '你已经做得很好了'),
  T('情感', '小时候的快乐有多简单', '怀旧对比叙事', '五毛钱的快乐，再也买不到了'),
  // 科技 8
  T('科技', '手机隐藏功能大揭秘', '实用技巧合集', '用了三年才知道这个功能'),
  T('科技', '桌面改造前后对比', '效率桌面搭建', '改造完，工作效率翻倍'),
  T('科技', '百元数码好物测评', '性价比横评', '一百块，买到惊喜'),
  T('科技', '旧手机变身监控摄像头', '废物利用教程', '抽屉里的旧手机有救了'),
  T('科技', '打字速度翻倍训练法', '方法论加实测', '七天，从二指禅到盲打'),
  T('科技', '数据备份避坑指南', '血泪教训分享', '照片丢了才懂备份多重要'),
  T('科技', '智能家居入门清单', '新手避坑选购', '先别买全套，这三件够了'),
  T('科技', '耳机音质盲测挑战', '趣味对比实验', '千元和百元，你能听出来吗'),
  // AI工具 8
  T('AI工具', 'AI帮我做一周计划', '效率工具实测', '十分钟排好一周，亲测有效'),
  T('AI工具', '用AI把照片变动漫', '效果展示加教程', '这张照片，动起来了'),
  T('AI工具', 'AI写周报不翻车技巧', '提示词实操', '这样写，老板看不出来'),
  T('AI工具', '免费AI工具红黑榜', '横向测评清单', '红榜第三个，藏得太深'),
  T('AI工具', 'AI配音以假乱真吗', '盲听挑战', '猜猜哪句是真人说的'),
  T('AI工具', '学生党AI学习法', '学习场景应用', '期末复习，效率拉满'),
  T('AI工具', 'AI生成头像哪家强', '多工具同图对比', '同一张脸，四种风格'),
  T('AI工具', 'AI剪辑自动出片实测', '全流程记录', '素材丢进去，成片出来了'),
  // 风景治愈 8
  T('风景治愈', '云海翻涌的清晨', '延时摄影加白噪音', '山顶的风，把烦恼吹散了'),
  T('风景治愈', '雨后竹林漫步', '沉浸式环境音', '听，这是雨后的声音'),
  T('风景治愈', '湖边落日慢镜头', '治愈系空镜合集', '太阳落下去，心静下来'),
  T('风景治愈', '雪落古城的夜晚', '氛围感街景', '雪一下，城市就安静了'),
  T('风景治愈', '麦田里的风', '田园治愈画面', '风吹麦浪，是夏天的形状'),
  T('风景治愈', '溪流与石头的对话', '自然白噪音', '什么都不想，听一分钟'),
  T('风景治愈', '城市上空的晚霞收藏', '晚霞打卡合集', '今天的天空，值得收藏'),
  T('风景治愈', '雾气缭绕的山间小路', '徒步氛围记录', '走进雾里，像走进梦里'),
  // 美食日常 8
  T('美食日常', '宿舍小锅美食图鉴', '低成本宿舍料理', '一口小锅，吃遍天下'),
  T('美食日常', '复刻夜市爆款小吃', '家庭版教程', '在家做，味道一模一样'),
  T('美食日常', '十元吃饱挑战', '预算美食探索', '十块钱，吃到扶墙'),
  T('美食日常', '奶奶的拿手菜', '家常味记录', '这道菜，外面买不到'),
  T('美食日常', '早餐一周不重样', '快手早餐合集', '五分钟，开启元气一天'),
  T('美食日常', '探店避雷实录', '真实测评记录', '这家店，慎入'),
  T('美食日常', '自制饮品清凉一夏', '夏日饮品教程', '比奶茶店还好喝'),
  T('美食日常', '深夜食堂的烟火气', '夜市氛围记录', '凌晨一点，故事开始了'),
];

export interface PromptStyle { name: string; cn: string; en: string }
export const PROMPT_STYLES: PromptStyle[] = [
  { name: '电影质感', cn: '电影级构图，浅景深，胶片颗粒，戏剧性光影，宽银幕氛围', en: 'cinematic composition, shallow depth of field, film grain, dramatic lighting, anamorphic look' },
  { name: '写实摄影', cn: '超写实摄影，自然光，皮肤纹理清晰，85mm镜头，真实色彩', en: 'photorealistic photography, natural light, detailed skin texture, 85mm lens, true colors' },
  { name: '3A游戏CG', cn: '3A游戏CG渲染，体积光，精细材质，史诗场景，虚幻引擎质感', en: 'AAA game CG render, volumetric lighting, detailed materials, epic scene, Unreal Engine quality' },
  { name: '梦幻蓝色海洋', cn: '梦幻蓝色海洋，丁达尔光束，漂浮气泡，柔和蓝紫渐变，空灵氛围', en: 'dreamy blue ocean, god rays, floating bubbles, soft blue-violet gradient, ethereal mood' },
  { name: '治愈风景', cn: '治愈系风景，奶油色天空，柔和晨光，青草与微风，清新通透', en: 'healing landscape, cream-colored sky, soft morning light, green grass and breeze, fresh and clear' },
  { name: '复古胶片', cn: '复古胶片摄影，暖黄色调，轻微漏光，颗粒感，怀旧氛围', en: 'vintage film photography, warm yellow tones, slight light leaks, grain, nostalgic mood' },
  { name: '国风水墨', cn: '国风水墨意境，留白构图，远山云雾，淡彩点缀，东方美学', en: 'Chinese ink painting style, negative space, misty mountains, light color accents, oriental aesthetics' },
  { name: '赛博朋克', cn: '赛博朋克夜景，霓虹灯光，雨夜街道，未来都市，蓝粉对比色', en: 'cyberpunk night scene, neon lights, rainy streets, futuristic city, blue-pink contrast' },
];
export const RATIOS = ['9:16', '16:9', '4:3', '1:1'] as const;

export function buildPrompt(subject: string, style: PromptStyle, ratio: string): { cn: string; en: string } {
  const s = subject.trim() || '一位年轻创作者在窗边整理拍摄设备';
  return {
    cn: `${s}，${style.cn}，画面比例 ${ratio}，高清细节，主体突出，背景干净`,
    en: `${s}, ${style.en}, aspect ratio ${ratio}, high detail, clear subject, clean background --ar ${ratio}`,
  };
}

// 本地模板文案组合（明确标注：模板生成，非 AI 模型）
export function generateScript(p: Pick<Project, 'category' | 'field' | 'audience' | 'duration' | 'emotion' | 'purpose' | 'topic' | 'platform'>): ScriptParts {
  const topic = p.topic.trim() || '我的创作主题';
  const field = p.field.trim() || p.category;
  const audience = p.audience.trim() || '同频的朋友';
  const emotion = p.emotion.trim() || '真实治愈';
  const purpose = p.purpose.trim() || '分享经验';
  return {
    title: `${topic}｜${p.duration}秒看完，${audience}必看`,
    hook: `先别划走！关于${field}，这件事我只说一次——${topic}。`,
    body: [
      `【开场】用一个真实场景切入：${topic}，先把${emotion}的氛围拉满。`,
      `【展开】第一点，讲清背景和痛点，让${audience}产生共鸣。`,
      `【干货】第二点，给出可照做的方法或清单，每步配画面演示。`,
      `【转折】第三点，分享一个意想不到的结果或反转。`,
      `【收束】回到主题，点明这次${purpose}的核心收获。`,
    ].join('\n'),
    ending: `你怎么看？评论区告诉我你的经历，点赞收藏，下期继续聊${field}。`,
    tags: `#${p.category} #${field} #${p.platform}创作 #短视频 #${emotion}`,
    cover: topic.slice(0, 12),
  };
}

export function splitScriptToShots(script: ScriptParts, totalDuration: number): Shot[] {
  const lines = [script.hook, ...script.body.split('\n').filter(Boolean), script.ending]
    .map((s) => s.replace(/^【[^】]+】/, '').trim()).filter(Boolean);
  const each = Math.max(1, Math.round((totalDuration / Math.max(1, lines.length)) * 10) / 10);
  return lines.map((line, i) => ({
    id: uid(),
    duration: each,
    scene: i === 0 ? '开场特写，主体入画' : `场景 ${i + 1}，配合文案画面`,
    action: i === 0 ? '直视镜头，抛出钩子' : '自然演示/走动展示',
    camera: ['固定机位', '缓慢推近', '跟随移动', '俯拍全景', '手持晃动感'][i % 5],
    subtitle: line,
    sound: i === 0 ? '环境音 + 轻音乐起' : '背景音乐延续',
    material: '自拍素材 / 库存空镜（需确认授权）',
  }));
}

export interface TimedShot extends Shot { index: number; start: number; end: number }
export function timeShots(shots: Shot[]): TimedShot[] {
  let t = 0;
  return shots.map((s, i) => {
    const start = Math.round(t * 100) / 100;
    t += Math.max(0, s.duration);
    return { ...s, index: i + 1, start, end: Math.round(t * 100) / 100 };
  });
}
export const totalDuration = (shots: Shot[]) => Math.round(shots.reduce((a, s) => a + Math.max(0, s.duration), 0) * 100) / 100;

export function fmtClock(sec: number): string {
  const m = Math.floor(sec / 60); const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
export function fmtSrt(sec: number): string {
  const h = Math.floor(sec / 3600); const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60); const ms = Math.round((sec - Math.floor(sec)) * 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms).padStart(3, '0')}`;
}

export function exportTXT(p: Project): string {
  return [`《${p.name}》`, `平台：${p.platform}｜分类：${p.category}｜目标时长：${p.duration}秒`, '',
    `【标题】${p.script.title}`, `【开头钩子】${p.script.hook}`, '【正文结构】', p.script.body,
    `【结尾互动】${p.script.ending}`, `【话题标签】${p.script.tags}`, `【封面文字】${p.script.cover}`,
    '', '注：文案由本地模板规则组合生成，可自由编辑。'].join('\n');
}
const csvCell = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
export function exportCSV(p: Project): string {
  const head = ['镜头编号', '开始时间', '结束时间', '时长(秒)', '画面描述', '人物动作', '运镜方式', '字幕', '环境音', '素材备注'];
  const rows = timeShots(p.shots).map((s) => [s.index, fmtClock(s.start), fmtClock(s.end), s.duration, s.scene, s.action, s.camera, s.subtitle, s.sound, s.material].map(csvCell).join(','));
  return '﻿' + [head.map(csvCell).join(','), ...rows].join('\n');
}
export function exportSRT(p: Project): string {
  return timeShots(p.shots).map((s) => `${s.index}\n${fmtSrt(s.start)} --> ${fmtSrt(s.end)}\n${s.subtitle}\n`).join('\n');
}
export function exportJSON(p: Project): string {
  return JSON.stringify({ ...p, timedShots: timeShots(p.shots) }, null, 2);
}

export function newProject(): Project {
  return {
    id: uid(), name: '未命名项目', platform: '抖音', category: '校园生活', field: '', audience: '',
    duration: 60, emotion: '真实治愈', purpose: '分享经验', topic: '',
    script: { title: '', hook: '', body: '', ending: '', tags: '', cover: '' },
    shots: [], favorite: false, updatedAt: Date.now(),
  };
}

export function exampleProject(): Project {
  const scenes: Array<[string, string, string, string]> = [
    ['清晨宿舍，闹钟响起', '伸懒腰坐起', '固定机位', '早八人的一天，从闹钟开始'],
    ['洗漱台前快速整理', '刷牙洗脸加速镜头', '手持跟拍', '五分钟，收拾好自己'],
    ['食堂窗口打饭', '接过热腾腾的早餐', '俯拍全景', '食堂阿姨多给了一勺'],
    ['林荫道骑行', '骑车穿过晨光', '跟随移动', '风里有青草的味道'],
    ['教室靠窗座位', '放下书包打开笔记本', '缓慢推近', '靠窗的位置，刚刚好'],
    ['课堂认真听讲', '记笔记特写', '特写镜头', '把重点都记下来'],
    ['课间走廊聊天', '和朋友说笑', '手持晃动感', '课间十分钟最快乐'],
    ['图书馆书架间', '抽出一本书翻看', '横移镜头', '下午泡在图书馆'],
    ['操场夜跑', '迎着晚霞奔跑', '低角度跟拍', '跑到第三圈，天空变色了'],
    ['晚霞全景空镜', '停下脚步望向天空', '固定机位', '这一刻，值得收藏'],
    ['宿舍夜聊', '围坐分享零食', '环绕镜头', '有些话只能熄灯后说'],
    ['台灯下写日记', '合上日记微笑', '缓慢拉远', '普通的一天，也闪闪发光'],
  ];
  const p = newProject();
  p.name = '示例：早八人的一天（60秒）';
  p.topic = '早八人的一天被我拍成电影';
  p.field = '校园日常'; p.audience = '大学生'; p.duration = 60;
  p.script = generateScript(p);
  p.shots = scenes.map(([scene, action, camera, subtitle]) => ({
    id: uid(), duration: 5, scene, action, camera, subtitle,
    sound: '环境音 + 轻音乐', material: '自拍素材',
  }));
  return p;
}

// IndexedDB 保存
const DB_NAME = 'creator-studio'; const STORE = 'projects';
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => { req.result.createObjectStore(STORE, { keyPath: 'id' }); };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
export async function idbAll(): Promise<Project[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const req = db.transaction(STORE).objectStore(STORE).getAll();
    req.onsuccess = () => resolve((req.result as Project[]).sort((a, b) => b.updatedAt - a.updatedAt));
    req.onerror = () => reject(req.error);
  });
}
export async function idbPut(p: Project): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).put(p);
    tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error);
  });
}
export async function idbDelete(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, 'readwrite');
    tx.objectStore(STORE).delete(id);
    tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error);
  });
}
