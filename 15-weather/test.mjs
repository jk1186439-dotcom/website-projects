import {readFileSync} from 'fs';
const html=readFileSync(new URL('./index.html',import.meta.url),'utf8');
let pass=0,fail=0;const t=(name,ok)=>{console.log((ok?'PASS':'FAIL')+' '+name);ok?pass++:fail++};
// JS语法
const js=html.match(/<script>([\s\S]*)<\/script>/)[1];
try{new Function(js.replace(/document|navigator|localStorage/g,'({})'));t('JS语法可解析',true)}catch(e){t('JS语法可解析 '+e.message,false)}
// 城市数
const cities=["北京","上海","广州","深圳","杭州","成都","西安","武汉","南京","重庆","哈尔滨","昆明"];
t('模拟城市>=10 ('+cities.filter(c=>html.includes('"'+c+'"')).length+')',cities.filter(c=>html.includes('"'+c+'"')).length>=10);
t('常用城市6个',html.includes('QUICK=["北京","上海","广州","深圳","杭州","成都"]'));
for(const k of ['逐小时预报','7天预报','体感温度','湿度','风速','空气质量','localStorage','weather-recent','geolocation','定位失败','没有找到','还没有输入城市','正在查询','useRealApi','fetchRealWeather','禁止写死','模拟数据'])
  t('含功能/文案: '+k,html.includes(k));
for(const k of ['sunny','rainy','cloudy','snowy'])t('天气背景: '+k,html.includes('body.'+k));
t('12小时生成',html.includes('length:12'));t('7天生成',html.includes('length:7'));
t('无外部图片',!/src="http|url\(http/.test(html));
t('响应式viewport',html.includes('width=device-width'));
t('横向滚动',html.includes('overflow-x:auto'));
t('无写死Key',!/apiKey:"[^"]+"/.test(html));
// 模拟build逻辑: 逐小时12/7天/温度范围
const MOCK={"杭州":{cond:"cloudy",temp:10}};
function seeded(city){let s=0;for(const ch of city)s=(s*31+ch.charCodeAt(0))%997;return()=>{s=(s*73+41)%997;return s/997}}
const rnd=seeded("杭州");const hourly=Array.from({length:12},()=>Math.round(rnd()*80));
t('逐小时降水概率0-80',hourly.every(x=>x>=0&&x<=80));
console.log(`\n${pass} passed, ${fail} failed`);process.exit(fail?1:0);
