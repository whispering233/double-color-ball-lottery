import { describe, expect, it } from 'vitest';
import {
  acValue,
  bigSmallRatio,
  consecutivePairs,
  mod012Ratio,
  oddEvenRatio,
  primeCompositeRatio,
  spanOf,
  sumOf,
  tailSum,
  zoneRatio,
} from '../../src/lib/indicators/structural';

describe('和值与跨度', () => {
  it('和值边界：最小 21、最大 183', () => {
    expect(sumOf([1, 2, 3, 4, 5, 6])).toBe(21);
    expect(sumOf([28, 29, 30, 31, 32, 33])).toBe(183);
  });

  it('跨度边界：最小 5、最大 32', () => {
    expect(spanOf([1, 2, 3, 4, 5, 6])).toBe(5);
    expect(spanOf([1, 2, 3, 4, 5, 33])).toBe(32);
  });
});

describe('AC 值', () => {
  it('边界：连续号 AC 为 0，几何分布号 AC 为 10', () => {
    expect(acValue([1, 2, 3, 4, 5, 6])).toBe(0);
    expect(acValue([1, 2, 4, 8, 16, 32])).toBe(10);
  });

  it('取值恒在 0–10', () => {
    const samples = [
      [1, 7, 12, 18, 25, 31],
      [2, 3, 9, 14, 22, 33],
      [5, 6, 7, 20, 21, 30],
    ];
    for (const red of samples) {
      const value = acValue(red);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(10);
    }
  });
});

describe('比例类指标', () => {
  const red = [1, 2, 3, 4, 5, 6];

  it('奇偶比', () => {
    expect(oddEvenRatio(red)).toEqual({ odd: 3, even: 3 });
    expect(oddEvenRatio([2, 4, 6, 8, 10, 12])).toEqual({ odd: 0, even: 6 });
  });

  it('大小比：≥17 记为大', () => {
    expect(bigSmallRatio(red)).toEqual({ big: 0, small: 6 });
    expect(bigSmallRatio([17, 18, 19, 20, 21, 22])).toEqual({ big: 6, small: 0 });
    expect(bigSmallRatio([16, 17, 1, 2, 3, 4])).toEqual({ big: 1, small: 5 });
  });

  it('三区比：1–11 / 12–22 / 23–33', () => {
    expect(zoneRatio(red)).toEqual([6, 0, 0]);
    expect(zoneRatio([1, 12, 23, 11, 22, 33])).toEqual([2, 2, 2]);
  });

  it('012 路', () => {
    expect(mod012Ratio(red)).toEqual([2, 2, 2]);
    expect(mod012Ratio([3, 6, 9, 12, 15, 18])).toEqual([6, 0, 0]);
  });

  it('质合比：1 计入合数', () => {
    expect(primeCompositeRatio([1, 2, 3, 4, 5, 6])).toEqual({ prime: 3, composite: 3 });
    expect(primeCompositeRatio([1, 4, 6, 8, 9, 10])).toEqual({ prime: 0, composite: 6 });
  });
});

describe('尾数与连号', () => {
  it('尾数和', () => {
    expect(tailSum([1, 2, 3, 4, 5, 6])).toBe(21);
    expect(tailSum([10, 20, 30, 11, 21, 31])).toBe(3);
  });

  it('连号对数：0 到 5', () => {
    expect(consecutivePairs([1, 2, 3, 4, 5, 6])).toBe(5);
    expect(consecutivePairs([1, 3, 5, 7, 9, 11])).toBe(0);
    expect(consecutivePairs([1, 2, 5, 6, 9, 10])).toBe(3);
  });
});
