import { describe, expect, it } from 'vitest';
import {
  CATEGORIES, PROMPT_STYLES, RATIOS, TOPIC_TEMPLATES, buildPrompt, exampleProject,
  exportCSV, exportJSON, exportSRT, exportTXT, fmtSrt, generateScript,
  splitScriptToShots, timeShots, totalDuration,
} from './lib';

describe('选题模板', () => {
  it('至少60个原创模板', () => { expect(TOPIC_TEMPLATES.length).toBeGreaterThanOrEqual(60); });
  it('每个分类都有模板', () => {
    for (const c of CATEGORIES) expect(TOPIC_TEMPLATES.some((t) => t.category === c)).toBe(true);
  });
  it('标题不重复', () => {
    expect(new Set(TOPIC_TEMPLATES.map((t) => t.title)).size).toBe(TOPIC_TEMPLATES.length);
  });
});

describe('示例项目 60秒 / 12镜头', () => {
  const ex = exampleProject();
  it('至少12个镜头', () => { expect(ex.shots.length).toBeGreaterThanOrEqual(12); });
  it('总时长恰好60秒', () => { expect(totalDuration(ex.shots)).toBe(60); });
  it('镜头时间连续无缝', () => {
    const timed = timeShots(ex.shots);
    expect(timed[0].start).toBe(0);
    for (let i = 1; i < timed.length; i++) expect(timed[i].start).toBe(timed[i - 1].end);
    expect(timed[timed.length - 1].end).toBe(60);
  });
  it('每镜头字段齐全', () => {
    for (const s of ex.shots) {
      expect(s.scene && s.action && s.camera && s.subtitle && s.sound && s.material).toBeTruthy();
    }
  });
});

describe('分镜拖动排序后时间重算', () => {
  it('交换顺序后起止时间按新顺序累计', () => {
    const ex = exampleProject();
    const reordered = [ex.shots[1], ex.shots[0], ...ex.shots.slice(2)];
    const timed = timeShots(reordered);
    expect(timed[0].subtitle).toBe(ex.shots[1].subtitle);
    expect(timed[0].start).toBe(0); expect(timed[0].end).toBe(5);
    expect(timed[1].start).toBe(5); expect(timed[1].end).toBe(10);
    expect(totalDuration(reordered)).toBe(60);
  });
  it('不等长镜头累计正确', () => {
    const shots = [
      { id: 'a', duration: 3.5, scene: '', action: '', camera: '', subtitle: 'a', sound: '', material: '' },
      { id: 'b', duration: 2.5, scene: '', action: '', camera: '', subtitle: 'b', sound: '', material: '' },
    ];
    const timed = timeShots(shots);
    expect(timed[1].start).toBe(3.5); expect(timed[1].end).toBe(6);
  });
});

describe('文案模板生成与拆分', () => {
  it('生成六件套且含选题', () => {
    const ex = exampleProject();
    const s = generateScript(ex);
    expect(s.title).toContain(ex.topic);
    expect(s.hook && s.body && s.ending && s.tags && s.cover).toBeTruthy();
  });
  it('文案可拆为镜头且总时长接近目标', () => {
    const ex = exampleProject();
    const shots = splitScriptToShots(ex.script, 60);
    expect(shots.length).toBeGreaterThanOrEqual(5);
    expect(Math.abs(totalDuration(shots) - 60)).toBeLessThan(2);
  });
});

describe('导出文件', () => {
  const ex = exampleProject();
  it('TXT 含标题钩子标签', () => {
    const txt = exportTXT(ex);
    expect(txt).toContain(ex.script.title);
    expect(txt).toContain('模板');
  });
  it('CSV 有表头+12行', () => {
    const lines = exportCSV(ex).trim().split('\n');
    expect(lines.length).toBe(13);
    expect(lines[0]).toContain('镜头编号');
  });
  it('SRT 时间格式与顺序正确', () => {
    const srt = exportSRT(ex);
    expect(srt).toContain('00:00:00,000 --> 00:00:05,000');
    expect(srt).toContain('00:00:55,000 --> 00:01:00,000');
    expect(fmtSrt(61.5)).toBe('00:01:01,500');
  });
  it('JSON 可解析且含 timedShots', () => {
    const data = JSON.parse(exportJSON(ex));
    expect(data.timedShots.length).toBe(12);
    expect(data.timedShots[11].end).toBe(60);
  });
});

describe('AI画面提示词', () => {
  it('6种以上风格、4种比例', () => {
    expect(PROMPT_STYLES.length).toBeGreaterThanOrEqual(6);
    expect(RATIOS).toEqual(['9:16', '16:9', '4:3', '1:1']);
  });
  it('中英文提示词含主体与比例', () => {
    const p = buildPrompt('海边日出', PROMPT_STYLES[3], '9:16');
    expect(p.cn).toContain('海边日出'); expect(p.cn).toContain('9:16');
    expect(p.en).toContain('--ar 9:16');
  });
});
