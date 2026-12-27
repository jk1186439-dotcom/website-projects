import { uid } from './logic.js'
// 内置地点：坐标为公开地理位置的近似值，开放时间/时长为规划参考（核实日期 2026-12-27），出发前请以官方公告为准
export const PLACES = [
  { name: '西湖·断桥', type: '景点', lat: 30.2587, lng: 120.1486, open: '全天', duration: 90, cost: 0, tags: ['自然', '拍照', '经典'], desc: '湖滨步行看日落，免费开放区域' },
  { name: '灵隐寺', type: '景点', lat: 30.2408, lng: 120.1024, open: '约07:00-18:00', duration: 150, cost: 75, tags: ['文化', '经典', '祈福'], desc: '需提前实名预约，以官方小程序为准' },
  { name: '飞来峰', type: '景点', lat: 30.2389, lng: 120.1006, open: '约07:00-18:00', duration: 90, cost: 45, tags: ['自然', '文化'], desc: '石刻造像，与灵隐相邻' },
  { name: '杭州植物园', type: '景点', lat: 30.2553, lng: 120.1186, open: '约07:00-17:30', duration: 120, cost: 10, tags: ['自然', '拍照', '安静'], desc: '玉泉鱼跃、韩美林大佛头' },
  { name: '西溪国家湿地公园', type: '景点', lat: 30.2706, lng: 120.0644, open: '约08:30-17:30', duration: 240, cost: 80, tags: ['自然', '安静', '拍照'], desc: '摇橹船与芦苇荡，预留半天' },
  { name: '雷峰塔', type: '景点', lat: 30.2311, lng: 120.1487, open: '约08:00-20:00', duration: 90, cost: 40, tags: ['经典', '拍照', '文化'], desc: '登塔看西湖全景' },
  { name: '三潭印月（游船）', type: '景点', lat: 30.2385, lng: 120.1432, open: '约08:00-17:00', duration: 120, cost: 55, tags: ['经典', '自然'], desc: '船票价格为演示参考，以码头为准' },
  { name: '法喜寺', type: '景点', lat: 30.2267, lng: 120.0992, open: '约06:30-18:00', duration: 90, cost: 10, tags: ['祈福', '拍照', '安静'], desc: '网红机位，预约方式出发前核实' },
  { name: '河坊街', type: '景点', lat: 30.2436, lng: 120.1698, open: '全天', duration: 120, cost: 0, tags: ['美食', '购物', '夜生活'], desc: '小吃与伴手礼' },
  { name: '小河直街', type: '景点', lat: 30.3165, lng: 120.1403, open: '全天', duration: 120, cost: 0, tags: ['拍照', '安静', '美食'], desc: '运河边老街，适合傍晚' },
  { name: '苏堤', type: '景点', lat: 30.2425, lng: 120.1389, open: '全天', duration: 120, cost: 0, tags: ['自然', '经典', '骑行'], desc: '南北纵贯西湖，步行或骑行' },
  { name: '浙江省博物馆（孤山馆）', type: '景点', lat: 30.2538, lng: 120.1399, open: '约09:00-17:00 周一闭馆', duration: 120, cost: 0, tags: ['文化', '雨天', '安静'], desc: '雨天备用，预约以官方为准' },
]
export const PREFS = ['自然', '文化', '美食', '拍照', '经典', '安静', '祈福', '购物', '夜生活', '骑行', '雨天']
export const CENTER = { lat: 30.2587, lng: 120.1486 } // 湖滨一带近似坐标

const it = (type, name, time, duration, cost, note = '', reminder = '', planB = '') =>
  ({ id: uid(), type, name, time, duration, cost, note, reminder, planB })

export function examplePlan() {
  return {
    id: uid(), title: '杭州四天三晚 · 双人示例', from: '出发城市（示例）', dest: '杭州',
    start: '2026-12-31', end: '2027-01-03', people: 2, hotel: '湖滨 / 龙翔桥一带（示例）',
    budget: 2800, transport: '高铁+地铁', prefs: ['自然', '经典', '美食', '拍照'],
    members: ['我', '同行者'],
    demo: '示例计划：价格与时间为演示数据（整理于 2026-12-27），门票/船票/开放时间出发前请核实；灵隐寺需提前实名预约。',
    days: [
      { date: '2026-12-31', items: [
        it('交通', '抵达杭州 · 地铁到湖滨', '15:00', 60, 20, '演示费用', '', '打车直达酒店'),
        it('酒店', '入住酒店放行李', '16:30', 40, 0),
        it('景点', '西湖·断桥看日落', '17:20', 70, 0, '免费', '', '湖滨银泰逛吃'),
        it('餐厅', '湖滨晚餐', '19:00', 90, 220, '演示费用'),
      ]},
      { date: '2027-01-01', items: [
        it('景点', '三潭印月（游船）', '09:00', 120, 110, '双人船票演示价', '早点到码头', '浙江省博物馆'),
        it('景点', '雷峰塔', '13:30', 90, 80, '双人门票演示价'),
        it('景点', '苏堤散步', '15:30', 100, 0),
        it('景点', '河坊街夜逛', '19:00', 120, 150, '小吃演示费用'),
      ]},
      { date: '2027-01-02', items: [
        it('景点', '灵隐寺', '08:00', 150, 150, '双人演示价', '提前实名预约上午场', '改约其他时段'),
        it('景点', '飞来峰', '10:45', 75, 90, '双人演示价'),
        it('景点', '杭州植物园', '13:30', 110, 20, '双人门票演示价'),
        it('景点', '法喜寺', '16:00', 80, 20, '预约方式出发前核实'),
        it('景点', '小河直街', '19:00', 110, 120, '晚餐小吃演示费用'),
      ]},
      { date: '2027-01-03', items: [
        it('景点', '西溪国家湿地公园', '09:00', 200, 160, '双人门票演示价', '退房后寄存行李', '睡懒觉+买伴手礼'),
        it('交通', '返程', '15:00', 120, 0, '车票另计入预算'),
      ]},
    ],
    expenses: [
      { id: uid(), cat: '住宿', name: '酒店3晚（演示）', amount: 1050, payer: '我', split: ['我', '同行者'] },
      { id: uid(), cat: '交通', name: '市内交通（演示）', amount: 160, payer: '同行者', split: ['我', '同行者'] },
      { id: uid(), cat: '餐饮', name: '餐饮预留（演示）', amount: 700, payer: '我', split: ['我', '同行者'] },
    ],
    packing: ['身份证', '手机充电器', '充电宝', '舒适步行鞋', '保暖外套', '雨伞', '常用药', '相机/自拍杆']
      .map(name => ({ id: uid(), name, done: false })),
  }
}
export function blankPlan() {
  const today = new Date(); const p = n => String(n).padStart(2, '0')
  const s = `${today.getFullYear()}-${p(today.getMonth() + 1)}-${p(today.getDate())}`
  return { id: uid(), title: '新旅行计划', from: '', dest: '', start: s, end: s, people: 2, hotel: '', budget: 2000,
    transport: '高铁', prefs: ['自然', '美食'], members: ['我', '同行者'], demo: '',
    days: [{ date: s, items: [] }], expenses: [], packing: [] }
}
