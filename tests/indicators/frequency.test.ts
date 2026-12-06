import { describe, expect, it } from 'vitest';
import {
  blueSequences,
  frequencyOf,
  gapStats,
  redSequences,
  sliceWindow,
} from '../../src/lib/indicators/frequency';
import type { DrawLike } from '../../src/lib/indicators/types';

const draw = (issue: string, red: number[], blue = 1): DrawLike => ({
  issue,
  date: '2026-01-01',
  red,
  blue,
});

describe('窗口切片', () => {
  const draws = [draw('1', []), draw('2', []), draw('3', [])];

  it("'all' 返回全部且不改动原数组", () => {
    const sliced = sliceWindow(draws, 'all');
    expect(sliced).toHaveLength(3);
    expect(sliced).not.toBe(draws);
  });

  it('按最近期数切片', () => {
    expect(sliceWindow(draws, 2).map((item) => item.issue)).toEqual(['2', '3']);
  });

  it('非法窗口返回空数组', () => {
    expect(sliceWindow(draws, 0)).toHaveLength(0);
    expect(sliceWindow(draws, Number.NaN)).toHaveLength(0);
  });
});

describe('频率', () => {
  it('统计每期出现次数，下标 0 对应号码 1', () => {
    const sequences = [
      [1, 2, 3, 4, 5, 6],
      [1, 2, 7, 8, 9, 10],
    ];
    const counts = frequencyOf(sequences, 33);
    expect(counts[0]).toBe(2);
    expect(counts[1]).toBe(2);
    expect(counts[6]).toBe(1);
    expect(counts).toHaveLength(33);
  });

  it('越界号码不计入', () => {
    const counts = frequencyOf([[34, 0, 1]], 33);
    expect(counts[0]).toBe(1);
    expect(counts.reduce((a, b) => a + b, 0)).toBe(1);
  });
});

describe('遗漏', () => {
  // 号码 1 出现在第 1 期，之后 4 期未出现
  const sequences = [[1], [2], [3], [4], [5]];

  it('当前遗漏为距今连续未出现期数', () => {
    const stat = gapStats(sequences, 5).find((item) => item.number === 1);
    expect(stat?.current).toBe(4);
    expect(stat?.max).toBe(4);
    expect(stat?.count).toBe(1);
  });

  it('最后一期出现时当前遗漏为 0', () => {
    const stat = gapStats(sequences, 5).find((item) => item.number === 5);
    expect(stat?.current).toBe(0);
  });

  it('平均遗漏与欲出机率按口径计算', () => {
    const stat = gapStats(sequences, 5).find((item) => item.number === 1);
    // N=5, c=1 → average=(5-1)/1=4，expectation=4/4=1
    expect(stat?.average).toBe(4);
    expect(stat?.expectation).toBe(1);
  });

  it('号码 4 出现在第 4 期时当前遗漏为 1', () => {
    const stat = gapStats(sequences, 5).find((item) => item.number === 4);
    // 号码 4 出现在第 4 期，当前遗漏 1
    expect(stat?.current).toBe(1);
  });

  it('窗口变化后出现次数与平均遗漏随之变化', () => {
    const full = gapStats(sequences, 5).find((item) => item.number === 1);
    const recent = gapStats(sliceWindow(sequences, 2), 5).find((item) => item.number === 1);
    expect(full?.count).toBe(1);
    expect(recent?.count).toBe(0);
    expect(full?.average).toBe(4);
    expect(recent?.average).toBe(2);
    expect(recent?.current).toBe(2);
  });
});

describe('序列提取', () => {
  const draws = [draw('1', [1, 2, 3, 4, 5, 6], 7), draw('2', [2, 3, 4, 5, 6, 7], 8)];

  it('红球序列', () => {
    expect(redSequences(draws)).toEqual([
      [1, 2, 3, 4, 5, 6],
      [2, 3, 4, 5, 6, 7],
    ]);
  });

  it('蓝球序列', () => {
    expect(blueSequences(draws)).toEqual([[7], [8]]);
    const stats = gapStats(blueSequences(draws), 16);
    expect(stats).toHaveLength(16);
    expect(stats[6].current).toBe(1);
    expect(stats[7].current).toBe(0);
  });
});
