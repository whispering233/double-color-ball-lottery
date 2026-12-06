import { describe, expect, it } from 'vitest';
import {
  SEED_MAX,
  SEED_MIN,
  createRng,
  freshSeed,
  normalizeSeed,
} from '../../src/lib/predict/rng';

function take(seed: number, count: number): number[] {
  const rng = createRng(seed);
  return Array.from({ length: count }, () => rng.nextFloat());
}

describe('确定性随机源', () => {
  it('同种子的前 100 个输出完全一致', () => {
    expect(take(20250101, 100)).toEqual(take(20250101, 100));
  });

  it('相邻种子产生不同序列', () => {
    expect(take(20250101, 20)).not.toEqual(take(20250102, 20));
    expect(take(1, 20)).not.toEqual(take(2, 20));
  });

  it('输出落在 [0, 1) 且不调用 Math.random', () => {
    const original = Math.random;
    Math.random = () => {
      throw new Error('禁止使用 Math.random');
    };
    try {
      const rng = createRng(7);
      for (let index = 0; index < 200; index += 1) {
        const value = rng.nextFloat();
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThan(1);
      }
    } finally {
      Math.random = original;
    }
  });

  it('前 1000 个输出互不相同（不发生塌缩）', () => {
    expect(new Set(take(123, 1000)).size).toBe(1000);
  });

  it('种子归一化到 1–2147483646', () => {
    expect(normalizeSeed(0)).toBe(SEED_MIN);
    expect(normalizeSeed(-5)).toBe(SEED_MIN);
    expect(normalizeSeed(3.8)).toBe(3);
    expect(normalizeSeed(Number.NaN)).toBe(SEED_MIN);
    expect(normalizeSeed(Number.POSITIVE_INFINITY)).toBe(SEED_MIN);
    expect(normalizeSeed(SEED_MAX + 1)).toBe(SEED_MAX);
    expect(normalizeSeed(20250101)).toBe(20250101);
  });

  it('自动种子是合法区间内的整数', () => {
    for (let index = 0; index < 5; index += 1) {
      const seed = freshSeed();
      expect(Number.isInteger(seed)).toBe(true);
      expect(seed).toBeGreaterThanOrEqual(SEED_MIN);
      expect(seed).toBeLessThanOrEqual(SEED_MAX);
    }
  });
});
