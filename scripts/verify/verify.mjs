/**
 * 数据校验：不变量、连续性、校验和、快照比对。
 * 用法：pnpm data:verify [--file path/to/draws.json]
 * 任一失败即退出码 1，报告会指出具体期号。
 */

import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const DEFAULT_DATA = join(ROOT, 'data/draws.json');
const CSV_PATH = join(ROOT, 'data/reference/ssq_history.csv');

const MAX_DAY_GAP = 15;
/** 超过阈值的空档必须在此登记（起始期号→结束期号），新增须附开奖公告依据 */
const GAP_WHITELIST = new Set(['2020009->2020010']);

const DAY_MS = 86_400_000;
const toTime = (date) => Date.parse(`${date}T00:00:00Z`);

/** 校验期号唯一且严格升序 */
function checkOrder(draws) {
  const errors = [];
  const seen = new Set();
  let previous = '';
  for (const record of draws) {
    const { issue } = record;
    if (seen.has(issue)) errors.push(`${issue} 期号重复`);
    seen.add(issue);
    if (previous && issue <= previous) errors.push(`${issue} 未严格升序（前一期 ${previous}）`);
    previous = issue;
  }
  return errors;
}

/** 校验红蓝球结构 */
function checkBalls(draws) {
  const errors = [];
  for (const { issue, red, blue } of draws) {
    if (!Array.isArray(red) || red.length !== 6) {
      errors.push(`${issue} 红球数量不是 6`);
      continue;
    }
    if (new Set(red).size !== 6) errors.push(`${issue} 红球重复`);
    if (red.some((n) => !Number.isInteger(n) || n < 1 || n > 33)) {
      errors.push(`${issue} 红球越界`);
    }
    if (red.some((n, i) => i > 0 && n <= red[i - 1])) errors.push(`${issue} 红球未升序`);
    if (!Number.isInteger(blue) || blue < 1 || blue > 16) errors.push(`${issue} 蓝球越界`);
  }
  return errors;
}

/** 校验奖级与缺失语义 */
function checkPrizes(draws) {
  const errors = [];
  for (const { issue, prizes, pool, partial } of draws) {
    if (prizes !== null) {
      if (!Array.isArray(prizes) || prizes.length !== 6) {
        errors.push(`${issue} 奖级不是 6 项`);
      } else if (prizes.some((item) => !Array.isArray(item) || item.length !== 2)) {
        errors.push(`${issue} 奖级元素不是 [注数, 金额]`);
      } else if (prizes.some(([count, money]) => count < 0 || money < 0)) {
        errors.push(`${issue} 奖级出现负值`);
      }
    }
    if (pool === null && prizes !== null) errors.push(`${issue} 奖池缺失但奖级存在`);
    if ((pool === null && prizes === null) !== partial) {
      errors.push(`${issue} partial 与缺失字段不一致`);
    }
  }
  return errors;
}

/** 校验期号年份与日期年份一致，且同一年内序号递增 */
function checkYears(draws) {
  const errors = [];
  for (const { issue, date } of draws) {
    if (issue.slice(0, 4) !== date.slice(0, 4)) {
      errors.push(`${issue} 与开奖日期 ${date} 的年份不一致`);
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) errors.push(`${issue} 日期格式非法`);
  }
  return errors;
}

/** 校验日期连续性：间隔超阈值且不在白名单时报警 */
function checkGaps(draws) {
  const errors = [];
  const gaps = [];
  for (let i = 1; i < draws.length; i += 1) {
    const previous = draws[i - 1];
    const current = draws[i];
    const days = Math.round((toTime(current.date) - toTime(previous.date)) / DAY_MS);
    if (days <= MAX_DAY_GAP) continue;
    const key = `${previous.issue}->${current.issue}`;
    if (GAP_WHITELIST.has(key)) {
      gaps.push(`${key} ${days} 天（白名单）`);
      continue;
    }
    errors.push(`${key} 间隔 ${days} 天，超过 ${MAX_DAY_GAP} 天阈值且未登记白名单`);
  }
  return { errors, gaps };
}

/** 校验和：检出非抓取写入 */
function checkChecksum(draws, meta) {
  const actual = createHash('sha256').update(JSON.stringify(draws)).digest('hex');
  if (meta?.checksum && meta.checksum !== actual) {
    return [`checksum 不匹配：meta=${meta.checksum.slice(0, 12)} 实际=${actual.slice(0, 12)}`];
  }
  return [];
}

/** 解析校验快照（仅号码） */
export function parseSnapshot(text) {
  const map = new Map();
  const lines = text.trim().split(/\r?\n/).slice(1);
  for (const line of lines) {
    const cells = line.split(',');
    if (cells.length < 9) continue;
    const raw = cells[0];
    const issue = raw.length === 5 ? `20${raw}` : raw;
    const red = cells.slice(2, 8).map(Number);
    map.set(issue, { red, blue: Number(cells[8]) });
  }
  return map;
}

/** 逐个期次比对号码 */
function checkSnapshot(draws, snapshot) {
  const errors = [];
  const byIssue = new Map(draws.map((record) => [record.issue, record]));
  let compared = 0;
  for (const [issue, expected] of snapshot) {
    const actual = byIssue.get(issue);
    if (!actual) {
      errors.push(`${issue} 快照中存在但数据中缺失`);
      continue;
    }
    compared += 1;
    const sameRed = actual.red.join(',') === expected.red.join(',');
    if (!sameRed || actual.blue !== expected.blue) {
      errors.push(`${issue} 号码与快照不一致`);
    }
  }
  return { errors, compared };
}

function parseArgs(argv) {
  const index = argv.indexOf('--file');
  return { file: index >= 0 ? argv[index + 1] : DEFAULT_DATA };
}

async function main() {
  const { file } = parseArgs(process.argv.slice(2));
  const data = JSON.parse(await readFile(file, 'utf8'));
  const draws = data.draws ?? [];
  const meta = data.meta ?? {};
  const snapshot = parseSnapshot(await readFile(CSV_PATH, 'utf8'));

  const { errors: gapErrors, gaps } = checkGaps(draws);
  const snapshotResult = checkSnapshot(draws, snapshot);

  const errors = [
    ...(meta.count === draws.length ? [] : [`meta.count=${meta.count} 与实际条数 ${draws.length} 不一致`]),
    ...checkOrder(draws),
    ...checkBalls(draws),
    ...checkPrizes(draws),
    ...checkYears(draws),
    ...gapErrors,
    ...checkChecksum(draws, meta),
    ...snapshotResult.errors,
  ];

  const partial = draws.filter((record) => record.partial);
  console.log(`数据文件：${file}`);
  console.log(`条数：${draws.length}（meta.count=${meta.count}）`);
  console.log(`期号区间：${draws[0]?.issue ?? '-'} – ${draws.at(-1)?.issue ?? '-'}`);
  console.log(`缺失期次（partial）：${partial.length} 期`);
  console.log(`快照比对：${snapshotResult.compared} 期`);
  for (const gap of gaps) console.log(`天数空档：${gap}`);

  if (errors.length > 0) {
    console.error(`\n校验失败 ${errors.length} 项：`);
    for (const error of errors.slice(0, 20)) console.error(`  - ${error}`);
    if (errors.length > 20) console.error(`  …… 另有 ${errors.length - 20} 项`);
    process.exitCode = 1;
    return;
  }
  console.log('\n校验通过：不变量、连续性、校验和、快照比对全部通过。');
}

await main();
