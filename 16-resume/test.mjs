import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
let pass=0,fail=0;
const ok=(name,cond)=>{cond?pass++:fail++;console.log((cond?'PASS':'FAIL')+' '+name);};
// 结构
for(const t of ['求职意向','电话','邮箱','所在地','个人网站','个人简介','工作经历','项目经历','教育经历','技能列表','证书与荣誉'])
  ok('含区块:'+t,html.includes(t));
ok('演示人物标注',html.includes('演示人物'));
ok('工作经历含公司/职位/时间',(html.match(/data-key="job\d/g)||[]).length>=6);
ok('项目经历含技术栈标签',(html.match(/proj\dt\d/g)||[]).length>=6);
// 模板与主色
ok('模板:双栏',html.includes('双栏经典')&&html.includes('data-tpl="double"'));
ok('模板:单栏',html.includes('单栏简洁')&&html.includes('[data-tpl="single"]'));
for(const c of ['blue','gray','green'])ok('主色:'+c,html.includes(`data-c="${c}"`));
ok('主色深蓝/深灰/墨绿文案',html.includes('深蓝')&&html.includes('深灰')&&html.includes('墨绿'));
// 编辑与保存
ok('编辑模式按钮',html.includes('editBtn')&&html.includes('contentEditable'));
ok('localStorage保存',html.includes("localStorage.setItem(LS")&&html.includes('resume16-v1'));
ok('刷新恢复文本',html.includes('state.texts[k]'));
ok('技能滑杆编辑',html.includes('type="range"')&&html.includes('data-range'));
ok('恢复示例',html.includes('resetBtn')&&html.includes('localStorage.removeItem'));
// 打印
ok('打印按钮window.print',html.includes('window.print()'));
ok('@page A4',html.includes('@page')&&html.includes('size:A4'));
ok('打印隐藏工具栏',html.includes('@media print')&&html.includes('.toolbar,.demo{display:none!important}'));
ok('打印隐藏演示标注',html.includes('.toolbar,.demo{display:none!important}'));
ok('打印区块不截断',html.includes('break-inside:avoid'));
// 响应式
ok('viewport',html.includes('name="viewport"'));
ok('移动断点720',html.includes('@media(max-width:720px)'));
ok('桌面双栏grid',html.includes('grid-template-columns:290px 1fr'));
ok('无外部资源依赖',!/(src|href)="https?:\/\//.test(html));
// JS语法
const js=html.match(/<script>([\s\S]*)<\/script>/)[1];
let syntax=true;try{new Function(js);}catch(e){syntax=false;console.log(e.message);}
ok('JS语法',syntax);
// 技能默认数据
ok('默认技能5项',(js.match(/DEFAULT_SKILLS=\[(.*?)\];/s)[1].match(/\['/g)||[]).length===5);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
