#!/usr/bin/env node
// 紫微斗数排盘：调用 iztro 输出结构化命盘 JSON
// 用法: node scripts/paipan.mjs <公历日期 YYYY-MM-DD> <时辰索引 0-12> <性别 male|female> [--json]
// 时辰索引: 0=早子时(00-01), 1=丑(01-03), 2=寅(03-05), 3=卯(05-07), 4=辰(07-09), 5=巳(09-11),
//           6=午(11-13), 7=未(13-15), 8=申(15-17), 9=酉(17-19), 10=戌(19-21), 11=亥(21-23), 12=晚子时(23-24)

import { astro } from 'iztro';
import { Solar } from 'lunar-typescript';

const [, , date, timeIndexRaw, genderRaw, ...flags] = process.argv;

if (!date || timeIndexRaw === undefined || !genderRaw) {
  console.error('用法: node paipan.mjs <YYYY-MM-DD> <时辰索引0-12> <male|female> [--json]');
  process.exit(1);
}

const timeIndex = Number(timeIndexRaw);
const gender = genderRaw.toLowerCase();
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
  console.error('日期格式必须是 YYYY-MM-DD');
  process.exit(1);
}
if (!Number.isInteger(timeIndex) || timeIndex < 0 || timeIndex > 12) {
  console.error('时辰索引必须是 0 到 12 的整数');
  process.exit(1);
}
if (gender !== 'male' && gender !== 'female') {
  console.error('性别必须是 male 或 female');
  process.exit(1);
}

let chart;
try {
  chart = astro.bySolar(date, timeIndex, gender, true, 'zh-CN');
} catch (e) {
  console.error('排盘失败: ' + e.message);
  process.exit(1);
}

const TIME_NAMES = ['早子时','丑时','寅时','卯时','辰时','巳时','午时','未时','申时','酉时','戌时','亥时','晚子时'];
const TIME_RANGES = ['00:00–01:00','01:00–03:00','03:00–05:00','05:00–07:00','07:00–09:00','09:00–11:00','11:00–13:00','13:00–15:00','15:00–17:00','17:00–19:00','19:00–21:00','21:00–23:00','23:00–24:00'];

// 农历日期：按公历日期当天换算（晚子时仍属当天农历）
const [y, m, d] = date.split('-').map(Number);
let lunarText = '';
try {
  const l = Solar.fromYmdHms(y, m, d, 0, 0, 0).getLunar();
  lunarText = `${l.getYearInGanZhi()}年${l.getMonthInChinese()}月${l.getDayInChinese()}`;
} catch (e) {
  lunarText = '';
}

const simplifyStar = (s) => ({
  名称: s.name,
  亮度: s.brightness || '',
  四化: s.mutagen || '',
});

const palaces = chart.palaces.map((p) => ({
  宫位: p.name,
  天干: p.heavenlyStem,
  地支: p.earthlyBranch,
  是否身宫: p.isBodyPalace || false,
  主星: (p.majorStars || []).map(simplifyStar),
  辅星: (p.minorStars || []).map(simplifyStar),
  杂曜: (p.adjectiveStars || []).map(simplifyStar),
  长生12: p.changsheng12 || '',
  大限: p.decadal ? { 起: p.decadal.range?.[0], 止: p.decadal.range?.[1] } : null,
}));

// 四化汇总：从所有星曜的 mutagen 字段提取
const siHua = [];
for (const p of chart.palaces) {
  for (const star of [...(p.majorStars || []), ...(p.minorStars || [])]) {
    if (star.mutagen) {
      siHua.push({ 星曜: star.name, 四化: star.mutagen, 宫位: p.name });
    }
  }
}

// 命宫主星：解读时最重要的锚点
const mingPalace = palaces.find((p) => p.宫位 === '命宫') || palaces[0];
const shenPalace = palaces.find((p) => p.是否身宫);

const result = {
  输入: {
    公历日期: date,
    农历: lunarText,
    时辰: TIME_NAMES[timeIndex],
    时段: TIME_RANGES[timeIndex],
    时辰索引: timeIndex,
    性别: gender === 'male' ? '男' : '女',
  },
  基本: {
    生肖: chart.zodiac || '',
    星座: chart.sign || '',
    五行局: chart.fiveElementsClass || '',
    命主: chart.soul || '',
    身主: chart.body || '',
  },
  命宫主星: mingPalace.主星.map((s) => s.名称),
  身宫: shenPalace ? { 宫位: shenPalace.宫位, 主星: shenPalace.主星.map((s) => s.名称) } : null,
  四化汇总: siHua,
  十二宫: palaces,
};

if (flags.includes('--json')) {
  console.log(JSON.stringify(result, null, 2));
} else {
  console.log(`【紫微斗数命盘】${result.输入.公历日期} ${result.输入.时辰} ${result.输入.性别}`);
  console.log(`生肖 ${result.基本.生肖} | 星座 ${result.基本.星座} | 五行局 ${result.基本.五行局}`);
  console.log(`命主 ${result.基本.命主} | 身主 ${result.基本.身主}`);
  console.log(`\n命宫主星：${result.命宫主星.join('、') || '无主星'}`);
  if (result.身宫) console.log(`身宫：${result.身宫.宫位}（${result.身宫.主星.join('、') || '无主星'}）`);
  console.log(`\n四化：${siHua.map((x) => `${x.星曜}${x.四化}在${x.宫位}`).join('、') || '无'}`);
  console.log('\n十二宫：');
  for (const p of palaces) {
    const stars = [...p.主星, ...p.辅星].map((s) => `${s.名称}${s.亮度}${s.四化}`).join(' ');
    console.log(`  ${p.宫位} (${p.天干}${p.地支})${p.是否身宫 ? ' [身宫]' : ''}: ${stars || '—'}`);
  }
  console.log('\n完整 JSON 输出请加 --json 参数');
}
