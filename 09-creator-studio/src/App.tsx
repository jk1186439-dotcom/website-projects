import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CATEGORIES, PLATFORMS, PROMPT_STYLES, RATIOS, TOPIC_TEMPLATES,
  buildPrompt, exampleProject, exportCSV, exportJSON, exportSRT, exportTXT,
  fmtClock, generateScript, idbAll, idbDelete, idbPut, newProject,
  splitScriptToShots, timeShots, totalDuration, uid,
  type Project, type Shot,
} from './lib';

type Tab = 'topic' | 'script' | 'shots' | 'prompt' | 'projects';
const TABS: Array<{ key: Tab; label: string; icon: string }> = [
  { key: 'topic', label: '选题中心', icon: '◎' },
  { key: 'script', label: '文案创作', icon: '✎' },
  { key: 'shots', label: '分镜制作', icon: '▦' },
  { key: 'prompt', label: 'AI画面提示词', icon: '✦' },
  { key: 'projects', label: '项目管理', icon: '▤' },
];

function download(name: string, content: string, type = 'text/plain;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [tab, setTab] = useState<Tab>('topic');
  const [projects, setProjects] = useState<Project[]>([]);
  const [project, setProject] = useState<Project>(() => exampleProject());
  const [search, setSearch] = useState('');
  const [favOnly, setFavOnly] = useState(false);
  const [toast, setToast] = useState('');
  const [dragId, setDragId] = useState<string | null>(null);
  const [subject, setSubject] = useState('一位大学生在图书馆靠窗座位学习，窗外晚霞');
  const [styleIdx, setStyleIdx] = useState(0);
  const [ratio, setRatio] = useState<string>('9:16');
  const loaded = useRef(false);

  const showToast = (msg: string) => { setToast(msg); setTimeout(() => setToast(''), 2200); };

  useEffect(() => {
    idbAll().then(async (list) => {
      if (list.length === 0) {
        const ex = exampleProject();
        await idbPut(ex);
        setProjects([ex]); setProject(ex);
      } else {
        setProjects(list); setProject(list[0]);
      }
      loaded.current = true;
    }).catch(() => { loaded.current = true; });
  }, []);

  const update = (patch: Partial<Project>) => {
    setProject((prev) => {
      const next = { ...prev, ...patch, updatedAt: Date.now() };
      if (loaded.current) {
        idbPut(next).catch(() => undefined);
        setProjects((ps) => {
          const rest = ps.filter((x) => x.id !== next.id);
          return [next, ...rest].sort((a, b) => b.updatedAt - a.updatedAt);
        });
      }
      return next;
    });
  };
  const updateScript = (key: keyof Project['script'], value: string) =>
    update({ script: { ...project.script, [key]: value } });

  const timed = useMemo(() => timeShots(project.shots), [project.shots]);
  const total = totalDuration(project.shots);
  const prompt = useMemo(() => buildPrompt(subject, PROMPT_STYLES[styleIdx], ratio), [subject, styleIdx, ratio]);
  const templates = TOPIC_TEMPLATES.filter((t) => t.category === project.category);
  const visibleProjects = projects.filter((p) =>
    (!favOnly || p.favorite) &&
    (p.name + p.topic + p.category).toLowerCase().includes(search.trim().toLowerCase()));

  const copy = async (text: string, label: string) => {
    try { await navigator.clipboard.writeText(text); showToast(`${label}已复制`); }
    catch { showToast('复制失败，请手动选择复制'); }
  };

  const applyTopic = (title: string) => {
    const next = { ...project, topic: title, name: project.name === '未命名项目' ? title : project.name };
    update(next);
    showToast('选题已应用，去文案创作生成脚本');
  };

  const doGenerateScript = () => {
    update({ script: generateScript(project) });
    showToast('文案已生成（本地模板组合）');
  };
  const doSplitShots = () => {
    if (!project.script.hook && !project.script.body) { showToast('先生成或填写文案'); return; }
    update({ shots: splitScriptToShots(project.script, project.duration) });
    setTab('shots');
    showToast('已拆分为分镜，可拖动排序');
  };

  const patchShot = (id: string, patch: Partial<Shot>) =>
    update({ shots: project.shots.map((s) => (s.id === id ? { ...s, ...patch } : s)) });
  const addShot = () => update({
    shots: [...project.shots, { id: uid(), duration: 5, scene: '新镜头画面', action: '', camera: '固定机位', subtitle: '', sound: '背景音乐', material: '' }],
  });
  const removeShot = (id: string) => update({ shots: project.shots.filter((s) => s.id !== id) });
  const dropShot = (targetId: string) => {
    if (!dragId || dragId === targetId) return;
    const arr = [...project.shots];
    const from = arr.findIndex((s) => s.id === dragId);
    const to = arr.findIndex((s) => s.id === targetId);
    const [moved] = arr.splice(from, 1);
    arr.splice(to, 0, moved);
    update({ shots: arr });
    setDragId(null);
  };

  const createProject = async () => {
    const p = newProject();
    await idbPut(p);
    setProjects((ps) => [p, ...ps]); setProject(p); setTab('topic');
    showToast('新项目已创建');
  };
  const duplicateProject = async (p: Project) => {
    const copyP: Project = JSON.parse(JSON.stringify(p));
    copyP.id = uid(); copyP.name = `${p.name}（副本）`; copyP.updatedAt = Date.now();
    copyP.shots = copyP.shots.map((s) => ({ ...s, id: uid() }));
    await idbPut(copyP);
    setProjects((ps) => [copyP, ...ps]);
    showToast('项目已复制');
  };
  const deleteProject = async (p: Project) => {
    await idbDelete(p.id);
    const rest = projects.filter((x) => x.id !== p.id);
    setProjects(rest);
    if (project.id === p.id && rest[0]) setProject(rest[0]);
    showToast('项目已删除');
  };
  const loadExample = async () => {
    const ex = exampleProject();
    await idbPut(ex);
    setProjects((ps) => [ex, ...ps]); setProject(ex); setTab('shots');
    showToast('示例项目已载入：60秒 / 12镜头');
  };

  const ratioClass = ratio === '9:16' ? 'r916' : ratio === '16:9' ? 'r169' : ratio === '4:3' ? 'r43' : 'r11';

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="logo"><span className="logo-mark">✦</span><div><strong>灵感引擎</strong><small>短视频创作辅助</small></div></div>
        <nav>
          {TABS.map((t) => (
            <button key={t.key} className={tab === t.key ? 'nav active' : 'nav'} onClick={() => setTab(t.key)}>
              <span>{t.icon}</span>{t.label}
            </button>
          ))}
        </nav>
        <div className="side-note">
          <p>服务抖音 / 小红书 / 快手 / B站创作者</p>
          <p className="muted">文案为本地模板规则组合生成，不伪装 AI 模型；项目保存在浏览器 IndexedDB。</p>
        </div>
        <div className="export-box">
          <h4>导出</h4>
          <button onClick={() => download(`${project.name}.txt`, exportTXT(project))}>TXT 文案</button>
          <button onClick={() => download(`${project.name}-分镜.csv`, exportCSV(project), 'text/csv;charset=utf-8')}>CSV 分镜表</button>
          <button onClick={() => download(`${project.name}.srt`, exportSRT(project))}>SRT 字幕</button>
          <button onClick={() => download(`${project.name}.json`, exportJSON(project), 'application/json')}>JSON 项目</button>
        </div>
      </aside>

      <main className="editor">
        <header className="topbar">
          <input className="proj-name" value={project.name} onChange={(e) => update({ name: e.target.value })} aria-label="项目名称" />
          <select value={project.platform} onChange={(e) => update({ platform: e.target.value })} aria-label="平台">
            {PLATFORMS.map((p) => <option key={p}>{p}</option>)}
          </select>
          <button className="ghost" onClick={() => update({ favorite: !project.favorite })}>
            {project.favorite ? '★ 已收藏灵感' : '☆ 收藏灵感'}
          </button>
          <span className="saved">草稿自动保存到本地</span>
        </header>

        {tab === 'topic' && (
          <section>
            <h2>选题中心</h2>
            <div className="grid2">
              <label>创作领域<input value={project.field} onChange={(e) => update({ field: e.target.value })} placeholder="如：校园日常 / AI效率" /></label>
              <label>目标人群<input value={project.audience} onChange={(e) => update({ audience: e.target.value })} placeholder="如：大学生 / 情侣" /></label>
              <label>视频时长（秒）<input type="number" min={5} max={600} value={project.duration} onChange={(e) => update({ duration: Number(e.target.value) || 60 })} /></label>
              <label>情绪风格<input value={project.emotion} onChange={(e) => update({ emotion: e.target.value })} placeholder="真实治愈 / 搞笑 / 热血" /></label>
              <label>创作目的<input value={project.purpose} onChange={(e) => update({ purpose: e.target.value })} placeholder="涨粉 / 分享经验 / 带货" /></label>
              <label>当前选题<input value={project.topic} onChange={(e) => update({ topic: e.target.value })} placeholder="点下方模板或自己输入" /></label>
            </div>
            <div className="chips">
              {CATEGORIES.map((c) => (
                <button key={c} className={project.category === c ? 'chip active' : 'chip'} onClick={() => update({ category: c })}>{c}</button>
              ))}
            </div>
            <p className="muted">内置 {TOPIC_TEMPLATES.length} 个原创选题模板，当前分类 {templates.length} 个：</p>
            <div className="cards">
              {templates.map((t) => (
                <article key={t.title} className="card">
                  <h3>{t.title}</h3><p>{t.angle}</p><p className="hook">钩子：{t.hook}</p>
                  <button className="primary" onClick={() => applyTopic(t.title)}>使用这个选题</button>
                </article>
              ))}
            </div>
          </section>
        )}

        {tab === 'script' && (
          <section>
            <h2>文案创作 <span className="badge">本地模板生成</span></h2>
            <p className="muted">由可编辑的原创模板与规则组合生成，未接入真实 AI 服务，不伪装成 AI 模型。生成后可逐项修改。</p>
            <div className="row">
              <button className="primary" onClick={doGenerateScript}>按选题生成文案</button>
              <button onClick={doSplitShots}>拆分为分镜 →</button>
            </div>
            <label>标题<input value={project.script.title} onChange={(e) => updateScript('title', e.target.value)} /></label>
            <label>开头钩子<textarea rows={2} value={project.script.hook} onChange={(e) => updateScript('hook', e.target.value)} /></label>
            <label>正文结构<textarea rows={7} value={project.script.body} onChange={(e) => updateScript('body', e.target.value)} /></label>
            <label>结尾互动<textarea rows={2} value={project.script.ending} onChange={(e) => updateScript('ending', e.target.value)} /></label>
            <div className="grid2">
              <label>话题标签<input value={project.script.tags} onChange={(e) => updateScript('tags', e.target.value)} /></label>
              <label>封面文字<input value={project.script.cover} onChange={(e) => updateScript('cover', e.target.value)} /></label>
            </div>
          </section>
        )}

        {tab === 'shots' && (
          <section>
            <h2>分镜制作</h2>
            <div className="row">
              <button className="primary" onClick={addShot}>+ 添加镜头</button>
              <button onClick={doSplitShots}>从文案重新拆分</button>
              <span className={total === project.duration ? 'ok' : 'warn'}>
                共 {project.shots.length} 个镜头，总时长 {total} 秒（目标 {project.duration} 秒）
              </span>
            </div>
            <p className="muted">拖动镜头卡片可调整顺序，开始/结束时间自动重新计算。</p>
            <div className="shots">
              {timed.map((s) => (
                <article key={s.id} className="shot" draggable
                  onDragStart={() => setDragId(s.id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => dropShot(s.id)}>
                  <header>
                    <strong>镜头 {s.index}</strong>
                    <span>{fmtClock(s.start)} – {fmtClock(s.end)}</span>
                    <label className="dur">时长<input type="number" min={0.5} step={0.5} value={s.duration}
                      onChange={(e) => patchShot(s.id, { duration: Number(e.target.value) || 0 })} />秒</label>
                    <button className="danger" onClick={() => removeShot(s.id)}>删除</button>
                  </header>
                  <div className="grid2">
                    <label>画面描述<input value={s.scene} onChange={(e) => patchShot(s.id, { scene: e.target.value })} /></label>
                    <label>人物动作<input value={s.action} onChange={(e) => patchShot(s.id, { action: e.target.value })} /></label>
                    <label>运镜方式<input value={s.camera} onChange={(e) => patchShot(s.id, { camera: e.target.value })} /></label>
                    <label>环境音<input value={s.sound} onChange={(e) => patchShot(s.id, { sound: e.target.value })} /></label>
                    <label>素材备注<input value={s.material} onChange={(e) => patchShot(s.id, { material: e.target.value })} /></label>
                  </div>
                  <label>字幕<input value={s.subtitle} onChange={(e) => patchShot(s.id, { subtitle: e.target.value })} /></label>
                </article>
              ))}
              {project.shots.length === 0 && <p className="muted">暂无镜头：先在文案创作里生成文案，再点「拆分为分镜」。</p>}
            </div>
          </section>
        )}

        {tab === 'prompt' && (
          <section>
            <h2>AI 画面提示词</h2>
            <label>画面主体描述<textarea rows={3} value={subject} onChange={(e) => setSubject(e.target.value)} /></label>
            <div className="chips">
              {PROMPT_STYLES.map((s, i) => (
                <button key={s.name} className={styleIdx === i ? 'chip active' : 'chip'} onClick={() => setStyleIdx(i)}>{s.name}</button>
              ))}
            </div>
            <div className="chips">
              {RATIOS.map((r) => (
                <button key={r} className={ratio === r ? 'chip active' : 'chip'} onClick={() => setRatio(r)}>{r}</button>
              ))}
            </div>
            <label>中文提示词<textarea rows={3} readOnly value={prompt.cn} /></label>
            <button className="primary" onClick={() => copy(prompt.cn, '中文提示词')}>复制中文提示词</button>
            <label>英文提示词<textarea rows={3} readOnly value={prompt.en} /></label>
            <button className="primary" onClick={() => copy(prompt.en, '英文提示词')}>复制英文提示词</button>
          </section>
        )}

        {tab === 'projects' && (
          <section>
            <h2>项目管理</h2>
            <div className="row">
              <button className="primary" onClick={createProject}>+ 新建项目</button>
              <button onClick={loadExample}>载入60秒示例项目</button>
              <input className="search" placeholder="搜索历史作品…" value={search} onChange={(e) => setSearch(e.target.value)} />
              <label className="check"><input type="checkbox" checked={favOnly} onChange={(e) => setFavOnly(e.target.checked)} />只看收藏灵感</label>
            </div>
            <div className="cards">
              {visibleProjects.map((p) => (
                <article key={p.id} className={p.id === project.id ? 'card current' : 'card'}>
                  <h3>{p.favorite ? '★ ' : ''}{p.name}</h3>
                  <p>{p.platform} · {p.category} · {p.shots.length} 镜头 · {totalDuration(p.shots)} 秒</p>
                  <p className="muted">{new Date(p.updatedAt).toLocaleString('zh-CN')}</p>
                  <div className="row">
                    <button className="primary" onClick={() => { setProject(p); setTab('topic'); }}>打开</button>
                    <button onClick={() => duplicateProject(p)}>复制</button>
                    <button className="danger" onClick={() => deleteProject(p)}>删除</button>
                  </div>
                </article>
              ))}
              {visibleProjects.length === 0 && <p className="muted">没有符合条件的项目。</p>}
            </div>
          </section>
        )}
      </main>

      <aside className="preview">
        <h3>实时预览</h3>
        <div className={`phone ${ratioClass}`}>
          <div className="phone-cover">{project.script.cover || project.topic || '封面文字'}</div>
          <div className="phone-title">{project.script.title || project.name}</div>
          <div className="phone-hook">{project.script.hook || '开头钩子将显示在这里'}</div>
          <div className="phone-tags">{project.script.tags}</div>
          <div className="phone-meta">{project.platform} · {ratio}</div>
        </div>
        <div className="stats">
          <div><span>目标时长</span><strong>{project.duration}s</strong></div>
          <div><span>分镜总时长</span><strong className={total === project.duration ? 'ok' : 'warn'}>{total}s</strong></div>
          <div><span>镜头数</span><strong>{project.shots.length}</strong></div>
          <div><span>选题模板</span><strong>{TOPIC_TEMPLATES.length}</strong></div>
        </div>
        <h4>参数设置</h4>
        <label>预览比例
          <select value={ratio} onChange={(e) => setRatio(e.target.value)}>
            {RATIOS.map((r) => <option key={r}>{r}</option>)}
          </select>
        </label>
        <label>画面风格
          <select value={styleIdx} onChange={(e) => setStyleIdx(Number(e.target.value))}>
            {PROMPT_STYLES.map((s, i) => <option key={s.name} value={i}>{s.name}</option>)}
          </select>
        </label>
        <p className="muted">可选 AI 接口已预留（src/ai.ts），默认关闭、无需密钥；接入时请走后端代理，禁止把密钥写进前端。</p>
      </aside>

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
