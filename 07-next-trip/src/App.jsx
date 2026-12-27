import { useEffect, useMemo, useRef, useState } from 'react'
import { CATS, TYPES, uid, weekOf, conflicts, budgetStats, settleAA, recommend, syncDays, nights } from './logic.js'
import { PLACES, PREFS, CENTER, examplePlan, blankPlan } from './data.js'

const KEY = 'next-trip-v1'
const money = n => '¥' + (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('zh-CN')
const mapUrl = (name, dest) => 'https://uri.amap.com/search?keyword=' + encodeURIComponent(`${dest || ''} ${name}`)

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) { const d = JSON.parse(raw); if (d.plans?.length) return d }
  } catch {}
  const ex = examplePlan()
  return { plans: [ex], activeId: ex.id }
}

export default function App() {
  const init = useMemo(load, [])
  const [plans, setPlans] = useState(init.plans)
  const [activeId, setActiveId] = useState(init.activeId)
  const [tab, setTab] = useState('行程')
  const [rain, setRain] = useState(false)
  const [msg, setMsg] = useState('')
  const plan = plans.find(p => p.id === activeId) || plans[0]

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify({ plans, activeId })) }, [plans, activeId])
  const update = fn => setPlans(ps => ps.map(p => p.id === plan.id ? fn(structuredClone(p)) : p))
  const stats = budgetStats(plan)
  const settle = settleAA(plan.expenses, plan.members)
  const recs = useMemo(() => recommend(PLACES, plan.prefs, CENTER), [plan.prefs])

  const setField = (k, v) => update(p => {
    p[k] = v
    if (k === 'start' || k === 'end') p.days = syncDays(p)
    if (k === 'people') {
      const n = Math.max(1, Number(v) || 1); p.people = n
      while (p.members.length < n) p.members.push('成员' + (p.members.length + 1))
      p.members = p.members.slice(0, n)
    }
    return p
  })

  // ---- item form ----
  const [form, setForm] = useState({ day: 0, type: '景点', name: '', time: '09:00', duration: 90, cost: 0, note: '', reminder: '', planB: '' })
  const addItem = (preset) => {
    const f = preset || form
    if (!f.name.trim()) return setMsg('先填名称')
    update(p => { p.days[f.day ?? 0].items.push({ id: uid(), type: f.type, name: f.name, time: f.time, duration: Number(f.duration) || 0, cost: Number(f.cost) || 0, note: f.note || '', reminder: f.reminder || '', planB: f.planB || '' }); return p })
    setMsg(`已加入「${f.name}」`)
  }
  const moveItem = (di, ii, dir) => update(p => {
    const a = p.days[di].items, j = ii + dir
    if (j < 0 || j >= a.length) return p
    ;[a[ii], a[j]] = [a[j], a[ii]]; return p
  })
  const dragRef = useRef(null)
  const onDrop = (di, ii) => {
    const from = dragRef.current; if (!from || from.di !== di) return
    update(p => { const a = p.days[di].items; const [x] = a.splice(from.ii, 1); a.splice(ii, 0, x); return p })
  }
  const copyDay = di => update(p => {
    if (di + 1 >= p.days.length) return p
    p.days[di + 1].items = p.days[di].items.map(i => ({ ...i, id: uid() })); return p
  })

  // ---- expense form ----
  const [exp, setExp] = useState({ cat: '餐饮', name: '', amount: '', payer: plan.members[0], split: [...plan.members] })
  const addExp = () => {
    if (!exp.name.trim() || !(Number(exp.amount) > 0)) return setMsg('填消费名称和金额')
    update(p => { p.expenses.push({ id: uid(), cat: exp.cat, name: exp.name, amount: Number(exp.amount), payer: exp.payer, split: exp.split.length ? exp.split : [...p.members] }); return p })
    setExp({ ...exp, name: '', amount: '' }); setMsg('已记账')
  }

  const [packName, setPackName] = useState('')
  const shareImage = () => {
    const c = document.createElement('canvas'); c.width = 900; c.height = 1400
    const x = c.getContext('2d')
    const g = x.createLinearGradient(0, 0, 0, 1400); g.addColorStop(0, '#7ec8e3'); g.addColorStop(.45, '#dff3e4'); g.addColorStop(1, '#fff8ec')
    x.fillStyle = g; x.fillRect(0, 0, 900, 1400)
    x.fillStyle = '#14532d'; x.font = 'bold 56px sans-serif'; x.fillText('下一站 · ' + plan.dest, 60, 110)
    x.font = '30px sans-serif'; x.fillStyle = '#33523f'
    x.fillText(`${plan.start} → ${plan.end} · ${plan.people}人 · 预算 ${money(plan.budget)}`, 60, 165)
    let y = 240
    plan.days.forEach((d, i) => {
      x.fillStyle = '#0e7490'; x.font = 'bold 34px sans-serif'; x.fillText(`Day ${i + 1} ${d.date} ${weekOf(d.date)}`, 60, y); y += 46
      x.fillStyle = '#1f2937'; x.font = '28px sans-serif'
      d.items.slice(0, 6).forEach(it => { x.fillText(`${it.time || '--:--'}  ${it.name}`, 80, y); y += 40 })
      y += 22
    })
    x.font = '24px sans-serif'; x.fillStyle = '#6b7280'; x.fillText('价格时间为演示/参考，出发前核实', 60, 1340)
    const a = document.createElement('a'); a.download = '下一站-' + plan.dest + '.png'; a.href = c.toDataURL('image/png'); a.click()
    setMsg('分享长图已生成下载')
  }
  const exportJSON = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(plan, null, 2)], { type: 'application/json' }))
    a.download = plan.title + '.json'; a.click()
  }
  const importJSON = e => {
    const f = e.target.files[0]; if (!f) return
    f.text().then(t => { const p = JSON.parse(t); p.id = uid(); setPlans(ps => [...ps, p]); setActiveId(p.id); setMsg('计划已导入') }).catch(() => setMsg('导入失败：文件不对'))
  }

  return (
    <div className="app">
      <header className="hero no-print">
        <svg className="hero-art" viewBox="0 0 1200 360" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
          <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#38bdf8"/><stop offset=".6" stopColor="#bae6fd"/><stop offset="1" stopColor="#dcfce7"/></linearGradient></defs>
          <rect width="1200" height="360" fill="url(#sky)"/><circle cx="1010" cy="70" r="42" fill="#fde68a"/>
          <path d="M0 250 Q200 150 420 230 T840 210 T1200 240 V360 H0Z" fill="#4ade80" opacity=".75"/>
          <path d="M0 300 Q260 220 520 285 T1200 290 V360 H0Z" fill="#16a34a" opacity=".85"/>
          <path d="M0 335 Q300 300 600 330 T1200 325 V360 H0Z" fill="#0ea5e9" opacity=".8"/>
          <g fill="#14532d"><path d="M150 300 l18-55 18 55z"/><path d="M950 295 l16-48 16 48z"/><path d="M1040 305 l14-42 14 42z"/></g>
          <path d="M560 120 q14-14 28 0 q14-14 28 0" stroke="#0369a1" fill="none" strokeWidth="4" strokeLinecap="round"/>
        </svg>
        <div className="hero-text">
          <div className="brand">下一站 <span>NEXT TRIP</span></div>
          <h1>{plan.dest || '去哪里'}，说走就走</h1>
          <p>{plan.start} → {plan.end} · {plan.days.length}天{nights(plan.start, plan.end)}晚 · {plan.people}人 · 预算 {money(plan.budget)}</p>
        </div>
      </header>

      <div className="bar no-print">
        <select value={activeId} onChange={e => setActiveId(e.target.value)} aria-label="选择计划">
          {plans.map(p => <option key={p.id} value={p.id}>{p.title}</option>)}
        </select>
        <button onClick={() => { const p = blankPlan(); setPlans(ps => [...ps, p]); setActiveId(p.id) }}>＋新计划</button>
        <button onClick={() => { const p = examplePlan(); setPlans(ps => [...ps, p]); setActiveId(p.id) }}>杭州示例</button>
        {plans.length > 1 && <button className="danger" onClick={() => { const rest = plans.filter(p => p.id !== plan.id); setPlans(rest); setActiveId(rest[0].id) }}>删除本计划</button>}
      </div>
      {plan.demo && <div className="demo no-print">📌 {plan.demo}</div>}
      {msg && <div className="msg no-print" onClick={() => setMsg('')}>{msg}</div>}
      {stats.over && <div className="alert no-print">⚠️ 已超支 {money(-stats.balance)}（支出 {money(stats.spent)} / 预算 {money(stats.budget)}）</div>}
      {!stats.over && stats.plannedOver && <div className="alert warn no-print">行程预计费用 {money(stats.planned)} 已超过预算 {money(stats.budget)}，注意控制</div>}

      <section className="card no-print">
        <h2>计划信息</h2>
        <div className="grid">
          <label>标题<input value={plan.title} onChange={e => setField('title', e.target.value)} /></label>
          <label>出发城市<input value={plan.from} onChange={e => setField('from', e.target.value)} placeholder="如 上海" /></label>
          <label>目的地<input value={plan.dest} onChange={e => setField('dest', e.target.value)} placeholder="如 杭州" /></label>
          <label>出发日期<input type="date" value={plan.start} onChange={e => setField('start', e.target.value)} /></label>
          <label>返程日期<input type="date" value={plan.end} onChange={e => setField('end', e.target.value)} /></label>
          <label>人数<input type="number" min="1" value={plan.people} onChange={e => setField('people', e.target.value)} /></label>
          <label>酒店地址<input value={plan.hotel} onChange={e => setField('hotel', e.target.value)} placeholder="酒店名/地址" /></label>
          <label>总预算（元）<input type="number" min="0" value={plan.budget} onChange={e => setField('budget', Number(e.target.value))} /></label>
          <label>交通方式<select value={plan.transport} onChange={e => setField('transport', e.target.value)}>
            {['高铁', '飞机', '自驾', '大巴', '高铁+地铁', '地铁公交'].map(t => <option key={t}>{t}</option>)}</select></label>
        </div>
        <div className="prefs">偏好：{PREFS.map(t => (
          <button key={t} className={plan.prefs.includes(t) ? 'chip on' : 'chip'}
            onClick={() => setField('prefs', plan.prefs.includes(t) ? plan.prefs.filter(x => x !== t) : [...plan.prefs, t])}>{t}</button>))}
        </div>
        <div className="grid">
          {plan.members.map((m, i) => (
            <label key={i}>成员{i + 1}<input value={m} onChange={e => update(p => {
              const old = p.members[i]; p.members[i] = e.target.value
              p.expenses.forEach(x => { if (x.payer === old) x.payer = e.target.value; x.split = x.split.map(s => s === old ? e.target.value : s) })
              return p
            })} /></label>))}
        </div>
      </section>

      <nav className="tabs no-print">
        {['行程', '预算', '推荐', '行李', '导出'].map(t => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>)}
      </nav>

      {tab === '行程' && <>
        <div className="bar no-print">
          <button className={rain ? '' : 'primary'} onClick={() => setRain(false)}>☀️ 晴天方案</button>
          <button className={rain ? 'primary' : ''} onClick={() => setRain(true)}>🌧 雨天备用</button>
          <span className="hint">拖动卡片或用 ↑↓ 调顺序</span>
        </div>
        {plan.days.map((day, di) => {
          const conf = conflicts(day.items)
          return (
            <section className="card day" key={day.date}>
              <h2>Day {di + 1} · {day.date} {weekOf(day.date)}
                <span className="daycost">预计 {money(day.items.reduce((s, i) => s + (Number(i.cost) || 0), 0))}</span></h2>
              {conf.length > 0 && <div className="alert">⏰ 时间冲突：{conf.map(([a, b]) => `「${a.name}」与「${b.name}」`).join('；')}</div>}
              <div className="timeline">
                {day.items.map((it, ii) => (
                  <div className="item" key={it.id} draggable
                    onDragStart={() => dragRef.current = { di, ii }}
                    onDragOver={e => e.preventDefault()} onDrop={() => onDrop(di, ii)}>
                    <div className="time">{it.time || '--:--'}<small>{it.duration}分钟</small></div>
                    <div className="body">
                      <b>{rain && it.planB ? it.planB : it.name}</b> <span className="tag">{it.type}</span>
                      {rain && it.planB && <span className="tag rain">雨天备用（原：{it.name}）</span>}
                      <div className="sub">{money(it.cost)}{it.note ? ' · ' + it.note : ''}{it.reminder ? ' · 🔔' + it.reminder : ''}</div>
                    </div>
                    <div className="ops no-print">
                      <a href={mapUrl(it.name, plan.dest)} target="_blank" rel="noreferrer">地图</a>
                      <button onClick={() => moveItem(di, ii, -1)}>↑</button>
                      <button onClick={() => moveItem(di, ii, 1)}>↓</button>
                      <button className="danger" onClick={() => update(p => { p.days[di].items.splice(ii, 1); return p })}>删</button>
                    </div>
                  </div>
                ))}
                {!day.items.length && <p className="hint">这一天还空着，在下面添加安排。</p>}
              </div>
              {di + 1 < plan.days.length && <button className="no-print" onClick={() => copyDay(di)}>复制这一天到下一天</button>}
            </section>
          )
        })}
        <section className="card no-print">
          <h2>添加安排</h2>
          <div className="grid">
            <label>第几天<select value={form.day} onChange={e => setForm({ ...form, day: Number(e.target.value) })}>
              {plan.days.map((d, i) => <option key={d.date} value={i}>Day {i + 1} {d.date}</option>)}</select></label>
            <label>类型<select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>{TYPES.map(t => <option key={t}>{t}</option>)}</select></label>
            <label>名称<input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="景点/餐厅/酒店/交通" /></label>
            <label>到达时间<input type="time" value={form.time} onChange={e => setForm({ ...form, time: e.target.value })} /></label>
            <label>游玩时长（分钟）<input type="number" value={form.duration} onChange={e => setForm({ ...form, duration: e.target.value })} /></label>
            <label>预计费用（元）<input type="number" value={form.cost} onChange={e => setForm({ ...form, cost: e.target.value })} /></label>
            <label>备注<input value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></label>
            <label>预约提醒<input value={form.reminder} onChange={e => setForm({ ...form, reminder: e.target.value })} placeholder="如 提前预约" /></label>
            <label>雨天备用<input value={form.planB} onChange={e => setForm({ ...form, planB: e.target.value })} placeholder="下雨改去哪" /></label>
          </div>
          <button className="primary big" onClick={() => addItem()}>加入行程</button>
        </section>
      </>}

      {tab === '预算' && <section className="card">
        <h2>预算管理</h2>
        <div className="stats">
          <div><b>{money(stats.budget)}</b><span>总预算</span></div>
          <div><b>{money(stats.spent)}</b><span>实际支出</span></div>
          <div className={stats.balance < 0 ? 'red' : ''}><b>{money(stats.balance)}</b><span>余额</span></div>
          <div><b>{money(stats.perPerson)}</b><span>人均</span></div>
          <div><b>{money(stats.planned)}</b><span>行程预计</span></div>
        </div>
        {CATS.map(c => (
          <div className="catrow" key={c}><span>{c}</span>
            <div className="barbg"><div className="barfill" style={{ width: (stats.spent ? stats.byCat[c] / stats.spent * 100 : 0) + '%' }} /></div>
            <b>{money(stats.byCat[c])}</b><small>{stats.spent ? Math.round(stats.byCat[c] / stats.spent * 100) : 0}%</small>
          </div>
        ))}
        <h3>记一笔（AA）</h3>
        <div className="grid no-print">
          <label>分类<select value={exp.cat} onChange={e => setExp({ ...exp, cat: e.target.value })}>{CATS.map(c => <option key={c}>{c}</option>)}</select></label>
          <label>名称<input value={exp.name} onChange={e => setExp({ ...exp, name: e.target.value })} /></label>
          <label>金额<input type="number" value={exp.amount} onChange={e => setExp({ ...exp, amount: e.target.value })} /></label>
          <label>谁付的<select value={exp.payer} onChange={e => setExp({ ...exp, payer: e.target.value })}>{plan.members.map(m => <option key={m}>{m}</option>)}</select></label>
        </div>
        <div className="prefs no-print">分摊给：{plan.members.map(m => (
          <button key={m} className={exp.split.includes(m) ? 'chip on' : 'chip'}
            onClick={() => setExp({ ...exp, split: exp.split.includes(m) ? exp.split.filter(x => x !== m) : [...exp.split, m] })}>{m}</button>))}
        </div>
        <button className="primary big no-print" onClick={addExp}>记账</button>
        <h3>支出记录</h3>
        {plan.expenses.map(e => (
          <div className="item" key={e.id}><div className="body"><b>{e.name}</b> <span className="tag">{e.cat}</span>
            <div className="sub">{e.payer} 付 · 分摊：{e.split.join('、')}</div></div>
            <b>{money(e.amount)}</b>
            <button className="danger no-print" onClick={() => update(p => { p.expenses = p.expenses.filter(x => x.id !== e.id); return p })}>删</button>
          </div>
        ))}
        {!plan.expenses.length && <p className="hint">还没有支出记录。</p>}
        <h3>AA 结算</h3>
        {settle.transfers.length ? settle.transfers.map((t, i) => <p key={i}>💸 {t.from} → {t.to}：<b>{money(t.amount)}</b></p>)
          : <p className="hint">已结清，无需转账。</p>}
      </section>}

      {tab === '推荐' && <section className="card">
        <h2>智能推荐（按你的偏好排序）</h2>
        <p className="hint">依据内置地点坐标、开放时间参考、游玩时长与偏好标签排序；距离为距湖滨一带的直线距离估算，非实时路程。不提供实时交通、天气与门票价格。</p>
        {recs.map(p => (
          <div className="item" key={p.name}>
            <div className="body"><b>{p.name}</b> {p.match > 0 && <span className="tag">匹配{p.match}项偏好</span>}
              <div className="sub">{p.desc} · 开放 {p.open} · 约{p.duration}分钟 · 参考费用 {money(p.cost)} · 直线距离约 {p.dist}km（估算）</div>
              <div className="sub">{p.tags.join(' / ')}</div></div>
            <div className="ops">
              <a href={mapUrl(p.name, plan.dest)} target="_blank" rel="noreferrer">地图</a>
              <button onClick={() => addItem({ day: 0, type: p.type, name: p.name, time: '09:00', duration: p.duration, cost: p.cost, note: p.desc })}>加入Day1</button>
            </div>
          </div>
        ))}
      </section>}

      {tab === '行李' && <section className="card">
        <h2>行李清单</h2>
        <p className="hint">已收 {plan.packing.filter(x => x.done).length} / {plan.packing.length}</p>
        {plan.packing.map(x => (
          <div className="item" key={x.id}>
            <label className="pack"><input type="checkbox" checked={x.done}
              onChange={() => update(p => { const t = p.packing.find(y => y.id === x.id); t.done = !t.done; return p })} />
              <span className={x.done ? 'done' : ''}>{x.name}</span></label>
            <button className="danger" onClick={() => update(p => { p.packing = p.packing.filter(y => y.id !== x.id); return p })}>删</button>
          </div>
        ))}
        <div className="bar">
          <input value={packName} onChange={e => setPackName(e.target.value)} placeholder="添加物品" />
          <button className="primary" onClick={() => { if (!packName.trim()) return; update(p => { p.packing.push({ id: uid(), name: packName, done: false }); return p }); setPackName('') }}>添加</button>
          <button onClick={() => update(p => { p.packing.forEach(x => x.done = false); return p })}>全部取消勾选</button>
        </div>
      </section>}

      {tab === '导出' && <section className="card no-print">
        <h2>导出与分享</h2>
        <div className="exportbtns">
          <button className="primary big" onClick={() => window.print()}>导出PDF / 打印攻略</button>
          <button className="big" onClick={shareImage}>生成分享长图</button>
          <button className="big" onClick={exportJSON}>导出计划JSON</button>
          <label className="filebtn">导入计划JSON<input type="file" accept=".json" hidden onChange={importJSON} /></label>
        </div>
        <p className="hint">PDF：在打印窗口选「另存为 PDF」。所有计划保存在本机浏览器（localStorage），刷新不丢失；换设备请用 JSON 导出导入。</p>
      </section>}

      <footer className="no-print">下一站 · 价格时间为演示/参考，出发前核实官方信息 · 数据只存本机</footer>
    </div>
  )
}
