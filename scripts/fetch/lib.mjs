/**
 * 数据文件读写与合并。
 * 事实源结构见 docs/db/10-db-draws.md。
 */

import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SCHEMA_VERSION = 1;
export const DATA_PATH = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../data/draws.json',
);

const PRIZE_TIERS = 6;

/**
 * 按期号升序去重合并；后者覆盖前者同名字段。
 * @param {any[]} existing
 * @param {any[]} incoming
 * @returns {any[]}
 */
export function mergeByIssue(existing, incoming) {
  const map = new Map();
  for (const record of existing) map.set(record.issue, record);
  for (const record of incoming) map.set(record.issue, record);
  return [...map.values()].sort((a, b) => a.issue.localeCompare(b.issue));
}

/**
 * 结构校验（不变量 1–6 的最小子集；完整校验在 data:verify）。
 * @param {any[]} draws
 */
export function assertSane(draws) {
  if (draws.length === 0) throw new Error('数据为空');
  let previousIssue = '';
  for (const record of draws) {
    const { issue, date, red, blue, prizes, partial, pool } = record;
    if (previousIssue && issue <= previousIssue) {
      throw new Error(`期号未严格升序：${previousIssue} → ${issue}`);
    }
    previousIssue = issue;
    if (!/^\d{7}$/.test(issue)) throw new Error(`非法期号：${issue}`);
    if (date.slice(0, 4) !== issue.slice(0, 4)) {
      throw new Error(`期号与年份不一致：${issue} / ${date}`);
    }
    if (!Array.isArray(red) || red.length !== 6 || new Set(red).size !== 6) {
      throw new Error(`${issue} 红球数量或重复`);
    }
    if (red.some((n, i) => i > 0 && n <= red[i - 1])) {
      throw new Error(`${issue} 红球未升序`);
    }
    if (!Number.isInteger(blue) || blue < 1 || blue > 16) {
      throw new Error(`${issue} 蓝球越界`);
    }
    if (prizes !== null && prizes.length !== PRIZE_TIERS) {
      throw new Error(`${issue} 奖级数量异常`);
    }
    if (partial !== (pool === null && prizes === null)) {
      throw new Error(`${issue} partial 与缺失字段不一致`);
    }
  }
}

/**
 * 把 draws 序列化成「每条一行」的 JSON，便于 diff。
 * @param {{meta: any, draws: any[]}} data
 * @returns {string}
 */
export function serialize(data) {
  const meta = JSON.stringify(data.meta, null, 2).replace(/\n/g, '\n  ');
  const rows = data.draws.map((record) => `    ${JSON.stringify(record)}`);
  return `{\n  "meta": ${meta},\n  "draws": [\n${rows.join(',\n')}\n  ]\n}\n`;
}

export function checksumOf(draws) {
  return createHash('sha256').update(JSON.stringify(draws)).digest('hex');
}

/**
 * @param {any[] | null} draws
 * @returns {Promise<any[] | null>}
 */
export async function readExisting() {
  try {
    const text = await readFile(DATA_PATH, 'utf8');
    return JSON.parse(text).draws ?? [];
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}

/**
 * 原子写：先写临时文件再重命名。
 * @param {any[]} draws
 * @param {{source: string, fetchedAt: string}} origin
 */
export async function writeData(draws, origin) {
  const meta = {
    schemaVersion: SCHEMA_VERSION,
    source: origin.source,
    fetchedAt: origin.fetchedAt,
    count: draws.length,
    firstIssue: draws[0].issue,
    lastIssue: draws[draws.length - 1].issue,
    checksum: checksumOf(draws),
    checksumAlgo: 'sha256(JSON.stringify(draws))',
  };
  const text = serialize({ meta, draws });
  await mkdir(dirname(DATA_PATH), { recursive: true });
  const tempPath = `${DATA_PATH}.tmp`;
  await writeFile(tempPath, text, 'utf8');
  await rename(tempPath, DATA_PATH);
  return { meta, bytes: Buffer.byteLength(text) };
}
