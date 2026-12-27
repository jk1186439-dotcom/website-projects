// 极光数字工作室 — 后端 (Node.js + Express + SQLite)
const express = require('express');
const bcrypt = require('bcryptjs');
const multer = require('multer');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');

const ROOT = __dirname;
const PORT = process.env.PORT || 3210;
const DB_PATH = process.env.DB_PATH || path.join(ROOT, 'aurora.db');
const UPLOAD_DIR = path.join(ROOT, 'uploads');
const DELIVERY_DIR = path.join(ROOT, 'deliveries');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });
fs.mkdirSync(DELIVERY_DIR, { recursive: true });

const db = new DatabaseSync(DB_PATH);
db.exec(`
CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT, username TEXT UNIQUE NOT NULL, password_hash TEXT NOT NULL, role TEXT NOT NULL DEFAULT 'customer', nickname TEXT, contact TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY, user_id INTEGER NOT NULL, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS services(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, icon TEXT, summary TEXT, detail TEXT, base_price REAL NOT NULL, per_page_price REAL DEFAULT 0, packages TEXT, active INTEGER DEFAULT 1, sort INTEGER DEFAULT 0);
CREATE TABLE IF NOT EXISTS cases(id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT NOT NULL, category TEXT, cover_gradient TEXT, intro TEXT, thinking TEXT, cycle TEXT, preview TEXT, demo INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS promotions(id INTEGER PRIMARY KEY AUTOINCREMENT, title TEXT, content TEXT, active INTEGER DEFAULT 1);
CREATE TABLE IF NOT EXISTS contents(key TEXT PRIMARY KEY, value TEXT);
CREATE TABLE IF NOT EXISTS orders(id INTEGER PRIMARY KEY AUTOINCREMENT, order_no TEXT UNIQUE NOT NULL, user_id INTEGER NOT NULL, service_id INTEGER NOT NULL, package_name TEXT, pages INTEGER DEFAULT 1, difficulty TEXT DEFAULT 'standard', days INTEGER DEFAULT 7, revisions INTEGER DEFAULT 2, extras TEXT DEFAULT '[]', requirement TEXT, quote_detail TEXT, total REAL NOT NULL, status TEXT NOT NULL DEFAULT '待确认', paid INTEGER DEFAULT 0, pay_method TEXT, idempotency_key TEXT UNIQUE, created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS order_events(id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL, status TEXT, note TEXT, actor TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS files(id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER, user_id INTEGER, kind TEXT, original_name TEXT, stored_name TEXT, size INTEGER, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS feedback(id INTEGER PRIMARY KEY AUTOINCREMENT, order_id INTEGER NOT NULL, user_id INTEGER, content TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
`);

// ---------- 种子数据 ----------
function seed() {
  const svc = [
    ['网站定制开发','🌐','企业官网、个人站、活动落地页，从设计到上线一站完成。',2999,500],
    ['H5 互动网页制作','📱','邀请函、抽奖、答题、产品展示，适合微信内传播。',1299,300],
    ['PPT 设计','📊','汇报、路演、答辩课件，结构梳理与视觉统一。',599,80],
    ['海报设计','🎨','活动海报、社媒配图、宣传单页，快速出稿。',299,120],
    ['图片处理','🖼️','修图、抠图、批量调色、电商主图优化。',99,30],
    ['短视频剪辑','🎬','口播、探店、产品视频，字幕包装与节奏剪辑。',399,200],
    ['原创文案创作','✍️','品牌文案、推文、脚本、商品详情页文案。',299,150],
    ['数据可视化','📈','报表大屏、图表设计、数据故事页面。',1499,400],
    ['个人作品集制作','💼','设计师、学生、求职者的在线作品集网站。',999,250],
    ['AI 工作流程搭建','🤖','把重复工作交给 AI：提示词、自动化流程与工具组合。',1999,600],
  ];
  if (!db.prepare('SELECT COUNT(*) c FROM services').get().c) {
    const ins = db.prepare('INSERT INTO services(name,icon,summary,detail,base_price,per_page_price,packages,sort) VALUES(?,?,?,?,?,?,?,?)');
    svc.forEach((s,i)=>ins.run(s[0],s[1],s[2],s[2]+' 包含需求沟通、初稿、修改与最终交付，交付文件归客户所有。',s[3],s[4],
      JSON.stringify([{name:'基础版',factor:1,desc:'核心功能，标准交付'},{name:'进阶版',factor:1.6,desc:'更精细的设计与更多内容'},{name:'旗舰版',factor:2.5,desc:'全案定制，优先排期'}]),i));
  }
  const cases = [
    ['咖啡品牌官网','网站定制','linear-gradient(135deg,#111,#5b4b8a)','为独立咖啡品牌设计的黑白极简官网，突出菜单与门店故事。','先梳理品牌关键词，再用大字排版建立记忆点。','10 天'],
    ['婚礼电子邀请函','H5 互动','linear-gradient(135deg,#f6d5e0,#a18cd1)','可 RSVP 回复的 H5 邀请函，含地图与相册。','以新人照片为视觉中心，动效克制。','5 天'],
    ['毕业答辩 PPT','PPT 设计','linear-gradient(135deg,#0f2027,#2c5364)','28 页答辩课件，图表全部重绘。','先定逻辑线，再统一版式与配色。','4 天'],
    ['音乐节主视觉海报','海报设计','linear-gradient(135deg,#ff6a00,#ee0979)','系列海报与社媒延展图。','高对比撞色 + 大标题排版。','3 天'],
    ['电商主图精修','图片处理','linear-gradient(135deg,#11998e,#38ef7d)','60 张产品图统一背景与光影。','建立批处理预设保证一致性。','2 天'],
    ['探店短视频系列','短视频剪辑','linear-gradient(135deg,#232526,#414345)','9 条 45 秒探店视频，统一字幕包装。','前 3 秒钩子 + 节奏卡点。','7 天'],
    ['公众号推文策划','原创文案','linear-gradient(135deg,#3a1c71,#d76d77)','4 篇品牌故事推文。','真实细节开场，结尾留互动问题。','6 天'],
    ['销售数据大屏','数据可视化','linear-gradient(135deg,#000428,#004e92)','门店销售实时大屏演示版。','指标分层，异常自动高亮。','12 天'],
    ['插画师作品集','个人作品集','linear-gradient(135deg,#fceabb,#f8b500)','在线作品集 + 委托说明页。','作品大图优先，导航极简。','8 天'],
    ['客服 AI 工作流','AI 工作流程','linear-gradient(135deg,#141e30,#35577d)','常见问题自动回复与工单分类流程。','先整理知识库，再设计提示词与兜底。','9 天'],
    ['健身房活动页','H5 互动','linear-gradient(135deg,#134e5e,#71b280)','开业活动报名页，含名额进度。','紧迫感信息前置，表单一步完成。','4 天'],
    ['茶饮新品发布','海报设计','linear-gradient(135deg,#56ab2f,#a8e063)','新品海报与杯套设计。','清新绿色系 + 手写体标题。','3 天'],
  ];
  if (!db.prepare('SELECT COUNT(*) c FROM cases').get().c) {
    const ins = db.prepare('INSERT INTO cases(title,category,cover_gradient,intro,thinking,cycle,preview) VALUES(?,?,?,?,?,?,?)');
    cases.forEach(c=>ins.run(c[0],c[1],c[2],c[3],c[4],c[5],'演示预览：'+c[3]));
  }
  if (!db.prepare('SELECT COUNT(*) c FROM promotions').get().c)
    db.prepare('INSERT INTO promotions(title,content) VALUES(?,?)').run('新客首单 9 折','首次下单在需求中备注「首单」，确认订单时人工核减。');
  const contents = { hero_title:'把想法，做成作品。', hero_sub:'极光数字工作室为个人、大学生、创作者与小商家提供网站、设计、视频与 AI 工作流服务。先看报价，再决定。', contact:'微信 / 邮箱见下单后订单页（演示站）' };
  for (const [k,v] of Object.entries(contents))
    db.prepare('INSERT OR IGNORE INTO contents(key,value) VALUES(?,?)').run(k,v);
  const mkUser = (u,p,role,nick) => {
    if (!db.prepare('SELECT id FROM users WHERE username=?').get(u))
      db.prepare('INSERT INTO users(username,password_hash,role,nickname) VALUES(?,?,?,?)').run(u,bcrypt.hashSync(p,10),role,nick);
  };
  mkUser('admin','admin123','admin','管理员');
  mkUser('demo','demo123','customer','演示客户');
}
seed();

// ---------- 工具 ----------
const app = express();
app.use(express.json({ limit:'2mb' }));
app.use(express.static(path.join(ROOT,'public')));
const ok = (res,data)=>res.json({ok:true,data});
const fail = (res,code,msg)=>res.status(code).json({ok:false,error:msg});
function auth(req,res,next){
  const t=(req.headers.authorization||'').replace('Bearer ','');
  const s=t&&db.prepare('SELECT user_id FROM sessions WHERE token=?').get(t);
  if(!s) return fail(res,401,'请先登录');
  req.user=db.prepare('SELECT id,username,role,nickname,contact FROM users WHERE id=?').get(s.user_id);
  next();
}
const adminOnly=(req,res,next)=>req.user.role==='admin'?next():fail(res,403,'需要管理员权限');
const now=()=>new Date().toISOString().slice(0,19).replace('T',' ');

// ---------- 报价 ----------
const DIFF={easy:{label:'简单',factor:0.9},standard:{label:'标准',factor:1},hard:{label:'复杂',factor:1.4},expert:{label:'高难度定制',factor:1.9}};
const EXTRAS={rush:'加急排期',source:'源文件交付',copywriting:'文案代写',seo:'基础 SEO',training:'使用培训',maintenance:'一个月维护'};
function calcQuote(service,opt){
  const pkgs=JSON.parse(service.packages||'[]');
  const pkg=pkgs.find(p=>p.name===opt.package_name)||pkgs[0]||{name:'基础版',factor:1};
  const pages=Math.max(1,Math.min(200,+opt.pages||1));
  const diff=DIFF[opt.difficulty]||DIFF.standard;
  const days=Math.max(1,Math.min(90,+opt.days||7));
  const revisions=Math.max(0,Math.min(10,+(opt.revisions??2)));
  const extras=(opt.extras||[]).filter(e=>EXTRAS[e]);
  const lines=[];
  let base=service.base_price*pkg.factor;
  lines.push({item:`${service.name} · ${pkg.name}基础价`,calc:`¥${service.base_price} × ${pkg.factor}`,amount:round(base)});
  let pageFee=(pages-1)*(service.per_page_price||0);
  if(pageFee>0) lines.push({item:`额外页面/内容 ${pages-1} 个`,calc:`${pages-1} × ¥${service.per_page_price}`,amount:round(pageFee)});
  let sub=base+pageFee;
  let diffFee=sub*(diff.factor-1);
  if(diffFee!==0) lines.push({item:`设计难度：${diff.label}`,calc:`小计 × ${diff.factor}`,amount:round(diffFee)});
  sub+=diffFee;
  let rushFee=0;
  if(days<=3){rushFee=sub*0.3;lines.push({item:'加急交付（3 天内）',calc:'小计 × 30%',amount:round(rushFee)});}
  else if(days<=5){rushFee=sub*0.15;lines.push({item:'较快交付（5 天内）',calc:'小计 × 15%',amount:round(rushFee)});}
  sub+=rushFee;
  let revFee=Math.max(0,revisions-2)*100;
  if(revFee>0) lines.push({item:`额外修改 ${revisions-2} 次（前 2 次免费）`,calc:`${revisions-2} × ¥100`,amount:revFee});
  sub+=revFee;
  const extraPrice={rush:300,source:200,copywriting:300,seo:400,training:300,maintenance:500};
  extras.forEach(e=>{lines.push({item:'附加功能：'+EXTRAS[e],calc:'固定价',amount:extraPrice[e]});sub+=extraPrice[e];});
  return {lines,total:round(sub),package_name:pkg.name,pages,difficulty:opt.difficulty||'standard',days,revisions,extras};
}
const round=n=>Math.round(n*100)/100;

// ---------- 公开接口 ----------
app.get('/api/home',(req,res)=>ok(res,{
  services:db.prepare('SELECT * FROM services WHERE active=1 ORDER BY sort').all().map(s=>({...s,packages:JSON.parse(s.packages||'[]')})),
  cases:db.prepare('SELECT * FROM cases ORDER BY id').all(),
  promotions:db.prepare('SELECT * FROM promotions WHERE active=1').all(),
  contents:Object.fromEntries(db.prepare('SELECT * FROM contents').all().map(r=>[r.key,r.value])),
}));
app.post('/api/quote',(req,res)=>{
  const s=db.prepare('SELECT * FROM services WHERE id=? AND active=1').get(req.body.service_id);
  if(!s) return fail(res,404,'服务不存在');
  ok(res,calcQuote(s,req.body));
});
app.post('/api/quote/pdf',(req,res)=>{
  const s=db.prepare('SELECT * FROM services WHERE id=?').get(req.body.service_id);
  if(!s) return fail(res,404,'服务不存在');
  const q=calcQuote(s,req.body);
  const rows=q.lines.map(l=>`<tr><td>${esc(l.item)}</td><td>${esc(l.calc)}</td><td style="text-align:right">¥${l.amount}</td></tr>`).join('');
  res.setHeader('Content-Type','text/html; charset=utf-8');
  res.send(`<!doctype html><html lang="zh"><head><meta charset="utf-8"><title>极光数字工作室报价单</title><style>body{font-family:sans-serif;max-width:720px;margin:40px auto;color:#111}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ddd;padding:10px}h1{font-size:22px}.total{font-size:20px;font-weight:700;text-align:right;margin-top:16px}@media print{button{display:none}}</style></head><body><h1>极光数字工作室 · 报价单</h1><p>服务：${esc(s.name)}（${esc(q.package_name)}）｜页面/内容：${q.pages}｜周期：${q.days} 天｜修改：${q.revisions} 次</p><p>生成时间：${now()}。本报价为预计价格，最终以确认订单为准。</p><table><tr><th align="left">项目</th><th align="left">计算方式</th><th align="right">金额</th></tr>${rows}</table><div class="total">预计总价 ¥${q.total}</div><p><button onclick="window.print()">打印 / 保存为 PDF</button></p><script>window.onload=()=>setTimeout(()=>window.print(),300)</script></body></html>`);
});
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

// ---------- 认证 ----------
app.post('/api/register',(req,res)=>{
  const {username,password,nickname,contact}=req.body||{};
  if(!username||!password||password.length<6) return fail(res,400,'用户名必填，密码至少 6 位');
  if(db.prepare('SELECT id FROM users WHERE username=?').get(username)) return fail(res,409,'用户名已存在');
  const r=db.prepare('INSERT INTO users(username,password_hash,nickname,contact) VALUES(?,?,?,?)')
    .run(username,bcrypt.hashSync(password,10),nickname||username,contact||'');
  ok(res,issueToken(Number(r.lastInsertRowid)));
});
app.post('/api/login',(req,res)=>{
  const u=db.prepare('SELECT * FROM users WHERE username=?').get(req.body.username||'');
  if(!u||!bcrypt.compareSync(req.body.password||'',u.password_hash)) return fail(res,401,'用户名或密码错误');
  ok(res,issueToken(u.id));
});
function issueToken(uid){
  const token=crypto.randomBytes(24).toString('hex');
  db.prepare('INSERT INTO sessions(token,user_id) VALUES(?,?)').run(token,uid);
  const user=db.prepare('SELECT id,username,role,nickname,contact FROM users WHERE id=?').get(uid);
  return {token,user};
}
app.get('/api/me',auth,(req,res)=>ok(res,req.user));

// ---------- 上传 ----------
const upload=multer({storage:multer.diskStorage({
  destination:(req,file,cb)=>cb(null,req.query.kind==='delivery'?DELIVERY_DIR:UPLOAD_DIR),
  filename:(req,file,cb)=>cb(null,Date.now()+'-'+crypto.randomBytes(6).toString('hex')+path.extname(file.originalname).slice(0,10))
}),limits:{fileSize:20*1024*1024,files:5},
fileFilter:(req,file,cb)=>{
  const allowed=/\.(png|jpe?g|gif|webp|pdf|zip|txt|md|docx?|pptx?|xlsx?|mp4|mov)$/i;
  allowed.test(file.originalname)?cb(null,true):cb(new Error('不支持的文件格式'));
}});
function handleUpload(req,res){
  upload.array('files',5)(req,res,err=>{
    if(err) return fail(res,400,'上传失败：'+err.message);
    if(!req.files||!req.files.length) return fail(res,400,'没有收到文件');
    const kind=req.query.kind||'reference';
    const orderId=req.query.order_id?+req.query.order_id:null;
    if(orderId){
      const o=db.prepare('SELECT * FROM orders WHERE id=?').get(orderId);
      if(!o) return fail(res,404,'订单不存在');
      if(req.user.role!=='admin'&&o.user_id!==req.user.id) return fail(res,403,'无权操作该订单');
      if(kind==='delivery'&&req.user.role!=='admin') return fail(res,403,'只有管理员可上传交付文件');
    }
    const out=req.files.map(f=>{
      const r=db.prepare('INSERT INTO files(order_id,user_id,kind,original_name,stored_name,size) VALUES(?,?,?,?,?,?)')
        .run(orderId,req.user.id,kind,f.originalname,f.filename,f.size);
      return {id:Number(r.lastInsertRowid),name:f.originalname,size:f.size,kind};
    });
    if(orderId&&kind==='delivery') addEvent(orderId,null,'管理员上传了交付文件：'+out.map(f=>f.name).join('、'),'admin');
    ok(res,out);
  });
}
app.post('/api/upload',auth,handleUpload);
app.get('/api/files/:id/download',auth,(req,res)=>{
  const f=db.prepare('SELECT * FROM files WHERE id=?').get(req.params.id);
  if(!f) return fail(res,404,'文件不存在');
  if(req.user.role!=='admin'){
    const o=f.order_id&&db.prepare('SELECT user_id FROM orders WHERE id=?').get(f.order_id);
    if(f.user_id!==req.user.id&&(!o||o.user_id!==req.user.id)) return fail(res,403,'无权下载该文件');
  }
  const dir=f.kind==='delivery'?DELIVERY_DIR:UPLOAD_DIR;
  const p=path.join(dir,f.stored_name);
  if(!fs.existsSync(p)) return fail(res,404,'文件已丢失');
  res.download(p,f.original_name);
});

// ---------- 订单 ----------
function addEvent(orderId,status,note,actor){
  db.prepare('INSERT INTO order_events(order_id,status,note,actor) VALUES(?,?,?,?)').run(orderId,status,note,actor);
}
app.post('/api/orders',auth,(req,res)=>{
  const b=req.body||{};
  if(b.idempotency_key){
    const exist=db.prepare('SELECT * FROM orders WHERE idempotency_key=? AND user_id=?').get(b.idempotency_key,req.user.id);
    if(exist) return ok(res,{...exist,duplicate:true});
  }
  const s=db.prepare('SELECT * FROM services WHERE id=? AND active=1').get(b.service_id);
  if(!s) return fail(res,404,'服务不存在');
  if(!b.requirement||String(b.requirement).trim().length<5) return fail(res,400,'请填写需求说明（至少 5 个字）');
  const q=calcQuote(s,b);
  const orderNo='AG'+Date.now().toString(36).toUpperCase()+crypto.randomBytes(2).toString('hex').toUpperCase();
  const r=db.prepare(`INSERT INTO orders(order_no,user_id,service_id,package_name,pages,difficulty,days,revisions,extras,requirement,quote_detail,total,idempotency_key)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(orderNo,req.user.id,s.id,q.package_name,q.pages,q.difficulty,q.days,q.revisions,JSON.stringify(q.extras),b.requirement,JSON.stringify(q),q.total,b.idempotency_key||null);
  const id=Number(r.lastInsertRowid);
  // 绑定先前上传的参考资料
  (b.file_ids||[]).forEach(fid=>db.prepare('UPDATE files SET order_id=? WHERE id=? AND user_id=?').run(id,fid,req.user.id));
  addEvent(id,'待确认','客户提交订单，等待确认',req.user.username);
  ok(res,getOrder(id));
});
function getOrder(id){
  const o=db.prepare(`SELECT o.*,s.name service_name,u.username,u.nickname FROM orders o JOIN services s ON s.id=o.service_id JOIN users u ON u.id=o.user_id WHERE o.id=?`).get(id);
  if(!o) return null;
  o.quote=JSON.parse(o.quote_detail||'{}'); o.extras=JSON.parse(o.extras||'[]');
  o.events=db.prepare('SELECT * FROM order_events WHERE order_id=? ORDER BY id').all(id);
  o.files=db.prepare('SELECT id,kind,original_name,size,created_at FROM files WHERE order_id=? ORDER BY id').all(id);
  o.feedback=db.prepare('SELECT * FROM feedback WHERE order_id=? ORDER BY id').all(id);
  return o;
}
app.get('/api/orders',auth,(req,res)=>{
  const rows=req.user.role==='admin'
    ?db.prepare(`SELECT o.*,s.name service_name,u.username FROM orders o JOIN services s ON s.id=o.service_id JOIN users u ON u.id=o.user_id ORDER BY o.id DESC`).all()
    :db.prepare(`SELECT o.*,s.name service_name,u.username FROM orders o JOIN services s ON s.id=o.service_id JOIN users u ON u.id=o.user_id WHERE o.user_id=? ORDER BY o.id DESC`).all(req.user.id);
  ok(res,rows);
});
app.get('/api/orders/:id',auth,(req,res)=>{
  const o=getOrder(+req.params.id);
  if(!o) return fail(res,404,'订单不存在');
  if(req.user.role!=='admin'&&o.user_id!==req.user.id) return fail(res,403,'无权查看该订单');
  ok(res,o);
});
const TRANSITIONS={'待确认':['已确认','已取消'],'已确认':['制作中','已取消'],'制作中':['待验收','已取消'],'待验收':['修改中','已完成'],'修改中':['待验收','已取消'],'已完成':[],'已取消':[]};
app.post('/api/orders/:id/status',auth,(req,res)=>{
  const o=db.prepare('SELECT * FROM orders WHERE id=?').get(req.params.id);
  if(!o) return fail(res,404,'订单不存在');
  const target=req.body.status;
  const isOwner=o.user_id===req.user.id, isAdmin=req.user.role==='admin';
  if(!isOwner&&!isAdmin) return fail(res,403,'无权操作该订单');
  if(!(TRANSITIONS[o.status]||[]).includes(target)) return fail(res,400,`状态不能从「${o.status}」变为「${target}」`);
  // 权限分工：确认/制作/待验收由管理员；验收完成/申请修改由客户；取消双方均可（未完成时）
  if(['已确认','制作中','待验收'].includes(target)&&!isAdmin) return fail(res,403,'该操作由管理员执行');
  if(['已完成','修改中'].includes(target)&&!isOwner&&!isAdmin) return fail(res,403,'该操作由客户执行');
  if(target==='已完成'&&!o.paid) return fail(res,400,'订单尚未付款，不能完成');
  db.prepare('UPDATE orders SET status=?,updated_at=? WHERE id=?').run(target,now(),o.id);
  addEvent(o.id,target,req.body.note||`状态更新为${target}`,req.user.username);
  ok(res,getOrder(o.id));
});
app.post('/api/orders/:id/feedback',auth,(req,res)=>{
  const o=db.prepare('SELECT * FROM orders WHERE id=?').get(req.params.id);
  if(!o) return fail(res,404,'订单不存在');
  if(req.user.role!=='admin'&&o.user_id!==req.user.id) return fail(res,403,'无权操作该订单');
  if(!req.body.content) return fail(res,400,'请填写修改意见');
  db.prepare('INSERT INTO feedback(order_id,user_id,content) VALUES(?,?,?)').run(o.id,req.user.id,req.body.content);
  addEvent(o.id,null,'提交修改意见：'+req.body.content,req.user.username);
  ok(res,getOrder(o.id));
});
// 模拟支付 + 微信/支付宝接口预留
app.post('/api/orders/:id/pay',auth,(req,res)=>{
  const o=db.prepare('SELECT * FROM orders WHERE id=?').get(req.params.id);
  if(!o) return fail(res,404,'订单不存在');
  if(o.user_id!==req.user.id) return fail(res,403,'只能支付自己的订单');
  if(o.paid) return ok(res,{...getOrder(o.id),already_paid:true});
  if(o.status==='已取消') return fail(res,400,'已取消订单不能支付');
  const method=req.body.method||'mock';
  if(method==='wechat'||method==='alipay')
    return fail(res,501,(method==='wechat'?'微信支付':'支付宝')+'尚未配置商户信息，接口已预留，未发起真实付款');
  db.prepare('UPDATE orders SET paid=1,pay_method=?,updated_at=? WHERE id=?').run('模拟支付',now(),o.id);
  addEvent(o.id,null,`模拟支付成功 ¥${o.total}`,req.user.username);
  ok(res,getOrder(o.id));
});
app.post('/api/pay/wechat/create',auth,(req,res)=>fail(res,501,'微信支付接口已预留：需配置 WECHAT_MCH_ID / 证书后启用'));
app.post('/api/pay/alipay/create',auth,(req,res)=>fail(res,501,'支付宝接口已预留：需配置 ALIPAY_APP_ID / 私钥后启用'));

// ---------- 管理后台 ----------
app.get('/api/admin/stats',auth,adminOnly,(req,res)=>{
  const total=db.prepare('SELECT COUNT(*) c,COALESCE(SUM(total),0) s FROM orders').get();
  const paid=db.prepare('SELECT COALESCE(SUM(total),0) s FROM orders WHERE paid=1').get();
  const pending=db.prepare("SELECT COUNT(*) c FROM orders WHERE status IN ('待确认','已确认','制作中','修改中')").get();
  const byService=db.prepare('SELECT s.name,COUNT(*) c,COALESCE(SUM(o.total),0) s FROM orders o JOIN services s ON s.id=o.service_id GROUP BY s.name ORDER BY c DESC').all();
  const trend=db.prepare("SELECT date(created_at) d,COUNT(*) c,COALESCE(SUM(total),0) s FROM orders GROUP BY d ORDER BY d DESC LIMIT 14").all().reverse();
  const byStatus=db.prepare('SELECT status,COUNT(*) c FROM orders GROUP BY status').all();
  ok(res,{order_count:total.c,simulated_revenue:paid.s,pending:pending.c,by_service:byService,trend,by_status:byStatus,
    customers:db.prepare("SELECT COUNT(*) c FROM users WHERE role='customer'").get().c});
});
app.get('/api/admin/users',auth,adminOnly,(req,res)=>
  ok(res,db.prepare('SELECT id,username,role,nickname,contact,created_at FROM users ORDER BY id').all()));
app.put('/api/admin/services/:id',auth,adminOnly,(req,res)=>{
  const s=db.prepare('SELECT * FROM services WHERE id=?').get(req.params.id);
  if(!s) return fail(res,404,'服务不存在');
  const b=req.body;
  db.prepare('UPDATE services SET name=?,summary=?,base_price=?,per_page_price=?,active=? WHERE id=?')
    .run(b.name??s.name,b.summary??s.summary,+b.base_price||s.base_price,+b.per_page_price||0,b.active??s.active,s.id);
  ok(res,db.prepare('SELECT * FROM services WHERE id=?').get(s.id));
});
app.post('/api/admin/services',auth,adminOnly,(req,res)=>{
  const b=req.body; if(!b.name||!b.base_price) return fail(res,400,'名称与基础价必填');
  const r=db.prepare('INSERT INTO services(name,icon,summary,detail,base_price,per_page_price,packages,sort) VALUES(?,?,?,?,?,?,?,99)')
    .run(b.name,b.icon||'✨',b.summary||'',b.summary||'',+b.base_price,+b.per_page_price||0,JSON.stringify([{name:'基础版',factor:1,desc:'标准交付'}]));
  ok(res,{id:Number(r.lastInsertRowid)});
});
app.post('/api/admin/cases',auth,adminOnly,(req,res)=>{
  const b=req.body; if(!b.title) return fail(res,400,'标题必填');
  const r=db.prepare('INSERT INTO cases(title,category,cover_gradient,intro,thinking,cycle,preview) VALUES(?,?,?,?,?,?,?)')
    .run(b.title,b.category||'演示案例',b.cover_gradient||'linear-gradient(135deg,#111,#5b4b8a)',b.intro||'',b.thinking||'',b.cycle||'',b.preview||b.intro||'');
  ok(res,{id:Number(r.lastInsertRowid)});
});
app.delete('/api/admin/cases/:id',auth,adminOnly,(req,res)=>{db.prepare('DELETE FROM cases WHERE id=?').run(req.params.id);ok(res,{deleted:true});});
app.post('/api/admin/promotions',auth,adminOnly,(req,res)=>{
  const r=db.prepare('INSERT INTO promotions(title,content) VALUES(?,?)').run(req.body.title||'',req.body.content||'');
  ok(res,{id:Number(r.lastInsertRowid)});
});
app.delete('/api/admin/promotions/:id',auth,adminOnly,(req,res)=>{db.prepare('DELETE FROM promotions WHERE id=?').run(req.params.id);ok(res,{deleted:true});});
app.put('/api/admin/contents',auth,adminOnly,(req,res)=>{
  for(const [k,v] of Object.entries(req.body||{}))
    db.prepare('INSERT INTO contents(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(k,String(v));
  ok(res,{saved:true});
});
app.use('/api',(req,res)=>fail(res,404,'接口不存在'));
app.use((err,req,res,next)=>fail(res,500,'服务器错误：'+err.message));

if(require.main===module) app.listen(PORT,()=>console.log(`极光数字工作室已启动 http://localhost:${PORT}`));
module.exports={app,db,calcQuote};
