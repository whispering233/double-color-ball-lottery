/**
 * 校验脚本自测：为每条不变量各构造一个反例，断言校验会失败并报出期号。
 * 用法：pnpm data:verify:selftest
 */

import { execFile } from 'node:child_process';
import { readFile, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const HERE = dirname(fileURLToPath(import.meta.url));
const VERIFY = join(HERE, 'verify.mjs');
const DATA = join(HERE, '../../data/draws.json');

const base = JSON.parse(await readFile(DATA, 'utf8'));
const workDir = await mkdtemp(join(tmpdir(), 'ssq-verify-'));

const clone = () => JSON.parse(JSON.stringify(base));

const cases = [
  {
    name: 'meta.count 不一致',
    mutate: (data) => {
      data.meta.count = data.draws.length - 1;
    },
    expect: 'meta.count',
  },
  {
    name: '期号重复',
    mutate: (data) => {
      data.draws.push({ ...data.draws.at(-1) });
      data.meta.count = data.draws.length;
    },
    expect: '期号重复',
  },
  {
    name: '红球重复与越界',
    mutate: (data) => {
      data.draws[10].red = [1, 1, 2, 3, 4, 40];
    },
    expect: base.draws[10].issue,
  },
  {
    name: '奖级数量异常',
    mutate: (data) => {
      const target = data.draws.find((record) => record.prizes !== null);
      target.prizes = target.prizes.slice(0, 5);
    },
    expect: '奖级不是 6 项',
  },
  {
    name: 'partial 与缺失字段不一致',
    mutate: (data) => {
      const target = data.draws.find((record) => record.partial === false);
      target.partial = true;
    },
    expect: 'partial',
  },
  {
    name: '期号与日期年份不一致',
    mutate: (data) => {
      data.draws[100].date = '1999-01-01';
    },
    expect: '年份不一致',
  },
  {
    name: '日期空档超过阈值且未登记白名单',
    mutate: (data) => {
      data.draws[3].date = '2005-03-01';
    },
    expect: '间隔',
  },
  {
    name: 'checksum 被手工改动',
    mutate: (data) => {
      data.draws.at(-1).red = [1, 2, 3, 4, 5, 33];
    },
    expect: 'checksum',
  },
  {
    name: '号码与快照不一致',
    mutate: (data) => {
      const target = data.draws.find((record) => record.issue === '2026025');
      target.red = [1, 2, 3, 4, 5, 6];
    },
    expect: '快照不一致',
  },
];

let failed = 0;
for (const testCase of cases) {
  const data = clone();
  testCase.mutate(data);
  const file = join(workDir, `case-${cases.indexOf(testCase)}.json`);
  await writeFile(file, JSON.stringify(data), 'utf8');

  try {
    await run(process.execPath, [VERIFY, '--file', file]);
    console.error(`FAIL ${testCase.name}：校验未失败`);
    failed += 1;
  } catch (error) {
    const output = `${error.stdout ?? ''}${error.stderr ?? ''}`;
    const matched = output.includes(testCase.expect);
    if (matched) {
      console.log(`PASS ${testCase.name}`);
    } else {
      console.error(`FAIL ${testCase.name}：未报出「${testCase.expect}」`);
      failed += 1;
    }
  }
}

try {
  const { stdout } = await run(process.execPath, [VERIFY]);
  const ok = stdout.includes('校验通过');
  console.log(ok ? 'PASS 正常数据通过校验' : 'FAIL 正常数据未通过');
  if (!ok) failed += 1;
} catch (error) {
  console.error('FAIL 正常数据校验失败：', error.message);
  failed += 1;
}

console.log(`\n自测结果：${cases.length + 1 - failed}/${cases.length + 1} 通过`);
process.exitCode = failed === 0 ? 0 : 1;
