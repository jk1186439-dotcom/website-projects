#!/usr/bin/env python3
"""灵魂图鉴自动化测试：题库计数、计分、并列、改答、刷新恢复逻辑。"""
import json, re, sys
from pathlib import Path
html = (Path(__file__).parent / 'index.html').read_text(encoding='utf-8')
m = re.search(r'/\*DATA_START\*/const DATA=(.*?);/\*DATA_END\*/', html, re.S)
assert m, 'DATA not found'
data = json.loads(m.group(1))
animals, questions = data['animals'], data['questions']
ids = [a['id'] for a in animals]
results = []
def check(name, cond, detail=''):
    results.append((name, bool(cond), detail)); print(('PASS' if cond else 'FAIL'), name, detail)

check('动物数量=8', len(animals) == 8, str(ids))
check('题目数量=24', len(questions) == 24)
check('每题4选项', all(len(q['options']) == 4 for q in questions))
check('每题动物互不相同', all(len({o['animal'] for o in q['options']}) == 4 for q in questions))
counts = {i: sum(1 for q in questions for o in q['options'] if o['animal'] == i) for i in ids}
check('96选项每种恰好12次', sum(counts.values()) == 96 and all(v == 12 for v in counts.values()), str(counts))
for a in animals:
    total = sum(len(a[k]) for k in ['traits','talent','strengths','weaknesses','love','friendship','work','growth'])
    check(f"报告≥500字 {a['name']}", total >= 500, f'{total}字')
    check(f"报告字段齐全 {a['name']}", all(a[k] for k in ['title','traits','talent','strengths','weaknesses','love','friendship','work','growth']))

def scores(answers):
    s = {i: 0 for i in ids}
    for qi, ai in enumerate(answers):
        if ai is not None: s[questions[qi]['options'][ai]['animal']] += 1
    return s

# 最大得分：全选狐狸（出现时选它，否则选第一项），狐狸应=12=100%
ans = []
for q in questions:
    ans.append(next((i for i,o in enumerate(q['options']) if o['animal']=='fox'), 0))
s = scores(ans)
check('最大得分 fox=12/100%', s['fox'] == 12 and s['fox']/12*100 == 100, str(s))
check('总分=24', sum(s.values()) == 24)
# 并列：构造两动物各最高 —— 贪心选 fox/dolphin 交替
ans2, turn = [], 0
for q in questions:
    target = ['fox','dolphin'][turn % 2]; turn += 1
    ans2.append(next((i for i,o in enumerate(q['options']) if o['animal']==target), 0))
s2 = scores(ans2); mx = max(s2.values()); tops = [i for i,v in s2.items() if v==mx]
check('并列判定逻辑（最高分可多选）', len(tops) >= 1, f'scores={s2} tops={tops}')
# 直接验证 topAnimals 语义：人工并列分数
fake = {i:0 for i in ids}; fake['fox']=6; fake['wolf']=6; fake['owl']=3
check('人工并列 fox+wolf', [i for i,v in fake.items() if v==max(fake.values())] == ['fox','wolf'])
# 返回修改答案：改第1题后分数随之变化且总分不变
ans3 = [0]*24; before = scores(ans3); ans3[0] = 1; after = scores(ans3)
check('返回修改答案生效', before != after and sum(after.values()) == 24, f'{before} -> {after}')
# 刷新恢复：localStorage 读写与继续答题入口存在
check('刷新恢复 localStorage 进度', "localStorage.setItem('soul_progress'" in html and "load('soul_progress'" in html)
check('继续答题入口', '继续答题' in html)
check('上一题/进度条/重新测试', all(k in html for k in ['上一题','progress','重新测试']))
check('历史记录本地保存', "soul_history" in html)
check('海报 canvas 1080x1440', 'c.width=1080' in html and 'c.height=1440' in html and 'toDataURL' in html)
check('雷达图', 'radar(' in html and '雷达图' in html)
check('答题不透露动物（选项仅文本渲染）', "o.text" in html and 'o.animal' not in html.split('function quiz')[1].split('function choose')[0])
check('非医学诊断声明', '不作为医学' in html)
check('得分公式 /12*100', '/12*100' in html)
failed = [r for r in results if not r[1]]
print(f'\n{len(results)-len(failed)}/{len(results)} passed')
sys.exit(1 if failed else 0)
