const express = require('express');
const crypto = require('crypto');
const path = require('path');
const fs = require('fs');
const { db, verifyPassword, CATEGORIES } = require('./db');

const app = express();
app.use(express.json({ limit: '1mb' }));
const SECRET = process.env.TEA_SECRET || 'tea-store-demo-secret';
const SIZES = { '中杯': 0, '大杯': 3, '超大杯': 6 };
const ICES = ['正常冰', '少冰', '去冰', '热饮'];
const SUGARS = ['全糖', '七分糖', '五分糖', '三分糖', '无糖'];
const TOPPINGS = { '珍珠': 2, '椰果': 2, '布丁': 3, '奶盖': 4, '芋圆': 3, '茶冻': 2 };
const STATUSES = ['pending_payment','paid','accepted','making','ready','picked','cancelled','refunded'];

function sign(user) {
  const payload = Buffer.from(JSON.stringify({ id: user.id, username: user.username, role: user.role, exp: Date.now() + 864e5 })).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}
function auth(req, res, next) {
  const t = (req.headers.authorization || '').replace('Bearer ', '');
  try {
    const [payload, sig] = t.split('.');
    if (crypto.createHmac('sha256', SECRET).update(payload).digest('base64url') !== sig) throw 0;
    const u = JSON.parse(Buffer.from(payload, 'base64url').toString());
    if (u.exp < Date.now()) throw 0;
    req.user = u; next();
  } catch { res.status(401).json({ error: '请先登录' }); }
}
function merchant(req, res, next) { auth(req, res, () => req.user.role === 'merchant' ? next() : res.status(403).json({ error: '需要商家权限' })); }
const now = () => new Date().toISOString();
const round = n => Math.round(n * 100) / 100;

function orderFull(id) {
  const o = db.prepare('SELECT * FROM orders WHERE id=?').get(id);
  if (!o) return null;
  o.items = db.prepare('SELECT * FROM order_items WHERE order_id=?').all(id)
    .map(i => ({ ...i, toppings: JSON.parse(i.toppings || '[]') }));
  return o;
}

app.get('/api/meta', (req, res) => res.json({ categories: CATEGORIES, sizes: SIZES, ices: ICES, sugars: SUGARS, toppings: TOPPINGS }));
app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  const u = db.prepare('SELECT * FROM users WHERE username=?').get(username || '');
  if (!u || !verifyPassword(password || '', u.password)) return res.status(401).json({ error: '账号或密码错误' });
  res.json({ token: sign(u), user: { username: u.username, role: u.role, nickname: u.nickname } });
});

app.get('/api/products', (req, res) => {
  const { search = '', category = '' } = req.query;
  let rows = db.prepare('SELECT * FROM products WHERE on_sale=1 ORDER BY sales DESC, id').all();
  if (category && category !== '全部') rows = rows.filter(r => r.category === category);
  if (search) rows = rows.filter(r => (r.name + r.description + r.category).includes(search));
  res.json(rows);
});
app.get('/api/products/:id', (req, res) => {
  const p = db.prepare('SELECT * FROM products WHERE id=?').get(req.params.id);
  p ? res.json(p) : res.status(404).json({ error: '商品不存在' });
});
app.get('/api/coupons', (req, res) => res.json(db.prepare('SELECT * FROM coupons WHERE active=1').all()));

// Create order: server recalculates, checks stock/coupon, idempotent by clientToken
app.post('/api/orders', (req, res) => {
  const { items, couponCode, clientToken, customerName, phone, note } = req.body || {};
  if (!clientToken) return res.status(400).json({ error: '缺少防重复提交令牌' });
  const existing = db.prepare('SELECT id FROM orders WHERE client_token=?').get(clientToken);
  if (existing) return res.json({ order: orderFull(existing.id), duplicated: true });
  if (!Array.isArray(items) || !items.length) return res.status(400).json({ error: '购物车为空' });
  try {
    const result = db.transaction ? null : null;
    db.exec('BEGIN');
    let total = 0; const lines = [];
    for (const it of items) {
      const p = db.prepare('SELECT * FROM products WHERE id=? AND on_sale=1').get(it.productId);
      if (!p) throw new Error('商品不存在或已下架');
      const qty = Math.max(1, Math.min(20, parseInt(it.qty) || 1));
      if (p.stock < qty) throw new Error(`「${p.name}」库存不足（剩 ${p.stock}）`);
      if (!(it.size in SIZES)) throw new Error('杯型不正确');
      if (!ICES.includes(it.ice)) throw new Error('冰量不正确');
      if (!SUGARS.includes(it.sugar)) throw new Error('甜度不正确');
      const tops = Array.isArray(it.toppings) ? it.toppings.filter(t => t in TOPPINGS) : [];
      const unit = round(p.price + SIZES[it.size] + tops.reduce((s, t) => s + TOPPINGS[t], 0));
      total = round(total + unit * qty);
      lines.push({ p, qty, unit, tops, size: it.size, ice: it.ice, sugar: it.sugar, note: it.note || '' });
    }
    let discount = 0, coupon = null;
    if (couponCode) {
      coupon = db.prepare('SELECT * FROM coupons WHERE code=? AND active=1').get(couponCode);
      if (!coupon) throw new Error('优惠券不存在或已失效');
      if (total < coupon.min_spend) throw new Error(`优惠券需满 ¥${coupon.min_spend} 使用`);
      discount = coupon.type === 'fixed' ? coupon.value : round(total * (1 - coupon.value));
      discount = Math.min(discount, total);
    }
    const payable = round(total - discount);
    const info = db.prepare(`INSERT INTO orders(customer_name,phone,status,total,discount,payable,coupon_code,client_token,note,created_at)
      VALUES(?,?,?,?,?,?,?,?,?,?)`).run(customerName || '顾客', phone || '', 'pending_payment', total, discount, payable, couponCode || '', clientToken, note || '', now());
    const oid = Number(info.lastInsertRowid);
    const insItem = db.prepare('INSERT INTO order_items(order_id,product_id,name,size,ice,sugar,toppings,unit_price,qty,note) VALUES(?,?,?,?,?,?,?,?,?,?)');
    const decStock = db.prepare('UPDATE products SET stock=stock-?, sales=sales+? WHERE id=?');
    for (const l of lines) { insItem.run(oid, l.p.id, l.p.name, l.size, l.ice, l.sugar, JSON.stringify(l.tops), l.unit, l.qty, l.note); decStock.run(l.qty, l.qty, l.p.id); }
    db.exec('COMMIT');
    res.status(201).json({ order: orderFull(oid) });
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch {}
    res.status(400).json({ error: e.message });
  }
});

app.get('/api/orders', (req, res) => {
  const ids = String(req.query.ids || '').split(',').map(Number).filter(Boolean);
  if (ids.length) return res.json(ids.map(orderFull).filter(Boolean));
  res.json(db.prepare('SELECT id FROM orders ORDER BY id DESC LIMIT 50').all().map(r => orderFull(r.id)));
});
app.get('/api/orders/:id', (req, res) => {
  const o = orderFull(req.params.id);
  o ? res.json(o) : res.status(404).json({ error: '订单不存在' });
});

function transition(o, to, byMerchant) {
  const flow = { pending_payment: ['paid', 'cancelled'], paid: ['accepted', 'cancelled', 'refunded'], accepted: ['making', 'refunded'], making: ['ready'], ready: ['picked'], picked: [], cancelled: [], refunded: [] };
  if (!flow[o.status]?.includes(to)) throw new Error(`状态 ${o.status} 不能变为 ${to}`);
  if (!byMerchant && !['paid', 'cancelled', 'refunded'].includes(to)) throw new Error('顾客只能付款或取消');
  let pickup = o.pickup_no;
  if (to === 'paid' && !pickup) {
    const today = new Date(); const prefix = 'A';
    const cnt = db.prepare("SELECT COUNT(*) c FROM orders WHERE pickup_no IS NOT NULL AND date(created_at)=date('now','localtime')").get().c;
    pickup = prefix + String(cnt + 1).padStart(3, '0');
  }
  db.prepare('UPDATE orders SET status=?, pickup_no=?, paid_at=CASE WHEN ?=\'paid\' THEN ? ELSE paid_at END, refunded=CASE WHEN ? IN (\'refunded\',\'cancelled\') AND paid_at IS NOT NULL THEN 1 ELSE refunded END WHERE id=?')
    .run(to, pickup, to, now(), to, o.id);
  if (['cancelled', 'refunded'].includes(to)) {
    for (const i of o.items) db.prepare('UPDATE products SET stock=stock+?, sales=MAX(0,sales-?) WHERE id=?').run(i.qty, i.qty, i.product_id);
  }
  return orderFull(o.id);
}
app.post('/api/orders/:id/pay', (req, res) => {
  const o = orderFull(req.params.id); if (!o) return res.status(404).json({ error: '订单不存在' });
  try { res.json({ order: transition(o, 'paid', false), message: '模拟付款成功（未接入真实支付）' }); }
  catch (e) { res.status(400).json({ error: e.message }); }
});
app.post('/api/orders/:id/cancel', (req, res) => {
  const o = orderFull(req.params.id); if (!o) return res.status(404).json({ error: '订单不存在' });
  try {
    const to = o.status === 'paid' ? 'refunded' : 'cancelled';
    res.json({ order: transition(o, to, false), message: to === 'refunded' ? '已取消并模拟退款' : '订单已取消' });
  } catch (e) { res.status(400).json({ error: e.message }); }
});

// Merchant
app.get('/api/admin/orders', merchant, (req, res) => {
  res.json(db.prepare('SELECT id FROM orders ORDER BY id DESC LIMIT 200').all().map(r => orderFull(r.id)));
});
app.post('/api/admin/orders/:id/status', merchant, (req, res) => {
  const o = orderFull(req.params.id); if (!o) return res.status(404).json({ error: '订单不存在' });
  try { res.json({ order: transition(o, req.body.status, true) }); }
  catch (e) { res.status(400).json({ error: e.message }); }
});
app.get('/api/board', (req, res) => {
  const rows = db.prepare("SELECT id FROM orders WHERE status IN ('paid','accepted','making','ready') ORDER BY created_at ASC").all();
  res.json(rows.map(r => orderFull(r.id)));
});
app.get('/api/admin/products', merchant, (req, res) => res.json(db.prepare('SELECT * FROM products ORDER BY id').all()));
app.post('/api/admin/products', merchant, (req, res) => {
  const b = req.body || {};
  if (!b.name || !(b.price > 0)) return res.status(400).json({ error: '名称和价格必填' });
  const info = db.prepare('INSERT INTO products(name,category,price,description,color,icon,stock,on_sale) VALUES(?,?,?,?,?,?,?,?)')
    .run(b.name, b.category || '奶茶', b.price, b.description || '', b.color || '#a8d08d', (b.name || '茶')[0], b.stock ?? 50, b.on_sale ?? 1);
  res.status(201).json(db.prepare('SELECT * FROM products WHERE id=?').get(Number(info.lastInsertRowid)));
});
app.put('/api/admin/products/:id', merchant, (req, res) => {
  const p = db.prepare('SELECT * FROM products WHERE id=?').get(req.params.id);
  if (!p) return res.status(404).json({ error: '商品不存在' });
  const b = { ...p, ...req.body };
  db.prepare('UPDATE products SET name=?,category=?,price=?,description=?,color=?,icon=?,stock=?,on_sale=? WHERE id=?')
    .run(b.name, b.category, b.price, b.description, b.color, b.icon, b.stock, b.on_sale, p.id);
  res.json(db.prepare('SELECT * FROM products WHERE id=?').get(p.id));
});
app.delete('/api/admin/products/:id', merchant, (req, res) => {
  db.prepare('UPDATE products SET on_sale=0 WHERE id=?').run(req.params.id);
  res.json({ ok: true, message: '已下架' });
});
app.get('/api/admin/coupons', merchant, (req, res) => res.json(db.prepare('SELECT * FROM coupons ORDER BY id').all()));
app.post('/api/admin/coupons', merchant, (req, res) => {
  const b = req.body || {};
  if (!b.code || !b.title) return res.status(400).json({ error: '券码和标题必填' });
  try {
    const info = db.prepare('INSERT INTO coupons(code,title,type,value,min_spend,active) VALUES(?,?,?,?,?,1)')
      .run(b.code.toUpperCase(), b.title, b.type || 'fixed', b.value || 0, b.min_spend || 0);
    res.status(201).json(db.prepare('SELECT * FROM coupons WHERE id=?').get(Number(info.lastInsertRowid)));
  } catch (e) { res.status(400).json({ error: '券码已存在' }); }
});
app.put('/api/admin/coupons/:id', merchant, (req, res) => {
  const c = db.prepare('SELECT * FROM coupons WHERE id=?').get(req.params.id);
  if (!c) return res.status(404).json({ error: '优惠券不存在' });
  const b = { ...c, ...req.body };
  db.prepare('UPDATE coupons SET title=?,type=?,value=?,min_spend=?,active=? WHERE id=?').run(b.title, b.type, b.value, b.min_spend, b.active, c.id);
  res.json(db.prepare('SELECT * FROM coupons WHERE id=?').get(c.id));
});
app.get('/api/admin/stats', merchant, (req, res) => {
  const paid = db.prepare("SELECT * FROM orders WHERE paid_at IS NOT NULL AND status NOT IN ('refunded','cancelled')").all();
  const today = new Date().toISOString().slice(0, 10);
  const todayOrders = paid.filter(o => (o.paid_at || '').slice(0, 10) === today);
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
    const list = paid.filter(o => (o.paid_at || '').slice(0, 10) === d);
    days.push({ date: d.slice(5), sales: round(list.reduce((s, o) => s + o.payable, 0)), orders: list.length });
  }
  const hot = db.prepare('SELECT name, sales FROM products ORDER BY sales DESC LIMIT 8').all();
  res.json({
    todaySales: round(todayOrders.reduce((s, o) => s + o.payable, 0)),
    todayOrders: todayOrders.length,
    totalSales: round(paid.reduce((s, o) => s + o.payable, 0)),
    totalOrders: paid.length,
    pending: db.prepare("SELECT COUNT(*) c FROM orders WHERE status IN ('paid','accepted','making')").get().c,
    trend: days, hot,
  });
});

const dist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(dist)) {
  app.use(express.static(dist));
  app.get('*', (req, res, next) => req.path.startsWith('/api') ? next() : res.sendFile(path.join(dist, 'index.html')));
}
const PORT = process.env.PORT || 4178;
if (require.main === module) app.listen(PORT, () => console.log(`一杯见面 http://localhost:${PORT}`));
module.exports = app;
