import { describe, expect, it } from 'vitest';
import { STRATEGY_CODES } from '../../src/lib/predict/strategies';
import {
  DEFAULT_WINDOW,
  MAX_QUERY_LENGTH,
  parseParams,
  serializeParams,
} from '../../src/views/predict/params';
import type { PredictParams } from '../../src/views/predict/params';

const FALLBACK_SEED = 20250101;

describe('查询串解析', () => {
  it('空查询串回退缺省：窗口 30、全部五种策略、回退种子', () => {
    expect(parseParams('', FALLBACK_SEED)).toEqual({
      window: DEFAULT_WINDOW,
      strategies: [...STRATEGY_CODES],
      seed: FALLBACK_SEED,
    });
  });

  it('识别合法窗口、策略子集与种子', () => {
    expect(parseParams('?n=100&s=ewma,freq&seed=42', FALLBACK_SEED)).toEqual({
      window: 100,
      strategies: ['freq', 'ewma'],
      seed: 42,
    });
    expect(parseParams('n=all&s=balance&seed=2147483646', FALLBACK_SEED)).toEqual({
      window: 'all',
      strategies: ['balance'],
      seed: 2147483646,
    });
  });

  it('非法窗口回退 30', () => {
    for (const raw of ['n=0', 'n=7', 'n=abc', 'n=', 'n=-30']) {
      expect(parseParams(`?${raw}`, FALLBACK_SEED).window).toBe(DEFAULT_WINDOW);
    }
  });

  it('未知策略代号被忽略，全部未知时为空集（空态）', () => {
    expect(parseParams(`?s=foo,freq,gapx,ewma&seed=9`, FALLBACK_SEED).strategies).toEqual([
      'freq',
      'ewma',
    ]);
    expect(parseParams(`?s=foo&seed=9`, FALLBACK_SEED).strategies).toEqual([]);
    expect(parseParams(`?s=&seed=9`, FALLBACK_SEED).strategies).toEqual([]);
  });

  it('非法种子回退且不报错', () => {
    for (const raw of ['seed=0', 'seed=-1', 'seed=2147483647', 'seed=abc', 'seed=1.5', 'seed=']) {
      expect(parseParams(`?${raw}`, FALLBACK_SEED).seed).toBe(FALLBACK_SEED);
    }
  });

  it('超过 200 字符的查询串整体回退缺省', () => {
    const longQuery = `?s=${'random,'.repeat(40)}&n=50&seed=7`;
    expect(longQuery.length).toBeGreaterThan(MAX_QUERY_LENGTH);
    expect(parseParams(longQuery, FALLBACK_SEED)).toEqual({
      window: DEFAULT_WINDOW,
      strategies: [...STRATEGY_CODES],
      seed: FALLBACK_SEED,
    });
  });
});

describe('查询串序列化', () => {
  it('序列化后再解析得到同一结果', () => {
    const cases: PredictParams[] = [
      { window: 30, strategies: [...STRATEGY_CODES], seed: 1 },
      { window: 50, strategies: ['freq', 'ewma'], seed: 2147483646 },
      { window: 100, strategies: ['balance'], seed: 20250101 },
      { window: 'all', strategies: [], seed: 7 },
    ];
    for (const params of cases) {
      const query = serializeParams(params);
      expect(query.length).toBeLessThanOrEqual(MAX_QUERY_LENGTH);
      expect(parseParams(`?${query}`, FALLBACK_SEED)).toEqual(params);
    }
  });

  it('序列化为固定参数顺序 n → s → seed', () => {
    expect(serializeParams({ window: 'all', strategies: ['freq', 'gap'], seed: 42 })).toBe(
      'n=all&s=freq,gap&seed=42',
    );
  });
});
