/**
 * 构建期准备数据产物：
 * 1. 把全量数据复制到 public/data/draws.json（按需加载）；
 * 2. 生成 src/lib/draws/generated.ts（清单 + 最近 100 期切片，构建期内联）。
 * 由 pnpm build 的 prebuild 钩子调用。
 */

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const SOURCE = join(ROOT, 'data/draws.json');
const PUBLIC_DIR = join(ROOT, 'public/data');
const GENERATED = join(ROOT, 'src/lib/draws/generated.ts');
const LATEST_COUNT = 100;

const bytes = await readFile(SOURCE);
const data = JSON.parse(bytes.toString('utf8'));

if (!Array.isArray(data.draws) || data.meta?.count !== data.draws.length) {
  throw new Error('数据文件的 meta.count 与实际条数不一致，拒绝生成构建产物');
}

const manifest = {
  source: data.meta.source,
  version: String(data.meta.checksum).slice(0, 8),
  schemaVersion: data.meta.schemaVersion,
  count: data.meta.count,
  firstIssue: data.meta.firstIssue,
  lastIssue: data.meta.lastIssue,
  fetchedAt: data.meta.fetchedAt,
};

await mkdir(PUBLIC_DIR, { recursive: true });
await writeFile(join(PUBLIC_DIR, 'draws.json'), bytes);

const latest = data.draws.slice(-LATEST_COUNT);
const generated = [
  '// 由 scripts/build/prepare-data.mjs 生成，请勿手工编辑。',
  '// 全量数据见 public/data/draws.json，页面按需加载。',
  "import type { DataManifest, Draw } from './types';",
  '',
  `export const manifest: DataManifest = ${JSON.stringify(manifest, null, 2)};`,
  '',
  `export const latestDraws: Draw[] = ${JSON.stringify(latest)};`,
  '',
].join('\n');

await writeFile(GENERATED, generated, 'utf8');

console.log(
  `数据产物：${manifest.count} 条（内联最近 ${latest.length} 期），版本 ${manifest.version}`,
);
