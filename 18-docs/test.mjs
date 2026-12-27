import fs from 'fs';
const html = fs.readFileSync(new URL('./index.html', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const t = (name, ok) => { ok ? pass++ : fail++; console.log((ok ? 'PASS' : 'FAIL') + ' ' + name); };
// JS syntax
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];
try { new Function(js.replace(/document|window|localStorage|addEventListener|navigator/g, '({})')); t('JS 语法可解析', true); }
catch (e) { try { new Function(js); t('JS 语法可解析', true); } catch (e2) { t('JS 语法可解析: ' + e2.message, false); } }
// docs count & required topics
const ids = [...html.matchAll(/\{id:"(\w+)"/g)].map(m => m[1]);
t('文档数量 >= 8（实际 ' + ids.length + '）', ids.length >= 8);
for (const need of ['install','config','quickstart','faq','api','permission','export','troubleshoot'])
  t('包含文档 ' + need, ids.includes(need));
t('id 无重复', new Set(ids).size === ids.length);
// features
for (const [name, s] of [
  ['搜索框', 'id="search"'], ['搜索结果列表', 'id="results"'], ['主题切换', 'themeBtn'],
  ['左侧目录', 'id="sidebar"'], ['分类展开收起', 'collapsed'], ['右侧目录', 'id="toc"'],
  ['上一篇下一篇', 'prevBtn'], ['反馈按钮', 'helpYes'], ['反馈保存', 'docs-feedback'],
  ['阅读进度条', 'id="progress"'], ['移动抽屉', 'menuBtn'], ['代码复制', 'copyBtn'],
  ['已复制反馈', '已复制'], ['刷新停留当前文档', 'docs-current'],
  ['提示框-信息', 'callout info'], ['提示框-警告', 'callout warn'], ['提示框-成功', 'callout ok'],
  ['代码块', 'codeBox'], ['图示', 'class="fig"'], ['更新时间', '最后更新'],
  ['三栏布局', 'grid-template-columns:272px'], ['移动单栏断点', 'max-width:760px'],
  ['平板隐藏右栏', 'max-width:1080px'], ['搜索高亮', '<mark>'], ['平滑滚动', "behavior:'smooth'"],
]) t(name, html.includes(s));
// search covers title/summary/body
t('搜索查标题', html.includes('d.title.toLowerCase().includes(q)'));
t('搜索查摘要', html.includes('d.summary.toLowerCase().includes(q)'));
t('搜索查正文', html.includes('text.toLowerCase().includes(q)'));
// each doc has summary/updated/body
t('每篇有摘要与更新时间', (html.match(/summary:/g) || []).length === ids.length && (html.match(/updated:/g) || []).length === ids.length);
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
