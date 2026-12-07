#!/usr/bin/env node
// 构建倪师笔记检索索引（分批、可续传）
// 用法: node scripts/build_index.mjs [P01,P03,...]
// 不带参数时处理全部 17 集；带参数时只处理指定集。已缓存且完整的集自动跳过。
// 下载不完整不会破坏已有索引——只合并成功解析的集。

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const CACHE_DIR = path.join(__dirname, '..', 'references', 'nishi-notes');
const INDEX_FILE = path.join(__dirname, '..', 'references', 'nishi-index.json');
const BASE_URL = 'https://renhuai123.github.io/nishi-ziwei-biji/zuizhong';
const EPISODES = ['P01','P03','P05','P07','P09','P11','P13','P15','P17','P19','P21','P23','P25','P27','P29','P37','P48'];

const requested = process.argv[2] ? process.argv[2].split(/[,，]/).map((s) => s.trim()).filter(Boolean) : EPISODES;
fs.mkdirSync(CACHE_DIR, { recursive: true });

// 读取已有索引，按集分组保留
let existing = [];
if (fs.existsSync(INDEX_FILE)) {
  try { existing = JSON.parse(fs.readFileSync(INDEX_FILE, 'utf-8')).items || []; } catch { /* ignore */ }
}
const byEp = new Map();
for (const item of existing) {
  if (!byEp.has(item.ep)) byEp.set(item.ep, []);
  byEp.get(item.ep).push(item);
}

function parseHtml(html, ep) {
  const items = [];
  const re = /<tr id="(块\d+-说法\d+)">([\s\S]*?)<\/tr>/g;
  let m;
  while ((m = re.exec(html)) !== null) {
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
      id: m[1],
      meta,
      grade: ['确定','可能','无法确定'].includes(grade) ? grade : '未标注',
      category: catMatch ? catMatch[1] : '其他',
      text,
    });
  }
  return items;
}

async function fetchWithTimeout(url, timeoutMs = 40000) {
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

let ok = 0;
let fail = 0;
for (const ep of requested) {
  const cache = path.join(CACHE_DIR, `${ep}.html`);
  let html = null;
  if (fs.existsSync(cache)) {
    const cached = fs.readFileSync(cache, 'utf-8');
    if (cached.includes('</html>')) html = cached;
  }
  if (!html) {
    try {
      html = await fetchWithTimeout(`${BASE_URL}/${ep}.html`);
      if (!html.includes('</html>')) throw new Error('响应不完整');
      fs.writeFileSync(cache, html, 'utf-8');
    } catch (e) {
      console.error(`${ep} 失败: ${e.message}`);
      fail++;
      continue;
    }
  }
  const items = parseHtml(html, ep);
  if (items.length === 0) {
    console.error(`${ep} 解析到 0 条，跳过`);
    fail++;
    continue;
  }
  byEp.set(ep, items);
  ok++;
  console.error(`${ep}: ${items.length} 条`);
}

const merged = [...byEp.values()].flat();
fs.writeFileSync(INDEX_FILE, JSON.stringify({ builtAt: new Date().toISOString(), items: merged }, null, 2), 'utf-8');
console.error(`完成：成功 ${ok}，失败 ${fail}，索引共 ${merged.length} 条，覆盖 ${byEp.size} 集`);
