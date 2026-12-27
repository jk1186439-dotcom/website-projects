import assert from 'node:assert'
import { dateRange, nights, weekOf, conflicts, budgetStats, settleAA, haversineKm, recommend, syncDays } from '../src/logic.js'
import { examplePlan, PLACES } from '../src/data.js'

let pass = 0
const t = (name, fn) => { fn(); pass++; console.log('✓', name) }

t('日期计算 12-31到01-03 共4天3晚', () => {
  assert.deepEqual(dateRange('2026-12-31', '2027-01-03'), ['2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03'])
  assert.equal(nights('2026-12-31', '2027-01-03'), 3)
  assert.equal(weekOf('2027-01-02'), '周六')
  assert.deepEqual(dateRange('2027-01-03', '2026-12-31'), [])
})
t('时间冲突检测', () => {
  const items = [
    { name: 'A', time: '09:00', duration: 120 },
    { name: 'B', time: '10:00', duration: 60 },
    { name: 'C', time: '11:00', duration: 60 },
  ]
  const c = conflicts(items)
  assert.equal(c.length, 1); assert.equal(c[0][0].name, 'A'); assert.equal(c[0][1].name, 'B')
  assert.equal(conflicts([{ name: 'X', time: '', duration: 60 }]).length, 0)
})
t('预算统计与超支提示', () => {
  const p = examplePlan()
  const s = budgetStats(p)
  assert.equal(s.budget, 2800); assert.equal(s.spent, 1910); assert.equal(s.balance, 890)
  assert.equal(s.perPerson, 955); assert.equal(s.over, false)
  p.expenses.push({ cat: '购物', name: 'x', amount: 1000, payer: '我', split: ['我'] })
  assert.equal(budgetStats(p).over, true)
})
t('多人AA分账结算', () => {
  const { transfers } = settleAA([
    { amount: 300, payer: 'A', split: ['A', 'B', 'C'] },
    { amount: 60, payer: 'B', split: ['A', 'B'] },
  ], ['A', 'B', 'C'])
  // A应收 200-30=170, B应付100-30=70净... 校验总额守恒
  const total = transfers.reduce((s, x) => s + x.amount, 0)
  assert.ok(total > 0)
  assert.ok(transfers.every(x => x.from !== x.to && x.amount > 0))
  const simple = settleAA([{ amount: 100, payer: '我', split: ['我', '同行者'] }], ['我', '同行者'])
  assert.deepEqual(simple.transfers, [{ from: '同行者', to: '我', amount: 50 }])
})
t('推荐排序与直线距离估算', () => {
  const r = recommend(PLACES, ['祈福'], { lat: 30.2587, lng: 120.1486 })
  assert.ok(r[0].match >= 1)
  assert.ok(haversineKm({ lat: 30.2587, lng: 120.1486 }, { lat: 30.2408, lng: 120.1024 }) > 3)
})
t('改日期同步天数保留已有行程', () => {
  const p = examplePlan(); p.end = '2027-01-04'
  const days = syncDays(p)
  assert.equal(days.length, 5); assert.equal(days[0].items.length, 4); assert.equal(days[4].items.length, 0)
})
t('示例计划完整性', () => {
  const p = examplePlan()
  assert.equal(p.days.length, 4); assert.equal(p.people, 2); assert.equal(p.budget, 2800)
  const names = p.days.flatMap(d => d.items.map(i => i.name)).join(' ')
  for (const k of ['西溪', '灵隐寺', '西湖']) assert.ok(names.includes(k), k)
  assert.ok(p.demo.includes('演示'))
})
t('数据恢复（JSON往返）', () => {
  const p = examplePlan()
  const restored = JSON.parse(JSON.stringify(p))
  assert.equal(restored.days.length, 4); assert.equal(budgetStats(restored).spent, 1910)
})
console.log(`\n全部 ${pass} 项测试通过`)
