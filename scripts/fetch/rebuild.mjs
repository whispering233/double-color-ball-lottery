/**
 * 全量回填：抓取全部页并重建 data/draws.json。
 * 用法：pnpm data:rebuild
 */

import { getJson, sleep } from './http.mjs';
import { normalizeRecord } from './normalize.mjs';
import { assertSane, readExisting, writeData } from './lib.mjs';
import { gzipSync } from 'node:zlib';

const PAGE_SIZE = 20;
const MAX_PAGES = 200;
const PACE_MS = 250;
const MAX_CONSECUTIVE_FAILURES = 2;

function pageUrl(pageNo) {
  const endpoint =
    process.env.ZHCW_ENDPOINT ?? 'https://m.zhcw.com/clienth5.do';
  return (
    `${endpoint}?lottery=FC_SSQ&transactionType=300301` +
    '&src=0000100001%7C6000003060' +
    `&pageSize=${PAGE_SIZE}&pageNo=${pageNo}`
  );
}

async function main() {
  const started = Date.now();
  const records = [];
  let failures = 0;
  let pages = 0;

  for (let pageNo = 1; pageNo <= MAX_PAGES; pageNo += 1) {
    let payload;
    try {
      payload = await getJson(pageUrl(pageNo));
      failures = 0;
    } catch (error) {
      failures += 1;
      console.error(`第 ${pageNo} 页失败（${failures}/${MAX_CONSECUTIVE_FAILURES}）：${error.message}`);
      if (failures >= MAX_CONSECUTIVE_FAILURES) {
        console.error('连续失败达到上限，本次抓取中止，未改动数据文件。');
        process.exitCode = 1;
        return;
      }
      continue;
    }

    const list = payload.dataList ?? [];
    if (list.length === 0) break;
    pages += 1;
    for (const raw of list) records.push(normalizeRecord(raw));
    if (list.length < PAGE_SIZE) break;
    await sleep(PACE_MS);
  }

  const merged = [...new Map(records.map((r) => [r.issue, r])).values()].sort((a, b) =>
    a.issue.localeCompare(b.issue),
  );
  assertSane(merged);

  // 幂等：内容与现有文件一致时不写盘，保留原有 fetchedAt
  const existing = await readExisting();
  if (existing !== null && JSON.stringify(existing) === JSON.stringify(merged)) {
    console.log(`抓取完成：${pages} 页 / ${merged.length} 条，数据无变化，未写盘。`);
    return;
  }

  const { meta, bytes } = await writeData(merged, {
    source: 'm.zhcw.com',
    fetchedAt: new Date().toISOString(),
  });
  const gzipBytes = gzipSync(Buffer.from(JSON.stringify(merged))).length;

  console.log(`抓取完成：${pages} 页 / ${merged.length} 条`);
  console.log(`期号区间：${meta.firstIssue} – ${meta.lastIssue}`);
  console.log(`文件体积：${Math.round(bytes / 1024)} KB（gzip ${Math.round(gzipBytes / 1024)} KB）`);
  console.log(`耗时：${((Date.now() - started) / 1000).toFixed(1)} s`);
}

await main();
