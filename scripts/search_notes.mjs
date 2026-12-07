#!/usr/bin/env node
// 倪师笔记检索：从 GitHub Pages 拉取整理版笔记，按命盘特征检索相关说法
// 用法: node scripts/search_notes.mjs <关键词1,关键词2,...> [--refresh] [--limit N] [--json]
// 关键词用逗号分隔；脚本对每条笔记的说法做打分，输出带定档和出处的引用

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(__dirname, '..', 'references', 'nishi-notes');
const INDEX_FILE = path.join(__dirname, '..', 'references', 'nishi-index.json');
const BASE_URL = 'https://renhuai123.github.io/nishi-ziwei-biji/zuizhong';
const EPISODES = ['P01','P03','P05','P07','P09','P11','P13','P15','P17','P19','P21','P23','P25','P27','P29','P37','P48'];

const args = process.argv.slice(2);
function getFlagValue(name) {
  const i = args.indexOf(name);
  return i >= 0 ? args[i + 1] : undefined;
}
function hasFlag(name) { return args.includes(name); }
const keywords = (args.find((a) => !a.startsWith('--') && a !== getFlagValue('--limit') && a !== getFlagValue('--episodes')) || '')
  .split(/[,，]/).map((s) => s.trim()).filter(Boolean);
const refresh = hasFlag('--refresh');
const asJson = hasFlag('--json');
const limit = Number(getFlagValue('--limit')) || 8;
// 支持分批建索引：--episodes P01,P03 只处理指定集，可与已有索引合并
const epVal = getFlagValue('--episodes');
const episodesArg = epVal ? epVal.split(/[,，]/).map((s) => s.trim()).filter(Boolean) : null;
const episodes = episodesArg || EPISODES;

if (keywords.length === 0) {
  console.error('用法: node search_notes.mjs <关键词1,关键词2,...> [--refresh] [--limit N] [--json]');
  process.exit(1);
}

// 从 HTML 的 <tr id="块N-说法M"> 解析出每条说法的采用文本和定档
function parseHtml(html, ep) {
  const items = [];
  const re = /<tr id="(块\d+-说法\d+)">([\s\S]*?)<\/tr>/g;
  let m;
  while ((m = re.exec(html)) !== null) {
    const id = m[1];
    const body = m[2];
    const tds = [...body.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((x) => x[1]);
    if (tds.length < 6) continue;
    const clean = (x) => {
      let s = x;
      s = s.replace(/<div class="why"[\s\S]*?<\/div>/g, '');
      s = s.replace(/<div class="bk"[\s\S]*?<\/div>/g, '');
      s = s.replace(/<div class="tie"[\s\S]*?<\/div>/g, '');
      s = s.replace(/<[^>]+>/g, ' ');
      s = s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'");
      return s.replace(/\s+/g, ' ').trim();
    };
    const meta = clean(tds[0]);
    const grade = clean(tds[tds.length - 1]);
    const pickMatch = body.match(/<td class="pick">([\s\S]*?)<\/td>/);
    const text = pickMatch ? clean(pickMatch[1]) : '';
    if (!text) continue;
    const catMatch = meta.match(/(口述|板书|指代|小图)/);
    items.push({
      ep,
      id,
      meta,
      grade: ['确定','可能','无法确定'].includes(grade) ? grade : '未标注',
      category: catMatch ? catMatch[1] : '其他',
      text,
    });
  }
  return items;
}

async function fetchWithTimeout(url, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const r = await fetch(url, { signal: controller.signal, headers: { 'User-Agent': 'Mozilla/5.0' } });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.text();
  } finally {
    clearTimeout(timer);
  }
}

async function buildIndex(existingItems = []) {
  fs.mkdirSync(CACHE_DIR, { recursive: true });
  // 保留已缓存的集；只重下本次指定的集
  const byEp = new Map();
  for (const item of existingItems) {
    if (!byEp.has(item.ep)) byEp.set(item.ep, []);
    byEp.get(item.ep).push(item);
  }
  const skip = new Set(episodesArg ? [] : byEp.keys());
  for (const ep of episodes) {
    if (skip.has(ep)) {
      console.error(`  ${ep}: 已有缓存，跳过`);
      continue;
    }
    const cache = path.join(CACHE_DIR, `${ep}.html`);
    let html = null;
    if (!refresh && fs.existsSync(cache)) {
      const cached = fs.readFileSync(cache, 'utf-8');
      if (cached.includes('</html>')) html = cached;
    }
    if (!html) {
      try {
        html = await fetchWithTimeout(`${BASE_URL}/${ep}.html`, 45000);
        if (!html.includes('</html>')) {
          console.error(`  ${ep} 下载不完整，跳过（网络可能受限）`);
          continue;
        }
        fs.writeFileSync(cache, html, 'utf-8');
      } catch (e) {
        console.error(`  ${ep} 下载失败: ${e.message}`);
        continue;
      }
    }
    const items = parseHtml(html, ep);
    byEp.set(ep, items);
    console.error(`  ${ep}: ${items.length} 条`);
  }
  const merged = [...byEp.values()].flat();
  fs.writeFileSync(INDEX_FILE, JSON.stringify({ builtAt: new Date().toISOString(), items: merged }, null, 2), 'utf-8');
  return merged;
}

let indexData = null;
if (!refresh && fs.existsSync(INDEX_FILE)) {
  try {
    indexData = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf-8'));
  } catch { /* 索引损坏则重建 */ }
}

if (!indexData || refresh) {
  console.error('构建/刷新倪师笔记索引（需要网络，国内直连 GitHub Pages 通常可用）...');
  const items = await buildIndex(indexData?.items || []);
  if (items.length === 0) {
    console.error('索引为空。无法检索倪师笔记。');
    process.exit(2);
  }
  indexData = { items };
}

// 打分：关键词命中次数 + 定档加权 + 口述类加权
const GRADE_WEIGHT = { '确定': 3, '可能': 1, '无法确定': 0, '未标注': 1 };
const CAT_WEIGHT = { '口述': 2, '板书': 1, '指代': 0, '小图': 0, '其他': 1 };

const scored = indexData.items
  .filter((x) => x.category !== '指代' && x.category !== '小图')
  .map((x) => {
    let score = 0;
    for (const kw of keywords) {
      if (x.text.includes(kw)) score += 4;
      if (x.meta.includes(kw)) score += 1;
    }
    // 全部关键词都命中额外加分
    if (keywords.every((kw) => x.text.includes(kw) || x.meta.includes(kw))) score += 5;
    score += (GRADE_WEIGHT[x.grade] ?? 1) + (CAT_WEIGHT[x.category] ?? 1);
    return { ...x, score };
  })
  .filter((x) => x.score >= 5)
  .sort((a, b) => b.score - a.score)
  .slice(0, limit);

const output = {
  关键词: keywords,
  索引条数: indexData.items.length,
  命中数: scored.length,
  引用: scored.map((x) => ({
    出处: `${x.ep} ${x.id}（${x.meta}）`,
    定档: x.grade,
    类别: x.category,
    原文: x.text,
    得分: x.score,
  })),
  提示: '引用时须标明出处与定档。「确定」=字幕或画面可核对；「可能」=有依据但细节存疑；「无法确定」=材料不足。',
};

if (asJson) {
  console.log(JSON.stringify(output, null, 2));
} else {
  console.log(`关键词：${keywords.join('、')} | 索引 ${output.索引条数} 条 | 命中 ${output.命中数} 条\n`);
  if (scored.length === 0) {
    console.log('没有命中。建议换用更贴近课堂口语的关键词（如「命宫」「四化」「格局」），或先用 --refresh 重建索引。');
  }
  for (const x of output.引用) {
    console.log(`[${x.定档}] ${x.出处} (${x.类别})`);
    console.log(`  ${x.原文.slice(0, 400)}${x.原文.length > 400 ? '…' : ''}`);
    console.log();
  }
  console.log(output.提示);
}
