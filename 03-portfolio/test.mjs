import fs from 'node:fs';
const html=fs.readFileSync(new URL('./index.html',import.meta.url),'utf8');
let pass=0,fail=0;
const check=(name,ok)=>{console.log((ok?'PASS':'FAIL')+' '+name);ok?pass++:fail++};
// JS syntax
const js=html.match(/<script>([\s\S]*)<\/script>/)[1];
try{new Function(js);check('JS语法',true)}catch(e){check('JS语法 '+e.message,false)}
// projects data
const arr=js.match(/const projects=(\[[\s\S]*?\n\]);/)[1];
const projects=eval(arr);
check('项目>=6 ('+projects.length+')',projects.length>=6);
for(const c of ['frontend','design','backend','other'])check('分类 '+c+' 有项目',projects.some(p=>p.cat===c));
check('每项目字段齐全',projects.every(p=>p.title&&p.intro&&p.tags.length&&p.bg&&p.role&&p.link));
for(const s of ['查看作品','联系我','关于我','技能标签','工作经历','教育背景','全部','前端','设计','后端','其他','<dialog','contactForm','themeBtn','menuBtn','返回顶部','overflow-x:hidden','@media(max-width:640px)','@media(max-width:900px)','localStorage','演示'])
 check('包含 '+s,html.includes(s));
check('无外部图片',!/<img[^>]+src="http/.test(html));
check('表单邮箱校验',html.includes('[^\\s@]+@'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail?1:0);
