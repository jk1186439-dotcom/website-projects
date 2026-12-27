export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4)
export const CATS = ['住宿', '餐饮', '交通', '门票', '购物', '其他']
export const TYPES = ['景点', '餐厅', '酒店', '交通', '其他']

export function parseDate(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d) }
export function fmtDate(d) { const p = n => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}` }
export function dateRange(start, end) {
  if (!start || !end) return []
  const a = parseDate(start), b = parseDate(end)
  if (b < a) return []
  const out = []
  for (let d = new Date(a); d <= b; d.setDate(d.getDate() + 1)) out.push(fmtDate(d))
  return out
}
export function nights(start, end) { return Math.max(0, dateRange(start, end).length - 1) }
export const WEEK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
export function weekOf(s) { return WEEK[parseDate(s).getDay()] }

export function toMin(t) { if (!t) return null; const [h, m] = t.split(':').map(Number); return h * 60 + (m || 0) }
export function endMin(item) { const s = toMin(item.time); return s == null ? null : s + (Number(item.duration) || 0) }
export function conflicts(items) {
  const timed = items.filter(i => toMin(i.time) != null).map(i => ({ ...i, s: toMin(i.time), e: endMin(i) })).sort((a, b) => a.s - b.s)
  const out = []
  for (let i = 0; i < timed.length; i++) for (let j = i + 1; j < timed.length; j++) {
    if (timed[j].s < timed[i].e && timed[i].s < timed[j].e) out.push([timed[i], timed[j]])
  }
  return out
}

export function budgetStats(plan) {
  const byCat = Object.fromEntries(CATS.map(c => [c, 0]))
  let spent = 0
  for (const e of plan.expenses || []) { const a = Number(e.amount) || 0; spent += a; if (byCat[e.cat] != null) byCat[e.cat] += a; else byCat['其他'] += a }
  const planned = (plan.days || []).reduce((s, d) => s + d.items.reduce((x, i) => x + (Number(i.cost) || 0), 0), 0)
  const budget = Number(plan.budget) || 0
  return { byCat, spent, planned, budget, balance: budget - spent, perPerson: plan.people ? spent / plan.people : 0, over: spent > budget, plannedOver: planned > budget }
}

export function settleAA(expenses, members) {
  const bal = Object.fromEntries(members.map(m => [m, 0]))
  for (const e of expenses || []) {
    const amt = Number(e.amount) || 0
    const split = (e.split && e.split.length ? e.split : members).filter(m => bal[m] != null)
    if (!split.length || bal[e.payer] == null) continue
    bal[e.payer] += amt
    split.forEach(m => bal[m] -= amt / split.length)
  }
  const debtors = Object.entries(bal).filter(([, v]) => v < -0.005).map(([n, v]) => ({ n, v: -v })).sort((a, b) => b.v - a.v)
  const creditors = Object.entries(bal).filter(([, v]) => v > 0.005).map(([n, v]) => ({ n, v })).sort((a, b) => b.v - a.v)
  const transfers = []
  let i = 0, j = 0
  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].v, creditors[j].v)
    if (pay > 0.005) transfers.push({ from: debtors[i].n, to: creditors[j].n, amount: Math.round(pay * 100) / 100 })
    debtors[i].v -= pay; creditors[j].v -= pay
    if (debtors[i].v < 0.005) i++
    if (creditors[j].v < 0.005) j++
  }
  return { balances: bal, transfers }
}

export function haversineKm(a, b) {
  if (!a || !b) return null
  const R = 6371, rad = x => x * Math.PI / 180
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2
  return Math.round(2 * R * Math.asin(Math.sqrt(h)) * 10) / 10
}

export function recommend(places, prefs, center) {
  return places.map(p => {
    const match = (p.tags || []).filter(t => prefs.includes(t)).length
    const dist = haversineKm(center, p)
    return { ...p, match, dist, score: match * 10 - (dist || 0) }
  }).sort((a, b) => b.score - a.score)
}

export function syncDays(plan) {
  const dates = dateRange(plan.start, plan.end)
  const old = Object.fromEntries((plan.days || []).map(d => [d.date, d]))
  return dates.map(date => old[date] || { date, items: [] })
}
