// 自动化验收测试：启动临时服务跑完整流程
process.env.PORT = '3219';
process.env.DB_PATH = require('path').join(__dirname, 'test.db');
const fs = require('fs');
try { fs.unlinkSync(process.env.DB_PATH); } catch {}
const { app } = require('../server');
const server = app.listen(3219);
const B = 'http://localhost:3219';
let pass = 0, fail = 0; const results = [];
function check(name, cond, extra='') {
  if (cond) { pass++; results.push(`✅ ${name}`); }
  else { fail++; results.push(`❌ ${name} ${extra}`); }
  console.log(results[results.length-1]);
}
async function req(path, opt={}, token) {
  const r = await fetch(B+path, {...opt, headers:{'Content-Type':'application/json', ...(token?{Authorization:'Bearer '+token}:{}), ...(opt.headers||{})}});
  const j = await r.json().catch(()=>({}));
  return {status:r.status, ...j};
}
const post=(p,b,t)=>req(p,{method:'POST',body:JSON.stringify(b)},t);

(async()=>{
  try{
    // 首页数据
    const home = await req('/api/home');
    check('首页服务=10项', home.data.services.length===10, JSON.stringify(home.data.services.length));
    check('演示案例>=12', home.data.cases.length>=12);
    // 错误密码
    const bad = await post('/api/login',{username:'demo',password:'wrong-pass'});
    check('错误密码被拒绝(401)', bad.status===401);
    // 注册客户
    const uname='tester'+Date.now();
    const reg = await post('/api/register',{username:uname,password:'test123',nickname:'测试客户'});
    check('客户注册成功', reg.ok && reg.data.token);
    const cust = reg.data.token;
    const admin = (await post('/api/login',{username:'admin',password:'admin123'})).data.token;
    check('管理员登录成功', !!admin);
    // 报价
    const svc = home.data.services[0];
    const q = await post('/api/quote',{service_id:svc.id,package_name:'进阶版',pages:5,difficulty:'hard',days:3,revisions:4,extras:['source','seo']});
    check('自动报价有明细且总价>基础价', q.ok && q.data.lines.length>=5 && q.data.total>svc.base_price, JSON.stringify(q.data));
    const pdf = await fetch(B+'/api/quote/pdf',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({service_id:svc.id,pages:2})});
    check('报价单PDF导出页可生成', pdf.status===200 && (await pdf.text()).includes('报价单'));
    // 上传参考资料 + 上传失败（非法格式）
    const fd=new FormData(); fd.append('files', new Blob(['需求说明文本'],{type:'text/plain'}), '需求.txt');
    const up=await fetch(B+'/api/upload?kind=reference',{method:'POST',headers:{Authorization:'Bearer '+cust},body:fd});
    const upj=await up.json(); check('参考资料上传成功', upj.ok && upj.data[0].id);
    const fd2=new FormData(); fd2.append('files', new Blob(['x']), 'evil.exe');
    const up2=await fetch(B+'/api/upload?kind=reference',{method:'POST',headers:{Authorization:'Bearer '+cust},body:fd2});
    check('非法格式上传被拒绝(400)', up2.status===400);
    // 创建订单 + 重复提交幂等
    const orderBody={service_id:svc.id,package_name:'基础版',pages:3,difficulty:'standard',days:7,revisions:2,extras:[],requirement:'做一个品牌官网，含首页和产品页',file_ids:[upj.data[0].id],idempotency_key:'key-'+Date.now()};
    const o1=await post('/api/orders',orderBody,cust);
    check('创建订单成功(待确认)', o1.ok && o1.data.status==='待确认' && o1.data.files.length===1);
    const o2=await post('/api/orders',orderBody,cust);
    check('重复提交返回同一订单', o2.ok && o2.data.id===o1.data.id && o2.data.duplicate===true);
    const oid=o1.data.id;
    // 越权：另一客户看不到
    const other=(await post('/api/register',{username:'other'+Date.now(),password:'test123'})).data.token;
    const peek=await req('/api/orders/'+oid,{},other);
    check('越权查看他人订单被拒绝(403)', peek.status===403);
    const peekFile=await fetch(`${B}/api/files/${upj.data[0].id}/download`,{headers:{Authorization:'Bearer '+other}});
    check('越权下载他人文件被拒绝(403)', peekFile.status===403);
    // 异常状态跳转
    const jump=await post(`/api/orders/${oid}/status`,{status:'已完成'},admin);
    check('异常状态跳转被拒绝(400)', jump.status===400);
    // 客户不能自己确认接单
    const selfConfirm=await post(`/api/orders/${oid}/status`,{status:'已确认'},cust);
    check('客户不能冒充管理员确认(403)', selfConfirm.status===403);
    // 微信支付未配置不真实付款
    const wx=await post(`/api/orders/${oid}/pay`,{method:'wechat'},cust);
    check('微信支付未配置返回501不付款', wx.status===501);
    // 模拟支付
    const pay=await post(`/api/orders/${oid}/pay`,{method:'mock'},cust);
    check('模拟支付成功', pay.ok && pay.data.paid===1);
    // 管理员接单→制作→上传交付→待验收
    let r=await post(`/api/orders/${oid}/status`,{status:'已确认'},admin); check('管理员确认接单', r.data.status==='已确认');
    r=await post(`/api/orders/${oid}/status`,{status:'制作中'},admin); check('开始制作', r.data.status==='制作中');
    const fd3=new FormData(); fd3.append('files', new Blob(['交付成果'],{type:'text/plain'}), '交付说明.txt');
    const del=await fetch(`${B}/api/upload?kind=delivery&order_id=${oid}`,{method:'POST',headers:{Authorization:'Bearer '+admin},body:fd3});
    const delj=await del.json(); check('管理员上传交付文件', delj.ok);
    r=await post(`/api/orders/${oid}/status`,{status:'待验收'},admin); check('提交验收', r.data.status==='待验收');
    // 客户申请修改→意见→再验收→完成
    r=await post(`/api/orders/${oid}/status`,{status:'修改中'},cust); check('客户申请修改', r.data.status==='修改中');
    r=await post(`/api/orders/${oid}/feedback`,{content:'首页标题再大一点'},cust); check('提交修改意见', r.ok && r.data.feedback.length===1);
    r=await post(`/api/orders/${oid}/status`,{status:'待验收'},admin); check('修改后再次提交验收', r.data.status==='待验收');
    r=await post(`/api/orders/${oid}/status`,{status:'已完成'},cust); check('客户验收完成', r.data.status==='已完成');
    check('状态时间记录完整', r.data.events.length>=8, 'events='+r.data.events.length);
    // 客户下载交付文件
    const dl=await fetch(`${B}/api/files/${delj.data[0].id}/download`,{headers:{Authorization:'Bearer '+cust}});
    check('客户下载交付文件成功', dl.status===200 && (await dl.text()).includes('交付成果'));
    // 后台统计与权限
    const stats=await req('/api/admin/stats',{},admin);
    check('后台统计含订单/营业额/趋势/销量', stats.ok && stats.data.order_count>=1 && stats.data.simulated_revenue>0 && Array.isArray(stats.data.trend));
    const statsDeny=await req('/api/admin/stats',{},cust);
    check('普通客户不能进后台(403)', statsDeny.status===403);
    // 后台改价后报价生效
    const oldPrice=svc.base_price;
    await req('/api/admin/services/'+svc.id,{method:'PUT',body:JSON.stringify({base_price:oldPrice+1000,per_page_price:svc.per_page_price,active:1})},admin);
    const q2=await post('/api/quote',{service_id:svc.id,pages:1});
    check('后台改价后报价立即生效', q2.data.total===oldPrice+1000, JSON.stringify(q2.data.total));
    await req('/api/admin/services/'+svc.id,{method:'PUT',body:JSON.stringify({base_price:oldPrice,per_page_price:svc.per_page_price,active:1})},admin);
  }catch(e){ check('测试运行异常: '+e.message,false); }
  console.log(`\n结果: ${pass} 通过, ${fail} 失败`);
  fs.writeFileSync(require('path').join(__dirname,'last-run.json'),JSON.stringify({pass,fail,results,at:new Date().toISOString()},null,2));
  server.close(); process.exit(fail?1:0);
})();
