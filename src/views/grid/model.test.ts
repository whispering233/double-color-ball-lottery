/**
 * 走势网格模型的口径测试：遗漏以全量历史为基准，窗口只影响展示行数。
 * 期望值可用 data/draws.json 手工复算（见交付说明中的手算过程）。
 */

import { describe, expect, it } from 'vitest';
import drawsFile from '../../../data/draws.json';
import { buildGridRows, GRID_ROW_LIMIT, parseGridWindow } from './model';
import type { GridDraw, GridRow } from './model';

const fixture: GridDraw[] = [
  { issue: '2003001', date: '2003-02-23', red: [1, 2, 3, 4, 5, 6], blue: 1 },
  { issue: '2003002', date: '2003-02-26', red: [2, 7, 8, 9, 10, 11], blue: 2 },
  { issue: '2003003', date: '2003-03-02', red: [3, 8, 12, 13, 14, 15], blue: 1 },
];

/** 取指定期号的行；rowGap 下标 0 对应号码 01 */
function gapsOf(rows: GridRow[], issue: string): GridRow {
  const row = rows.find((candidate) => candidate.issue === issue);
  if (row === undefined) throw new Error(`缺少期号 ${issue}`);
  return row;
}

describe('buildGridRows', () => {
  const rows = buildGridRows(fixture, fixture.length);

  it('最新期在第一行，向下依次更早', () => {
    expect(rows.map((row) => row.issue)).toEqual(['2003003', '2003002', '2003001']);
  });

  it('命中率为 0 遗漏，未命中按连续缺失期数累计', () => {
    const latest = gapsOf(rows, '2003003');
    // 红球 03 在 2003003 出现；红球 01 上次出现是 2003001，中间隔 2003002 一期为第一次未出现
    expect(latest.redGaps[2]).toBe(0);
    expect(latest.redGaps[0]).toBe(2);
    // 红球 20 从未出现：从首期开始累计，2003003 为第 3 期
    expect(latest.redGaps[19]).toBe(3);
    expect(gapsOf(rows, '2003002').redGaps[19]).toBe(2);
    expect(gapsOf(rows, '2003001').redGaps[19]).toBe(1);
  });

  it('蓝球独立计算遗漏', () => {
    const latest = gapsOf(rows, '2003003');
    expect(latest.blueGaps[0]).toBe(0); // 蓝球 01：2003003 出现
    expect(gapsOf(rows, '2003002').blueGaps[0]).toBe(1); // 蓝球 01：自 2003001 起 1 期未出现
    expect(latest.blueGaps[1]).toBe(1); // 蓝球 02：2003002 出现
    expect(latest.blueGaps[15]).toBe(3); // 蓝球 16：从未出现
  });

  it('窗口只截取展示行，不改变已有格的遗漏值', () => {
    const windowed = buildGridRows(fixture, 2);
    expect(windowed.map((row) => row.issue)).toEqual(['2003003', '2003002']);
    expect(windowed[0]).toEqual(gapsOf(rows, '2003003'));
    expect(buildGridRows(fixture, 0)).toEqual([]);
  });
});

describe('parseGridWindow', () => {
  it('接受 30/50/100', () => {
    expect(parseGridWindow('30')).toBe(30);
    expect(parseGridWindow('50')).toBe(50);
    expect(parseGridWindow('100')).toBe(100);
  });

  it('缺省与非法值回退 30', () => {
    expect(parseGridWindow(null)).toBe(30);
    expect(parseGridWindow(undefined)).toBe(30);
    expect(parseGridWindow('')).toBe(30);
    expect(parseGridWindow('all')).toBe(30);
    expect(parseGridWindow('200')).toBe(30);
    expect(parseGridWindow(' 50')).toBe(30);
  });
});

describe('全量历史口径（data/draws.json 实算）', () => {
  const all = (drawsFile as { draws: GridDraw[] }).draws;
  const rows = buildGridRows(all, GRID_ROW_LIMIT);

  it('首行为最新一期，行数不超过 GRID_ROW_LIMIT', () => {
    expect(rows.length).toBe(Math.min(GRID_ROW_LIMIT, all.length));
    expect(rows[0].issue).toBe(all[all.length - 1].issue);
    expect(rows[1].issue).toBe(all[all.length - 2].issue);
  });

  it('三处抽样与手算一致', () => {
    // 红球 33：上次出现 2026136，2026137–2026140 连续 4 期未出现
    expect(gapsOf(rows, '2026140').redGaps[32]).toBe(4);
    // 红球 01：上次出现 2026112，2026113–2026120 连续 8 期未出现
    expect(gapsOf(rows, '2026120').redGaps[0]).toBe(8);
    // 蓝球 16：上次出现 2026108，2026109–2026140 连续 32 期未出现
    expect(gapsOf(rows, '2026140').blueGaps[15]).toBe(32);
  });

  it('命中格遗漏为 0', () => {
    expect(gapsOf(rows, '2026140').redGaps[0]).toBe(0); // 红球 01 在 2026140 出现
    expect(gapsOf(rows, '2026140').blueGaps[1]).toBe(0); // 蓝球 02 在 2026140 出现
  });
});
