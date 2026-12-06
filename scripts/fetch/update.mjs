/**
 * 增量更新：只抓第 1 页（最近 20 期），按期号合并进现有数据。
 * 数据无变化时不写盘，保证可重复运行。
 * 用法：pnpm data:update
 */

import { gzipSync } from 'node:zlib';
import { getJson } from './http.mjs';
import { normalizeRecord } from './normalize.mjs';
import { assertSane, mergeByIssue, readExisting, writeData } from './lib.mjs';

const PAGE_SIZE = 20;

function endpointUrl() {
  const endpoint =
    process.env.ZHCW_ENDPOINT ?? 'https://m.zhcw.com/clienth5.do';
  return (
    `${endpoint}?lottery=FC_SSQ&transactionType=300301` +
    '&src=0000100001%7C6000003060' +
    `&pageSize=${PAGE_SIZE}&pageNo=1`
  );
}

async function main() {
  const existing = await readExisting();
  if (existing === null) {
    console.error('未找到数据文件，请先运行 pnpm data:rebuild 做一次全量回填。');
    process.exitCode = 1;
    return;
  }

  const payload = await getJson(endpointUrl());
  const incoming = (payload.dataList ?? []).map(normalizeRecord);
  const merged = mergeByIssue(existing, incoming);
  assertSane(merged);

  const before = JSON.stringify(existing);
  const after = JSON.stringify(merged);
  const added = merged.length - existing.length;
  const updated = incoming.filter((record) => {
    const previous = existing.find((item) => item.issue === record.issue);
    return previous !== undefined && JSON.stringify(previous) !== JSON.stringify(record);
  }).length;

  if (before === after) {
    console.log(`无新数据（已是最新 ${existing.at(-1).issue}），未写盘。`);
    return;
  }

  const { meta, bytes } = await writeData(merged, {
    source: 'm.zhcw.com',
    fetchedAt: new Date().toISOString(),
  });
  const gzipBytes = gzipSync(Buffer.from(after)).length;

  console.log(`新增 ${added} 条，更新 ${updated} 条`);
  console.log(`期号区间：${meta.firstIssue} – ${meta.lastIssue}`);
  console.log(`文件体积：${Math.round(bytes / 1024)} KB（gzip ${Math.round(gzipBytes / 1024)} KB）`);
}

await main();
