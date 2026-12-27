import React, { useEffect, useMemo, useRef, useState } from 'react';

const api = async (path, opts = {}) => {
  const token = localStorage.getItem('tea-token');
  const r = await fetch(path, { headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, ...opts });
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(data.error || '请求失败');
  return data;
};
const money = n => `¥${Number(n || 0).toFixed(2)}`;
const STATUS = { pending_payment: '待付款', paid: '待接单', accepted: '已接单', making: '制作中', ready: '待取餐', picked: '已取餐', cancelled: '已取消', refunded: '已退款' };
const FLOW = ['pending_payment', 'paid', 'accepted', 'making', 'ready', 'picked'];
const SIZES = { '中杯': 0, '大杯': 3, '超大杯': 6 };
const TOPPINGS = { '珍珠': 2, '椰果': 2, '布丁': 3, '奶盖': 4, '芋圆': 3, '茶冻': 2 };

function Logo() {
  return (
    <span className="logo">
      <svg viewBox="0 0 48 48" width="42" height="42" aria-label="一杯见面Logo">
        <path d="M14 10h20l-2.4 30a4 4 0 0 1-4 3.6h-7.2a4 4 0 0 1-4-3.6Z" fill="#fff7ea" stroke="#b5762f" strokeWidth="2.4"/>
        <path d="M15.2 20h17.6l-1.5 19.4a3 3 0 0 1-3 2.6h-8.6a3 3 0 0 1-3-2.6Z" fill="#a8d08d"/>
        <circle cx="20" cy="35" r="2.4" fill="#5b3a1e"/><circle cx="27" cy="37" r="2.4" fill="#5b3a1e"/><circle cx="24" cy="31" r="2.2" fill="#5b3a1e"/>
        <path d="M29 4 24.5 14" stroke="#e07a5f" strokeWidth="3.4" strokeLinecap="round"/>
        <path d="M19 25c1.6 1.8 8.4 1.8 10 0" stroke="#3d5a34" strokeWidth="2" fill="none" strokeLinecap="round"/>
      </svg>
      <span><b>一杯见面</b><small>MEET OVER TEA</small></span>
    </span>
  );
}
function CupArt({ p, big }) {
  return (
    <div className={`cup ${big ? 'big' : ''}`} style={{ background: `linear-gradient(160deg, ${p.color}33, ${p.color}88)` }}>
      <svg viewBox="0 0 80 90">
        <path d="M22 16h36l-3.4 58a6 6 0 0 1-6 5.4H31.4a6 6 0 0 1-6-5.4Z" fill="#fffdf6" stroke="#b5762f" strokeWidth="2.6"/>
        <path d="M24 34h32l-2 39a5 5 0 0 1-5 4.6H31a5 5 0 0 1-5-4.6Z" fill={p.color}/>
        <circle cx="34" cy="68" r="3.4" fill="#5b3a1e"/><circle cx="45" cy="70" r="3.4" fill="#5b3a1e"/><circle cx="40" cy="62" r="3" fill="#5b3a1e"/>
        <path d="M50 4 43 20" stroke="#e07a5f" strokeWidth="4.4" strokeLinecap="round"/>
      </svg>
      <span className="cup-icon">{p.icon}</span>
    </div>
  );
}

export default function App() {
  const [view, setView] = useState('shop');
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState({ categories: [] });
  const [coupons, setCoupons] = useState([]);
  const [category, setCategory] = useState('全部');
  const [search, setSearch] = useState('');
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem('tea-cart') || '[]'));
  const [detail, setDetail] = useState(null);
  const [spec, setSpec] = useState({ size: '中杯', ice: '少冰', sugar: '五分糖', toppings: [], qty: 1, note: '' });
  const [couponCode, setCouponCode] = useState('');
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('tea-user') || 'null'));
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [showLogin, setShowLogin] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [orders, setOrders] = useState([]);
  const [currentOrder, setCurrentOrder] = useState(null);
  const [board, setBoard] = useState([]);
  const [admin, setAdmin] = useState({ products: [], orders: [], coupons: [], stats: null });
  const [toast, setToast] = useState('');
  const [checkout, setCheckout] = useState({ name: '演示顾客', phone: '13800000000', note: '' });
  const [productForm, setProductForm] = useState(null);
  const [couponForm, setCouponForm] = useState({ code: '', title: '', type: 'fixed', value: 5, min_spend: 20 });
  const clientToken = useRef('');

  const notify = m => { setToast(m); setTimeout(() => setToast(''), 3200); };
  const loadShop = async () => {
    const [ps, m, cs] = await Promise.all([api('/api/products'), api('/api/meta'), api('/api/coupons')]);
    setProducts(ps); setMeta(m); setCoupons(cs);
  };
  const myIds = () => JSON.parse(localStorage.getItem('tea-order-ids') || '[]');
  const loadOrders = async () => {
    const ids = myIds();
    if (ids.length) setOrders(await api(`/api/orders?ids=${ids.join(',')}`));
    if (currentOrder) setCurrentOrder(await api(`/api/orders/${currentOrder.id}`));
  };
  const loadBoard = async () => setBoard(await api('/api/board'));
  const loadAdmin = async () => {
    if (user?.role !== 'merchant') return;
    const [products, orders, coupons, stats] = await Promise.all([api('/api/admin/products'), api('/api/admin/orders'), api('/api/admin/coupons'), api('/api/admin/stats')]);
    setAdmin({ products, orders, coupons, stats });
  };
  useEffect(() => { loadShop().catch(e => notify(e.message)); loadOrders().catch(() => {}); }, []);
  useEffect(() => { localStorage.setItem('tea-cart', JSON.stringify(cart)); }, [cart]);
  useEffect(() => {
    const t = setInterval(() => { loadBoard().catch(() => {}); if (view === 'orders') loadOrders().catch(() => {}); if (view === 'admin') loadAdmin().catch(() => {}); }, 2500);
    loadBoard().catch(() => {});
    if (view === 'admin') loadAdmin().catch(e => notify(e.message));
    return () => clearInterval(t);
  }, [view, user, currentOrder?.id]);

  const filtered = products.filter(p => (category === '全部' || p.category === category) && (!search || (p.name + p.description).includes(search)));
  const cartTotal = cart.reduce((s, i) => s + i.unit * i.qty, 0);
  const coupon = coupons.find(c => c.code === couponCode);
  const discount = coupon && cartTotal >= coupon.min_spend ? Math.min(cartTotal, coupon.type === 'fixed' ? coupon.value : cartTotal * (1 - coupon.value)) : 0;

  const openDetail = p => { setDetail(p); setSpec({ size: '中杯', ice: '少冰', sugar: '五分糖', toppings: [], qty: 1, note: '' }); };
  const specUnit = detail ? detail.price + SIZES[spec.size] + spec.toppings.reduce((s, t) => s + TOPPINGS[t], 0) : 0;
  const addCart = () => {
    setCart([...cart, { key: Date.now() + Math.random(), productId: detail.id, name: detail.name, color: detail.color, icon: detail.icon, unit: specUnit, ...spec }]);
    setDetail(null); notify('已加入购物车'); setShowCart(true);
  };
  const login = async (u, p) => {
    try {
      const r = await api('/api/auth/login', { method: 'POST', body: JSON.stringify({ username: u, password: p }) });
      localStorage.setItem('tea-token', r.token); localStorage.setItem('tea-user', JSON.stringify(r.user));
      setUser(r.user); setShowLogin(false); notify(`欢迎，${r.user.nickname}`);
    } catch (e) { notify(e.message); }
  };
  const logout = () => { localStorage.removeItem('tea-token'); localStorage.removeItem('tea-user'); setUser(null); notify('已退出'); };

  const submitOrder = async () => {
    if (!cart.length) return notify('购物车是空的');
    if (!clientToken.current) clientToken.current = 'ct-' + Date.now() + '-' + Math.random().toString(36).slice(2);
    try {
      const r = await api('/api/orders', { method: 'POST', body: JSON.stringify({
        items: cart.map(i => ({ productId: i.productId, size: i.size, ice: i.ice, sugar: i.sugar, toppings: i.toppings, qty: i.qty, note: i.note })),
        couponCode: couponCode || '', clientToken: clientToken.current, customerName: checkout.name, phone: checkout.phone, note: checkout.note,
      }) });
      const ids = [...new Set([r.order.id, ...myIds()])];
      localStorage.setItem('tea-order-ids', JSON.stringify(ids));
      setCurrentOrder(r.order); setCart([]); setShowCart(false); clientToken.current = '';
      setView('orders'); loadOrders(); notify(r.duplicated ? '已拦截重复提交，显示原订单' : '订单已提交，请模拟付款');
    } catch (e) { notify(e.message); }
  };
  const orderAction = async (id, action) => {
    try {
      const r = await api(`/api/orders/${id}/${action}`, { method: 'POST', body: '{}' });
      setCurrentOrder(r.order); notify(r.message || '完成'); loadOrders(); loadBoard(); loadShop();
    } catch (e) { notify(e.message); }
  };
  const merchantStatus = async (id, status) => {
    try { await api(`/api/admin/orders/${id}/status`, { method: 'POST', body: JSON.stringify({ status }) }); notify('状态已更新'); loadBoard(); loadAdmin(); }
    catch (e) { notify(e.message); }
  };

  return (
    <div className="app">
      <header>
        <Logo />
        <nav>
          {[['shop', '点单'], ['orders', '我的订单'], ['board', '制作看板'], ['admin', '商家后台']].map(([v, label]) => (
            <button key={v} className={view === v ? 'active' : ''} onClick={() => setView(v)}>{label}</button>
          ))}
        </nav>
        <div className="head-actions">
          <button className="cart-btn" onClick={() => setShowCart(true)}>购物车 {cart.reduce((s, i) => s + i.qty, 0) || ''}</button>
          {user ? <button onClick={logout}>{user.nickname} · 退出</button> : <button onClick={() => setShowLogin(true)}>登录</button>}
        </div>
      </header>
      {toast && <div className="toast">{toast}</div>}

      {view === 'shop' && (
        <main>
          <section className="hero">
            <div>
              <h1>今天，和谁见面？</h1>
              <p>现煮珍珠 · 新鲜果茶 · 第二杯半价活动进行中（演示）</p>
              <div className="hero-tags">{coupons.map(c => <button key={c.id} onClick={() => { setCouponCode(c.code); notify(`已选优惠券 ${c.title}`); }}>{c.title}（{c.code}）</button>)}</div>
            </div>
            <div className="hero-cup">🧋</div>
          </section>
          <div className="toolbar">
            <input placeholder="搜索饮品，如 珍珠 / 抹茶 / 拿铁" value={search} onChange={e => setSearch(e.target.value)} />
            <div className="cats">
              {['全部', ...(meta.categories || [])].map(c => <button key={c} className={category === c ? 'active' : ''} onClick={() => setCategory(c)}>{c}</button>)}
            </div>
          </div>
          <section className="grid">
            {filtered.map(p => (
              <article className="card" key={p.id} onClick={() => openDetail(p)}>
                <CupArt p={p} />
                <h3>{p.name}</h3><p>{p.description}</p>
                <div className="card-foot"><b>{money(p.price)}</b><span>已售 {p.sales} · 库存 {p.stock}</span></div>
                <button disabled={p.stock <= 0}>{p.stock <= 0 ? '售罄' : '选规格'}</button>
              </article>
            ))}
            {!filtered.length && <p className="empty">没有找到饮品，换个关键词试试</p>}
          </section>
        </main>
      )}

      {view === 'orders' && (
        <main className="narrow">
          <h2>我的订单</h2>
          {currentOrder && <OrderDetail o={currentOrder} onPay={() => orderAction(currentOrder.id, 'pay')} onCancel={() => orderAction(currentOrder.id, 'cancel')} />}
          <h3>历史订单</h3>
          {orders.map(o => (
            <div className="row-card" key={o.id} onClick={() => setCurrentOrder(o)}>
              <span>#{o.id} {o.pickup_no ? `取餐号 ${o.pickup_no}` : ''}</span>
              <span>{o.items.map(i => `${i.name}×${i.qty}`).join('，')}</span>
              <b>{money(o.payable)}</b><em>{STATUS[o.status]}</em>
            </div>
          ))}
          {!orders.length && <p className="empty">还没有订单，去点一杯吧</p>}
        </main>
      )}

      {view === 'board' && (
        <main>
          <h2>制作看板 <small>每 2.5 秒自动刷新 · 按下单时间排队</small></h2>
          <div className="board">
            {[['paid', '待接单'], ['accepted', '已接单'], ['making', '制作中'], ['ready', '待取餐']].map(([st, label]) => (
              <section key={st}><h3>{label}（{board.filter(o => o.status === st).length}）</h3>
                {board.filter(o => o.status === st).map(o => (
                  <article className="ticket" key={o.id}>
                    <div className="ticket-head"><b>{o.pickup_no}</b><span>{new Date(o.created_at).toLocaleTimeString()}</span></div>
                    {o.items.map(i => <p key={i.id}>{i.name} ×{i.qty}<br /><small>{i.size} · {i.ice} · {i.sugar}{i.toppings.length ? ` · 加${i.toppings.join('/')}` : ''}{i.note ? ` · 备注：${i.note}` : ''}</small></p>)}
                    {o.note && <p className="note">订单备注：{o.note}</p>}
                    {st === 'paid' && <button onClick={() => merchantStatus(o.id, 'accepted')}>接单</button>}
                    {st === 'accepted' && <button onClick={() => merchantStatus(o.id, 'making')}>开始制作</button>}
                    {st === 'making' && <button onClick={() => merchantStatus(o.id, 'ready')}>制作完成</button>}
                    {st === 'ready' && <button onClick={() => merchantStatus(o.id, 'picked')}>已取餐</button>}
                  </article>
                ))}
              </section>
            ))}
          </div>
          <p className="hint">看板操作需要商家登录（merchant / merchant123）</p>
        </main>
      )}

      {view === 'admin' && (
        <main>
          <h2>商家后台</h2>
          {user?.role !== 'merchant' ? (
            <div className="panel"><p>请用商家账号登录后管理。</p><button onClick={() => login('merchant', 'merchant123')}>一键商家登录（演示）</button></div>
          ) : (<>
            {admin.stats && (
              <section className="stats">
                {[['今日销售额', money(admin.stats.todaySales)], ['今日订单', admin.stats.todayOrders], ['累计销售额', money(admin.stats.totalSales)], ['累计订单', admin.stats.totalOrders], ['待处理', admin.stats.pending]].map(([k, v]) => (
                  <div className="stat" key={k}><span>{k}</span><b>{v}</b></div>
                ))}
                <div className="stat wide"><span>近7天销售趋势</span>
                  <div className="bars">{admin.stats.trend.map(d => (
                    <div key={d.date}><i style={{ height: `${Math.max(6, d.sales * 2)}px` }} /><small>{d.date}<br />{money(d.sales)}</small></div>
                  ))}</div>
                </div>
                <div className="stat wide"><span>热门商品</span>{admin.stats.hot.map(h => <p key={h.name}>{h.name} · 已售 {h.sales}</p>)}</div>
              </section>
            )}
            <section className="panel"><h3>订单管理</h3>
              {admin.orders.map(o => (
                <div className="row-card" key={o.id}><span>#{o.id} {o.pickup_no || ''}</span><span>{o.items.map(i => `${i.name}×${i.qty}`).join('，')}</span><b>{money(o.payable)}</b><em>{STATUS[o.status]}</em>
                  {o.status === 'paid' && <button onClick={() => merchantStatus(o.id, 'accepted')}>接单</button>}
                  {o.status === 'accepted' && <button onClick={() => merchantStatus(o.id, 'making')}>制作</button>}
                  {o.status === 'making' && <button onClick={() => merchantStatus(o.id, 'ready')}>完成</button>}
                  {o.status === 'ready' && <button onClick={() => merchantStatus(o.id, 'picked')}>取餐</button>}
                  {['paid', 'accepted'].includes(o.status) && <button className="danger" onClick={() => merchantStatus(o.id, 'refunded')}>退款</button>}
                </div>
              ))}
            </section>
            <section className="panel"><h3>商品管理 <button onClick={() => setProductForm({ name: '', category: '奶茶', price: 15, description: '', color: '#a8d08d', icon: '茶', stock: 50, on_sale: 1 })}>新增商品</button></h3>
              {productForm && (
                <form className="form" onSubmit={async e => { e.preventDefault(); try {
                  if (productForm.id) await api(`/api/admin/products/${productForm.id}`, { method: 'PUT', body: JSON.stringify(productForm) });
                  else await api('/api/admin/products', { method: 'POST', body: JSON.stringify(productForm) });
                  setProductForm(null); loadAdmin(); loadShop(); notify('商品已保存');
                } catch (err) { notify(err.message); } }}>
                  <input placeholder="名称" value={productForm.name} onChange={e => setProductForm({ ...productForm, name: e.target.value })} required />
                  <select value={productForm.category} onChange={e => setProductForm({ ...productForm, category: e.target.value })}>{(meta.categories || []).map(c => <option key={c}>{c}</option>)}</select>
                  <input type="number" step="0.5" placeholder="价格" value={productForm.price} onChange={e => setProductForm({ ...productForm, price: +e.target.value })} />
                  <input type="number" placeholder="库存" value={productForm.stock} onChange={e => setProductForm({ ...productForm, stock: +e.target.value })} />
                  <input placeholder="介绍" value={productForm.description} onChange={e => setProductForm({ ...productForm, description: e.target.value })} />
                  <label><input type="checkbox" checked={!!productForm.on_sale} onChange={e => setProductForm({ ...productForm, on_sale: e.target.checked ? 1 : 0 })} /> 上架</label>
                  <button>保存</button><button type="button" onClick={() => setProductForm(null)}>取消</button>
                </form>
              )}
              {admin.products.map(p => (
                <div className="row-card" key={p.id}><span>{p.name}</span><span>{p.category}</span><b>{money(p.price)}</b><span>库存 {p.stock}</span><em>{p.on_sale ? '在售' : '已下架'}</em>
                  <button onClick={() => setProductForm(p)}>编辑</button>
                  <button onClick={async () => { await api(`/api/admin/products/${p.id}`, { method: 'PUT', body: JSON.stringify({ ...p, on_sale: p.on_sale ? 0 : 1 }) }); loadAdmin(); loadShop(); }}>{p.on_sale ? '下架' : '上架'}</button>
                </div>
              ))}
            </section>
            <section className="panel"><h3>优惠券管理</h3>
              <form className="form" onSubmit={async e => { e.preventDefault(); try { await api('/api/admin/coupons', { method: 'POST', body: JSON.stringify(couponForm) }); loadAdmin(); loadShop(); notify('优惠券已创建'); } catch (err) { notify(err.message); } }}>
                <input placeholder="券码 如 SUMMER" value={couponForm.code} onChange={e => setCouponForm({ ...couponForm, code: e.target.value })} required />
                <input placeholder="标题" value={couponForm.title} onChange={e => setCouponForm({ ...couponForm, title: e.target.value })} required />
                <select value={couponForm.type} onChange={e => setCouponForm({ ...couponForm, type: e.target.value })}><option value="fixed">立减金额</option><option value="percent">折扣率</option></select>
                <input type="number" step="0.01" placeholder="值" value={couponForm.value} onChange={e => setCouponForm({ ...couponForm, value: +e.target.value })} />
                <input type="number" placeholder="满额" value={couponForm.min_spend} onChange={e => setCouponForm({ ...couponForm, min_spend: +e.target.value })} />
                <button>创建</button>
              </form>
              {admin.coupons.map(c => (
                <div className="row-card" key={c.id}><span>{c.code}</span><span>{c.title}</span><span>满 {money(c.min_spend)}</span><em>{c.active ? '启用' : '停用'}</em>
                  <button onClick={async () => { await api(`/api/admin/coupons/${c.id}`, { method: 'PUT', body: JSON.stringify({ ...c, active: c.active ? 0 : 1 }) }); loadAdmin(); loadShop(); }}>{c.active ? '停用' : '启用'}</button>
                </div>
              ))}
            </section>
          </>)}
        </main>
      )}

      {detail && (
        <div className="mask" onClick={() => setDetail(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <CupArt p={detail} big />
            <h2>{detail.name}</h2><p>{detail.description} · 库存 {detail.stock}</p>
            <SpecGroup label="杯型" options={Object.keys(SIZES)} value={spec.size} extra={o => SIZES[o] ? `+¥${SIZES[o]}` : ''} onChange={v => setSpec({ ...spec, size: v })} />
            <SpecGroup label="冰量" options={['正常冰', '少冰', '去冰', '热饮']} value={spec.ice} onChange={v => setSpec({ ...spec, ice: v })} />
            <SpecGroup label="甜度" options={['全糖', '七分糖', '五分糖', '三分糖', '无糖']} value={spec.sugar} onChange={v => setSpec({ ...spec, sugar: v })} />
            <div className="spec"><span>加料</span><div>
              {Object.entries(TOPPINGS).map(([t, price]) => (
                <button key={t} className={spec.toppings.includes(t) ? 'active' : ''} onClick={() => setSpec({ ...spec, toppings: spec.toppings.includes(t) ? spec.toppings.filter(x => x !== t) : [...spec.toppings, t] })}>{t} +¥{price}</button>
              ))}
            </div></div>
            <div className="spec"><span>数量</span><div>
              <button onClick={() => setSpec({ ...spec, qty: Math.max(1, spec.qty - 1) })}>-</button><b>{spec.qty}</b>
              <button onClick={() => setSpec({ ...spec, qty: Math.min(detail.stock, spec.qty + 1) })}>+</button>
            </div></div>
            <input placeholder="备注，如 少珍珠" value={spec.note} onChange={e => setSpec({ ...spec, note: e.target.value })} />
            <button className="primary" disabled={detail.stock <= 0} onClick={addCart}>加入购物车 · {money(specUnit * spec.qty)}</button>
          </div>
        </div>
      )}

      {showCart && (
        <div className="mask" onClick={() => setShowCart(false)}>
          <div className="drawer" onClick={e => e.stopPropagation()}>
            <h2>购物车</h2>
            {cart.map(i => (
              <div className="row-card" key={i.key}><span>{i.name}</span><small>{i.size}·{i.ice}·{i.sugar}{i.toppings.length ? `·加${i.toppings.join('/')}` : ''}</small>
                <span>×{i.qty}</span><b>{money(i.unit * i.qty)}</b>
                <button onClick={() => setCart(cart.filter(x => x.key !== i.key))}>删除</button>
              </div>
            ))}
            {!cart.length && <p className="empty">购物车是空的</p>}
            <label>优惠券
              <select value={couponCode} onChange={e => setCouponCode(e.target.value)}>
                <option value="">不使用</option>
                {coupons.map(c => <option key={c.id} value={c.code}>{c.title}（满{money(c.min_spend)}）</option>)}
              </select>
            </label>
            {coupon && cartTotal < coupon.min_spend && <p className="warn">还差 {money(coupon.min_spend - cartTotal)} 可用此券</p>}
            <input placeholder="姓名" value={checkout.name} onChange={e => setCheckout({ ...checkout, name: e.target.value })} />
            <input placeholder="手机号" value={checkout.phone} onChange={e => setCheckout({ ...checkout, phone: e.target.value })} />
            <input placeholder="订单备注" value={checkout.note} onChange={e => setCheckout({ ...checkout, note: e.target.value })} />
            <p>小计 {money(cartTotal)} · 优惠 -{money(discount)} · <b>应付 {money(cartTotal - discount)}</b></p>
            <button className="primary" onClick={submitOrder}>提交订单</button>
            <p className="hint">提交后模拟付款，不接入真实支付；价格由服务器重新计算</p>
          </div>
        </div>
      )}

      {showLogin && (
        <div className="mask" onClick={() => setShowLogin(false)}>
          <div className="modal small" onClick={e => e.stopPropagation()}>
            <h2>登录</h2>
            <input placeholder="账号" value={loginForm.username} onChange={e => setLoginForm({ ...loginForm, username: e.target.value })} />
            <input type="password" placeholder="密码" value={loginForm.password} onChange={e => setLoginForm({ ...loginForm, password: e.target.value })} />
            <button className="primary" onClick={() => login(loginForm.username, loginForm.password)}>登录</button>
            <button onClick={() => login('customer', 'customer123')}>演示顾客一键登录</button>
            <button onClick={() => login('merchant', 'merchant123')}>演示商家一键登录</button>
          </div>
        </div>
      )}
      <footer>一杯见面 · 演示系统，模拟付款，不接入真实支付</footer>
    </div>
  );
}

function SpecGroup({ label, options, value, onChange, extra }) {
  return <div className="spec"><span>{label}</span><div>{options.map(o => (
    <button key={o} className={value === o ? 'active' : ''} onClick={() => onChange(o)}>{o}{extra ? extra(o) : ''}</button>
  ))}</div></div>;
}
function OrderDetail({ o, onPay, onCancel }) {
  const idx = FLOW.indexOf(o.status);
  return (
    <section className="panel order-detail">
      <h3>订单 #{o.id} {o.pickup_no && <span className="pickup">取餐号 {o.pickup_no}</span>}</h3>
      <div className="timeline">{FLOW.map((s, i) => <span key={s} className={i <= idx ? 'done' : ''}>{STATUS[s]}</span>)}</div>
      {['cancelled', 'refunded'].includes(o.status) && <p className="warn">{STATUS[o.status]}{o.refunded ? ' · 模拟退款已原路返回' : ''}</p>}
      {o.items.map(i => <p key={i.id}>{i.name} ×{i.qty} <small>{i.size}·{i.ice}·{i.sugar}{i.toppings.length ? `·加${i.toppings.join('/')}` : ''}</small> <b>{money(i.unit_price * i.qty)}</b></p>)}
      <p>小计 {money(o.total)} · 优惠 -{money(o.discount)} · 实付 <b>{money(o.payable)}</b></p>
      {o.status === 'pending_payment' && <button className="primary" onClick={onPay}>模拟付款 {money(o.payable)}</button>}
      {['pending_payment', 'paid'].includes(o.status) && <button className="danger" onClick={onCancel}>取消订单{o.status === 'paid' ? '并模拟退款' : ''}</button>}
      {o.status === 'ready' && <p className="ready-tip">已制作完成，请凭取餐号 {o.pickup_no} 到柜台取餐</p>}
    </section>
  );
}
