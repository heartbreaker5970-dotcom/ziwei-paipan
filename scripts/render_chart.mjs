#!/usr/bin/env node
// 把 paipan.mjs 的 JSON 渲染成 4×4 命盘（HTML 或文本）
// 用法:
//   node scripts/paipan.mjs 1991-03-10 12 male --json | node scripts/render_chart.mjs --out chart.html
//   node scripts/render_chart.mjs chart.json --out chart.html
//   node scripts/render_chart.mjs chart.json --text
//   node scripts/render_chart.mjs chart.json --fragment   （输出内联 HTML 片段，给支持内联渲染的 Agent 用）

import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const textMode = args.includes('--text');
const fragmentMode = args.includes('--fragment');
const outIdx = args.indexOf('--out');
const outFile = outIdx >= 0 ? args[outIdx + 1] : null;
const inputArg = args.find((a) => !a.startsWith('--') && a !== outFile);

function readInput() {
  if (!inputArg || inputArg === '-') {
    return readFileSync(0, 'utf8');
  }
  return readFileSync(inputArg, 'utf8');
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

let data;
try {
  data = JSON.parse(readInput());
} catch (e) {
  console.error('输入不是合法 JSON: ' + e.message);
  process.exit(1);
}

if (!data || !Array.isArray(data.十二宫)) {
  console.error('缺少 十二宫 字段，请传入 paipan.mjs --json 的输出');
  process.exit(1);
}

// 地支 → 4×4 网格坐标（标准紫微盘：巳在左上，寅在左下）
const POS = {
  巳: [1, 1], 午: [1, 2], 未: [1, 3], 申: [1, 4],
  辰: [2, 1], 酉: [2, 4],
  卯: [3, 1], 戌: [3, 4],
  寅: [4, 1], 丑: [4, 2], 子: [4, 3], 亥: [4, 4],
};

const palaces = data.十二宫;
const byPos = new Map();
for (const p of palaces) {
  const pos = POS[p.地支];
  if (pos) byPos.set(pos[0] + ',' + pos[1], p);
}

const starText = (list) =>
  (list || [])
    .map((s) => {
      const b = s.亮度 ? `(${s.亮度}${s.四化 ? '·' + s.四化 : ''})` : s.四化 ? `(${s.四化})` : '';
      return s.名称 + b;
    })
    .join(' ');

const info = data.输入 || {};
const basic = data.基本 || {};
const sihua = (data.四化汇总 || []).map((x) => `${x.星曜}${x.四化}→${x.宫位}`).join(' · ') || '—';
const lunar = info.农历 || '';
const dateLine = `${info.公历日期 || ''} ${info.时辰 || ''} · ${info.性别 || ''}`;
const lunarLine = `${lunar ? '农历' + lunar + ' ' : ''}${info.时段 ? info.时段 : ''}`.trim();

// ---------- 文本模式 ----------
if (textMode) {
  const lines = [];
  lines.push(`【命盘】${dateLine}${lunar ? ' | 农历' + lunar : ''}`);
  lines.push(`生肖 ${basic.生肖 || '—'} | 星座 ${basic.星座 || '—'} | 五行局 ${basic.五行局 || '—'} | 命主 ${basic.命主 || '—'} | 身主 ${basic.身主 || '—'}`);
  lines.push(`命宫主星：${(data.命宫主星 || []).join('、') || '无主星'} | 身宫：${data.身宫 ? data.身宫.宫位 : '—'}`);
  lines.push(`四化：${sihua}`);
  lines.push('');
  lines.push('| 宫位 | 干支 | 主星（亮度·四化） | 辅星 | 大限 |');
  lines.push('|---|---|---|---|---|');
  for (const p of palaces) {
    const main = starText(p.主星) || '无主星';
    const aux = starText(p.辅星) || '—';
    const dec = p.大限 ? `${p.大限.起}–${p.大限.止}` : '—';
    lines.push(`| ${p.宫位}${p.是否身宫 ? '·身' : ''} | ${p.天干}${p.地支} | ${main} | ${aux} | ${dec} |`);
  }
  console.log(lines.join('\n'));
  if (outFile) writeFileSync(outFile, lines.join('\n'), 'utf8');
  process.exit(0);
}

// ---------- HTML 模式 ----------
const cellHtml = (p) => {
  const isMing = p.宫位 === '命宫';
  const isShen = !!p.是否身宫;
  const cls = ['cell', isMing ? 'ming' : '', isShen ? 'shen' : ''].filter(Boolean).join(' ');
  const name = p.宫位 + (isMing && isShen ? ' · 身宫' : isShen ? ' · 身宫' : '');
  const range = p.大限 ? `${p.天干}${p.地支} · ${p.大限.起}–${p.大限.止}` : `${p.天干}${p.地支}`;
  const main = (p.主星 || []).length
    ? p.主星.map((s) => `${esc(s.名称)}${s.亮度 ? `<span class="br">(${esc(s.亮度)}${s.四化 ? '·' + esc(s.四化) : ''})</span>` : s.四化 ? `<span class="mu">(${esc(s.四化)})</span>` : ''}`).join(' ')
    : '<span class="mu">无主星</span>';
  const aux = (p.辅星 || []).map((s) => `${esc(s.名称)}${s.亮度 ? `<span class="br">(${esc(s.亮度)})</span>` : ''}${s.四化 ? `<span class="mu">·${esc(s.四化)}</span>` : ''}`).join(' ');
  return `<div class="${cls}" style="grid-column:${POS[p.地支]?.[1] || 1};grid-row:${POS[p.地支]?.[0] || 1};">
<div class="head"><span class="name">${esc(name)}</span><span class="range">${esc(range)}</span></div>
<div class="stars">${main}</div>
${aux ? `<div class="aux">${aux}</div>` : ''}
<div class="aux">${esc(p.长生12 || '')}</div>
</div>`;
};

const cells = palaces.map(cellHtml).join('\n');

const center = `<div class="center">
<div class="title">${esc(dateLine)}</div>
<div class="sub">${esc(lunarLine)}</div>
<div class="row">生肖 ${esc(basic.生肖 || '—')} · ${esc(basic.星座 || '—')} · ${esc(basic.五行局 || '—')}</div>
<div class="row">命主 ${esc(basic.命主 || '—')} ｜ 身主 ${esc(basic.身主 || '—')}</div>
<div class="sihua">${esc(sihua)}</div>
<div class="sub">三方四正：命宫 · 财帛 · 官禄 · 迁移</div>
</div>`;

const css = `
.vz-chart{--bg:#fff;--card:#fafafa;--border:#e3e3e3;--text:#1a1a1a;--muted:#6b6b6b;--br:#8a8a8a;--mu:#b3261e;--accent-bg:#e8f0fe;--accent-border:#1a73e8;--accent-text:#174ea6;--shen-bg:#fff4e5;--shen-border:#e8710a;--shen-text:#8a4b00;}
.vz-chart{font-family:system-ui,-apple-system,"Segoe UI","Microsoft YaHei",sans-serif;color:var(--text);max-width:760px;margin:0 auto;}
.vz-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;}
.vz-chart .cell{background:var(--card);border:1px solid var(--border);border-radius:8px;padding:8px 10px;min-height:104px;}
.vz-chart .cell.ming{background:var(--accent-bg);border-color:var(--accent-border);color:var(--accent-text);}
.vz-chart .cell.shen{background:var(--shen-bg);border-color:var(--shen-border);color:var(--shen-text);}
.vz-chart .cell.ming.shen{background:var(--accent-bg);border-color:var(--accent-border);color:var(--accent-text);}
.vz-chart .head{display:flex;justify-content:space-between;align-items:baseline;gap:4px;}
.vz-chart .name{font-size:13px;font-weight:600;}
.vz-chart .range{font-size:11px;color:var(--muted);}
.vz-chart .stars{font-size:12px;margin-top:5px;line-height:1.5;}
.vz-chart .aux{font-size:11px;color:var(--muted);margin-top:2px;line-height:1.5;}
.vz-chart .br{color:var(--br);}
.vz-chart .mu{color:var(--mu);}
.vz-chart .center{grid-column:2/4;grid-row:2/4;background:var(--card);border:1px solid var(--border);border-radius:8px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:12px;gap:4px;}
.vz-chart .title{font-size:14px;font-weight:600;}
.vz-chart .row{font-size:12px;}
.vz-chart .sub{font-size:11px;color:var(--muted);}
.vz-chart .sihua{font-size:12px;margin-top:6px;line-height:1.6;}
@media (max-width:640px){.vz-chart .cell{min-height:88px;padding:6px 7px}.vz-chart .name{font-size:12px}.vz-chart .range{font-size:10px}.vz-chart .stars{font-size:11px}.vz-chart .aux{font-size:10px}.vz-chart .title{font-size:12px}.vz-chart .row{font-size:11px}.vz-chart .sub{font-size:10px}}
`;

const body = `<style>${css}</style>
<div class="vz-chart">
<div class="vz-grid">
${cells}
${center}
</div>
</div>`;

if (fragmentMode) {
  console.log(body);
  if (outFile) writeFileSync(outFile, body, 'utf8');
  process.exit(0);
}

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>紫微命盘 ${esc(info.公历日期 || '')} ${esc(info.时辰 || '')}</title>
<style>
html,body{margin:0;padding:0;background:#fff;}
body{padding:20px;}
@media print{body{padding:0;}}
</style>
</head>
<body>
${body}
</body>
</html>`;

if (outFile) {
  writeFileSync(outFile, html, 'utf8');
  console.log('已生成: ' + outFile);
} else {
  console.log(html);
}
