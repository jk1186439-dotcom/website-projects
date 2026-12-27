import { useEffect, useMemo, useState } from 'react'
import { TOOLS, CATEGORIES } from './tools.js'

const load = (k, d) => { try { const v = localStorage.getItem('starcore-' + k); return v ? JSON.parse(v) : d } catch { return d } }
const save = (k, v) => localStorage.setItem('starcore-' + k, JSON.stringify(v))
const hue = (s) => [...s].reduce((a, c) => a + c.charCodeAt(0) * 37, 0) % 360

export default function App() {
  const [theme, setTheme] = useState(() => load('theme', 'dark'))
  const [query, setQuery] = useState('')
  const [cat, setCat] = useState('全部')
  const [freeFilter, setFreeFilter] = useState('全部')
  const [view, setView] = useState('home') // home | favorites | recent | compare | detail
  const [detailId, setDetailId] = useState(null)
  const [favs, setFavs] = useState(() => load('favs', []))
  const [recent, setRecent] = useState(() => load('recent', []))
  const [compare, setCompare] = useState(() => load('compare', []))
  const [custom, setCustom] = useState(() => load('custom', []))
  const [toast, setToast] = useState('')
  const [showAdd, setShowAdd] = useState(false)
  const [form, setForm] = useState({ name: '', cat: 'AI对话', use: '', feature: '', price: '待确认', free: '免费', url: '' })

  const all = useMemo(() => [...TOOLS, ...custom], [custom])
  useEffect(() => { document.documentElement.dataset.theme = theme; save('theme', theme) }, [theme])
  useEffect(() => save('favs', favs), [favs])
  useEffect(() => save('recent', recent), [recent])
  useEffect(() => save('compare', compare), [compare])
  useEffect(() => save('custom', custom), [custom])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 2200); return () => clearTimeout(t) }, [toast])

  const filtered = all.filter(t =>
    (cat === '全部' || t.cat === cat) &&
    (freeFilter === '全部' || t.free === freeFilter || (freeFilter === '有免费' && t.free !== '付费')) &&
    (query.trim() === '' || (t.name + t.cat + t.use + t.feature + t.audience).toLowerCase().includes(query.trim().toLowerCase()))
  )
  const detail = all.find(t => t.id === detailId)
  const openDetail = (t) => { setDetailId(t.id); setView('detail'); setRecent(r => [t.id, ...r.filter(x => x !== t.id)].slice(0, 12)); window.scrollTo(0, 0) }
  const toggleFav = (id) => { setFavs(f => f.includes(id) ? f.filter(x => x !== id) : [...f, id]); setToast(favs.includes(id) ? '已取消收藏' : '已收藏') }
  const toggleCompare = (id) => {
    if (compare.includes(id)) setCompare(compare.filter(x => x !== id))
    else if (compare.length >= 4) setToast('最多对比 4 个工具')
    else { setCompare([...compare, id]); setToast('已加入对比（' + (compare.length + 1) + '/4）') }
  }
  const randomTool = () => openDetail(all[Math.floor(Math.random() * all.length)])
  const addCustom = () => {
    if (!form.name.trim() || !form.url.trim()) { setToast('请填写名称和官网地址'); return }
    let url = form.url.trim(); if (!/^https?:\/\//.test(url)) url = 'https://' + url
    const t = { ...form, id: 'custom-' + Date.now(), url, audience: '自定义', custom: true }
    setCustom([...custom, t]); setShowAdd(false); setForm({ name: '', cat: 'AI对话', use: '', feature: '', price: '待确认', free: '免费', url: '' }); setToast('已添加自定义工具')
  }
  const removeCustom = (id) => { setCustom(custom.filter(t => t.id !== id)); setFavs(favs.filter(x => x !== id)); setCompare(compare.filter(x => x !== id)); setView('home'); setToast('已删除自定义工具') }

  const Icon = ({ t, big }) => (
    <div className={'icon' + (big ? ' big' : '')} style={{ background: `linear-gradient(135deg,hsl(${hue(t.name)},85%,55%),hsl(${(hue(t.name) + 70) % 360},85%,45%))` }}>{t.name.slice(0, 1)}</div>
  )
  const Card = ({ t }) => (
    <article className="card">
      <div className="card-top"><Icon t={t} /><div><h3>{t.name}</h3><span className="tag">{t.cat}</span> <span className={'tag free-' + t.free}>{t.free}</span></div>
        <button className={'fav' + (favs.includes(t.id) ? ' on' : '')} aria-label="收藏" onClick={() => toggleFav(t.id)}>{favs.includes(t.id) ? '★' : '☆'}</button></div>
      <p className="use">{t.use}</p><p className="feature">{t.feature}</p>
      <p className="meta">收费：{t.price}</p><p className="meta">适合：{t.audience}</p>
      <div className="actions">
        <button onClick={() => openDetail(t)}>详情</button>
        <button className={compare.includes(t.id) ? 'on-btn' : ''} onClick={() => toggleCompare(t.id)}>{compare.includes(t.id) ? '已对比' : '加入对比'}</button>
        <a href={t.url} target="_blank" rel="noreferrer" onClick={() => setRecent(r => [t.id, ...r.filter(x => x !== t.id)].slice(0, 12))}>官网 ↗</a>
      </div>
    </article>
  )

  return (
    <div className="app">
      <div className="bg" />
      <header>
        <button className="logo" onClick={() => { setView('home'); setCat('全部'); setQuery('') }}>
          <span className="logo-mark">✦</span><span>星核 <b>AI</b><small>STARCORE</small></span>
        </button>
        <div className="search"><span>⌕</span><input value={query} onChange={e => { setQuery(e.target.value); setView('home') }} placeholder="搜索工具、用途、场景，如：做PPT / 写代码 / 免费" /></div>
        <nav className="head-nav">
          <button onClick={randomTool}>🎲 随机推荐</button>
          <button onClick={() => setShowAdd(true)}>＋ 添加工具</button>
          <button className={view === 'favorites' ? 'on-btn' : ''} onClick={() => setView('favorites')}>★ 收藏 ({favs.length})</button>
          <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>{theme === 'dark' ? '☀ 浅色' : '☾ 深色'}</button>
        </nav>
      </header>

      <section className="hero">
        <h1>找到适合你的 <span>AI 工具</span></h1>
        <p>为大学生、自媒体创作者和办公人员精选 {all.length} 个真实 AI 工具 · 可搜索、筛选、收藏与横向对比</p>
        <div className="stats"><div><b>{all.length}</b><small>收录工具</small></div><div><b>7</b><small>工具分类</small></div><div><b>{favs.length}</b><small>我的收藏</small></div><div><b>{compare.length}/4</b><small>对比中</small></div></div>
      </section>

      <div className="cats">
        {CATEGORIES.map(c => <button key={c} className={cat === c && view === 'home' ? 'on' : ''} onClick={() => { setCat(c); setView('home') }}>{c}{c !== '全部' && <small> {all.filter(t => t.cat === c).length}</small>}</button>)}
        <select value={freeFilter} onChange={e => { setFreeFilter(e.target.value); setView('home') }} aria-label="免费筛选">
          <option>全部</option><option>有免费</option><option>免费</option><option>免费+付费</option><option>付费</option>
        </select>
        <button className={view === 'recent' ? 'on' : ''} onClick={() => setView('recent')}>最近访问</button>
        <button className={view === 'compare' ? 'on' : ''} onClick={() => setView('compare')}>对比 ({compare.length})</button>
      </div>

      <main>
        {view === 'home' && <>
          <h2>{cat === '全部' ? '全部工具' : cat} <small>共 {filtered.length} 个</small></h2>
          {filtered.length ? <div className="grid">{filtered.map(t => <Card key={t.id} t={t} />)}</div>
            : <div className="empty">没有找到匹配的工具，换个关键词试试。<button onClick={() => { setQuery(''); setCat('全部'); setFreeFilter('全部') }}>清除筛选</button></div>}
        </>}
        {view === 'favorites' && <>
          <h2>我的收藏 <small>{favs.length} 个</small></h2>
          {favs.length ? <div className="grid">{all.filter(t => favs.includes(t.id)).map(t => <Card key={t.id} t={t} />)}</div>
            : <div className="empty">还没有收藏，点工具卡片右上角的 ☆ 收藏。</div>}
        </>}
        {view === 'recent' && <>
          <h2>最近访问 <small>{recent.length} 个</small></h2>
          {recent.length ? <><div className="grid">{recent.map(id => all.find(t => t.id === id)).filter(Boolean).map(t => <Card key={t.id} t={t} />)}</div>
            <button className="ghost" onClick={() => setRecent([])}>清空记录</button></>
            : <div className="empty">暂无访问记录，点开任意工具详情后会记录在这里。</div>}
        </>}
        {view === 'compare' && <>
          <h2>工具对比 <small>选 2–4 个横向比较</small></h2>
          {compare.length < 2 ? <div className="empty">已选 {compare.length} 个，再到首页点「加入对比」选满至少 2 个。</div> :
            <div className="table-wrap"><table><thead><tr><th>对比项</th>{compare.map(id => { const t = all.find(x => x.id === id); return t && <th key={id}><Icon t={t} />{t.name}<button className="x" onClick={() => toggleCompare(id)}>✕</button></th> })}</tr></thead>
              <tbody>{[['分类', 'cat'], ['用途', 'use'], ['特色功能', 'feature'], ['收费情况', 'price'], ['免费情况', 'free'], ['适合人群', 'audience']].map(([label, k]) =>
                <tr key={k}><td>{label}</td>{compare.map(id => { const t = all.find(x => x.id === id); return <td key={id}>{t ? t[k] : '-'}</td> })}</tr>)}
                <tr><td>官方网站</td>{compare.map(id => { const t = all.find(x => x.id === id); return <td key={id}>{t && <a href={t.url} target="_blank" rel="noreferrer">打开官网 ↗</a>}</td> })}</tr>
              </tbody></table></div>}
        </>}
        {view === 'detail' && detail && (
          <section className="detail">
            <button className="ghost" onClick={() => setView('home')}>← 返回列表</button>
            <div className="detail-head"><Icon t={detail} big /><div><h2>{detail.name}</h2><span className="tag">{detail.cat}</span> <span className="tag">{detail.free}</span></div></div>
            <dl>
              <dt>用途</dt><dd>{detail.use}</dd>
              <dt>特色功能</dt><dd>{detail.feature}</dd>
              <dt>收费情况</dt><dd>{detail.price}（以官网最新说明为准）</dd>
              <dt>适合人群</dt><dd>{detail.audience}</dd>
              <dt>官方网站</dt><dd><a href={detail.url} target="_blank" rel="noreferrer">{detail.url}</a></dd>
            </dl>
            <div className="actions big-actions">
              <a className="primary" href={detail.url} target="_blank" rel="noreferrer">打开官网 ↗</a>
              <button onClick={() => toggleFav(detail.id)}>{favs.includes(detail.id) ? '★ 已收藏' : '☆ 收藏'}</button>
              <button onClick={() => toggleCompare(detail.id)}>{compare.includes(detail.id) ? '移出对比' : '加入对比'}</button>
              {detail.custom && <button className="danger" onClick={() => removeCustom(detail.id)}>删除这个自定义工具</button>}
            </div>
            <h3>同类工具</h3>
            <div className="grid">{all.filter(t => t.cat === detail.cat && t.id !== detail.id).slice(0, 4).map(t => <Card key={t.id} t={t} />)}</div>
          </section>
        )}
      </main>

      <footer>星核 AI · 工具信息经公开官网核实，收费以各官网为准 · 收藏与记录只保存在你的浏览器本地</footer>
      {compare.length >= 2 && view !== 'compare' && <button className="float-compare" onClick={() => setView('compare')}>开始对比 ({compare.length}) →</button>}
      {toast && <div className="toast">{toast}</div>}
      {showAdd && (
        <div className="modal-bg" onClick={() => setShowAdd(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>添加自定义工具</h3>
            <label>名称<input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} placeholder="如：我的工具" /></label>
            <label>分类<select value={form.cat} onChange={e => setForm({ ...form, cat: e.target.value })}>{CATEGORIES.slice(1).map(c => <option key={c}>{c}</option>)}</select></label>
            <label>用途<input value={form.use} onChange={e => setForm({ ...form, use: e.target.value })} placeholder="它能帮你做什么" /></label>
            <label>特色功能<input value={form.feature} onChange={e => setForm({ ...form, feature: e.target.value })} /></label>
            <label>收费情况<input value={form.price} onChange={e => setForm({ ...form, price: e.target.value })} /></label>
            <label>免费情况<select value={form.free} onChange={e => setForm({ ...form, free: e.target.value })}><option>免费</option><option>免费+付费</option><option>付费</option></select></label>
            <label>官网地址<input value={form.url} onChange={e => setForm({ ...form, url: e.target.value })} placeholder="example.com" /></label>
            <div className="actions"><button className="primary" onClick={addCustom}>保存</button><button onClick={() => setShowAdd(false)}>取消</button></div>
          </div>
        </div>
      )}
    </div>
  )
}
