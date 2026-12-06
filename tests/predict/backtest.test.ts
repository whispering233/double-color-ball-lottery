/**
 * 回测的口径测试：奖级判定、理论概率、偏差判定、切窗与防泄漏。
 * 3422 期快照上的注数与命中复算见 backtest-baseline.test.ts。
 */

import { describe, expect, it } from 'vitest';
import {
  PRIZE_LEVELS,
  PRIZE_PROBABILITIES,
  PRIZE_PROBABILITY_TEXT,
  backtestWindows,
  gradeTicket,
  periodSeed,
  runBacktest,
  summarizeLevel,
  verdictOf,
} from '../../src/lib/predict/backtest';
import type {
  BacktestResult,
  BacktestWindow,
  BacktestWindowSize,
  PrizeLevel,
} from '../../src/lib/predict/backtest/types';
import { SEED_MAX, SEED_MIN } from '../../src/lib/predict/rng';
import { STRATEGY_CODES } from '../../src/lib/predict/strategies';
import type { RedBlueDraw } from '../../src/lib/predict/strategies/types';
import {
  formatCount,
  formatRate,
  formatSigma,
  levelCell,
  verdictSummary,
  withRandomBaseline,
} from '../../src/views/predict/backtest';

/** 固定序列的假数据：只为回测提供形态稳定的输入 */
function syntheticDraws(count: number): RedBlueDraw[] {
  const draws: RedBlueDraw[] = [];
  let state = 20250101;
  for (let index = 0; index < count; index += 1) {
    const red = new Set<number>();
    while (red.size < 6) {
      state = (Math.imul(state, 1103515245) + 12345) >>> 0;
      red.add((state % 33) + 1);
    }
    draws.push({ red: [...red].sort((left, right) => left - right), blue: (state % 16) + 1 });
  }
  return draws;
}

/**
 * 越界即抛错的窗口探针：只暴露 [start, end) 区间。
 * 底层仍握着完整数组，因此任何读到第 end 期及以后的访问都会当场抛错，
 * 而不只是读到 undefined。
 */
function probeWindow(
  all: readonly RedBlueDraw[],
  start: number,
  end: number,
): readonly RedBlueDraw[] {
  const length = end - start;
  return new Proxy(all.slice(), {
    get(target, key, receiver) {
      if (key === 'length') return length;
      if (typeof key === 'string' && /^\d+$/.test(key)) {
        const offset = Number(key);
        if (offset >= length) {
          throw new Error(`越过窗口读取第 ${start + offset + 1} 期（窗口止于第 ${end} 期）`);
        }
        return Reflect.get(target, start + offset, receiver);
      }
      return Reflect.get(target, key, receiver);
    },
  });
}

/** 收集窗口；扩张窗口复用同一个数组，必须复制后再保存 */
function collectWindows(
  draws: readonly RedBlueDraw[],
  size: BacktestWindowSize,
): BacktestWindow[] {
  const windows: BacktestWindow[] = [];
  for (const window of backtestWindows(draws, size)) {
    windows.push({ ...window, history: window.history.slice() });
  }
  return windows;
}

const actual: RedBlueDraw = { red: [1, 2, 3, 4, 5, 6], blue: 7 };

describe('奖级判定', () => {
  const cases: [string, number[], number, PrizeLevel | null][] = [
    ['6 红 + 蓝', [1, 2, 3, 4, 5, 6], 7, 1],
    ['6 红蓝错', [1, 2, 3, 4, 5, 6], 8, 2],
    ['5 红 + 蓝', [1, 2, 3, 4, 5, 13], 7, 3],
    ['5 红蓝错', [1, 2, 3, 4, 5, 13], 8, 4],
    ['4 红 + 蓝', [1, 2, 3, 4, 25, 26], 7, 4],
    ['4 红蓝错', [1, 2, 3, 4, 25, 26], 8, 5],
    ['3 红 + 蓝', [1, 2, 3, 25, 26, 27], 7, 5],
    ['3 红蓝错', [1, 2, 3, 25, 26, 27], 8, null],
    ['2 红 + 蓝', [1, 2, 25, 26, 27, 28], 7, 6],
    ['0 红 + 蓝', [28, 29, 30, 31, 32, 33], 7, 6],
    ['0 红蓝错', [28, 29, 30, 31, 32, 33], 8, null],
  ];

  for (const [name, red, blue, expected] of cases) {
    it(`${name} → ${expected === null ? '未中奖' : `${expected} 等奖`}`, () => {
      expect(gradeTicket({ red, blue }, actual)).toBe(expected);
    });
  }
});

describe('理论概率', () => {
  it('六个奖级都是 33 选 6 × 16 选 1 的组合数换算', () => {
    expect(PRIZE_PROBABILITIES[1] * 17721088).toBeCloseTo(1, 10);
    expect(PRIZE_PROBABILITIES[2] * 1181406).toBeCloseTo(1, 10);
    expect(PRIZE_PROBABILITIES[3] * 109389).toBeCloseTo(1, 10);
    expect(PRIZE_PROBABILITIES[4] * 2302.9).toBeCloseTo(1, 10);
    expect(PRIZE_PROBABILITIES[5] * 128.9).toBeCloseTo(1, 10);
  });

  it('六等奖是 5.8893%，不是「蓝球命中」的 1/16', () => {
    expect(PRIZE_PROBABILITIES[6]).toBeCloseTo(0.058893, 6);
    expect(PRIZE_PROBABILITIES[6]).not.toBeCloseTo(1 / 16, 3);
    expect(PRIZE_PROBABILITY_TEXT[6]).toBe('5.8893%');
  });

  it('界面展示文本与概率一一对应', () => {
    expect(PRIZE_PROBABILITY_TEXT[1]).toBe('1/17,721,088');
    expect(PRIZE_PROBABILITY_TEXT[4]).toBe('1/2,302.9');
    expect(PRIZE_PROBABILITY_TEXT[5]).toBe('1/128.9');
    expect(PRIZE_LEVELS).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

describe('偏差判定', () => {
  it('期望低于 5 注标样本不足，|偏差| < 3σ 记为与随机不可区分', () => {
    const first = summarizeLevel(1, 0, 16610);
    expect(first.expected).toBeLessThan(5);
    expect(first.verdict).toBe('insufficient');

    const fourth = summarizeLevel(4, 9, 16610);
    expect(fourth.expected).toBeCloseTo(7.213, 3);
    expect(fourth.sigma).toBeCloseTo(0.665, 2);
    expect(fourth.verdict).toBe('indistinguishable');

    const sixth = summarizeLevel(6, 971, 16610);
    expect(sixth.expected).toBeCloseTo(978.21, 1);
    expect(sixth.sigma).toBeCloseTo(-0.231, 2);
    expect(sixth.rate).toBeCloseTo(0.058459, 5);
    expect(sixth.verdict).toBe('indistinguishable');
  });

  it('偏差达到 3σ 即判为偏离', () => {
    expect(verdictOf(2.99, 100)).toBe('indistinguishable');
    expect(verdictOf(-3, 100)).toBe('deviation');
    expect(verdictOf(99, 4.9)).toBe('insufficient');
    // 100,000 注的六等奖期望 5,889.3 注，多中 311 注即超出 4σ
    expect(summarizeLevel(6, 6200, 100000).verdict).toBe('deviation');
  });

  it('零注数不产生 NaN', () => {
    const empty = summarizeLevel(6, 0, 0);
    expect(empty.rate).toBe(0);
    expect(empty.expected).toBe(0);
    expect(empty.sigma).toBe(0);
    expect(empty.verdict).toBe('insufficient');
  });
});

describe('每期种子', () => {
  it('基准种子 + 该期下标，落在合法区间并在边界回绕', () => {
    expect(periodSeed(SEED_MIN, 0)).toBe(SEED_MIN);
    expect(periodSeed(SEED_MIN, 1)).toBe(SEED_MIN + 1);
    expect(periodSeed(SEED_MAX, 1)).toBe(SEED_MIN);
    for (let index = 0; index < 4000; index += 1) {
      const seed = periodSeed(20250101, index);
      expect(seed).toBeGreaterThanOrEqual(SEED_MIN);
      expect(seed).toBeLessThanOrEqual(SEED_MAX);
      expect(Number.isInteger(seed)).toBe(true);
    }
  });
});

describe('切窗', () => {
  const draws = syntheticDraws(140);

  it('固定窗口从第 W+1 期开始，history 严格早于当期', () => {
    const windows = collectWindows(draws, 30);
    expect(windows).toHaveLength(110);
    expect(windows[0].actual).toBe(draws[30]);
    expect(windows[0].history).toHaveLength(30);
    expect(windows[0].history[0]).toBe(draws[0]);
    expect(windows[0].history.at(-1)).toBe(draws[29]);
    expect(windows.at(-1)?.actual).toBe(draws.at(-1));
    expect(windows.at(-1)?.history.at(-1)).toBe(draws[138]);

    for (let index = 0; index < windows.length; index += 1) {
      const t = 30 + index;
      expect(windows[index].history).not.toContain(draws[t]);
    }
  });

  it('扩张窗口预热 30 期后使用全部前缀', () => {
    const windows = collectWindows(draws, 'all');
    expect(windows).toHaveLength(110);
    expect(windows[0].actual).toBe(draws[30]);
    expect(windows[0].history).toHaveLength(30);
    const last = windows.at(-1);
    expect(last?.history).toHaveLength(139);
    expect(last?.history[0]).toBe(draws[0]);
    expect(last?.history.at(-1)).toBe(draws[138]);
  });

  it('非法窗口期数抛错', () => {
    expect(() => collectWindows(draws, 0)).toThrow('窗口期数必须是正整数');
    expect(() => collectWindows(draws, 2.5)).toThrow('窗口期数必须是正整数');
  });
});

describe('防泄漏', () => {
  it('探针数组在越界时抛错', () => {
    const draws = syntheticDraws(80);
    const armed = probeWindow(draws, 0, 30);
    expect(armed).toHaveLength(30);
    expect(armed[29]).toBe(draws[29]);
    expect(() => armed[30]).toThrow('越过窗口');
  });

  it('回测只读窗口内的期次，读第 t 期及以后即抛错', () => {
    const draws = syntheticDraws(160);
    const windows: BacktestWindow[] = [];
    for (let t = 60; t < 160; t += 1) {
      windows.push({ drawIndex: t, history: probeWindow(draws, t - 60, t), actual: draws[t] });
    }

    const result = runBacktest({
      windows,
      strategies: [...STRATEGY_CODES],
      seed: 1,
      ticketsPerPeriod: 2,
    });

    expect(result.periods).toBe(100);
    expect(result.strategies.map((strategy) => strategy.tickets)).toEqual([200, 200, 200, 200, 200]);
  });
});

describe('回测汇总', () => {
  const draws = syntheticDraws(140);

  it('同参数逐注可复现，换种子结果变化', () => {
    const first = runBacktest({
      windows: backtestWindows(draws, 30),
      strategies: [...STRATEGY_CODES],
      seed: 20250101,
    });
    const again = runBacktest({
      windows: backtestWindows(draws, 30),
      strategies: [...STRATEGY_CODES],
      seed: 20250101,
    });
    const other = runBacktest({
      windows: backtestWindows(draws, 30),
      strategies: [...STRATEGY_CODES],
      seed: 20250102,
    });

    expect(again).toEqual(first);
    expect(other).not.toEqual(first);
  });

  it('总注数 = 期数 × 每期注数，各奖级与注数口径一致', () => {
    const result = runBacktest({
      windows: backtestWindows(draws, 30),
      strategies: ['random', 'freq'],
      seed: 7,
      ticketsPerPeriod: 3,
    });

    expect(result.periods).toBe(110);
    expect(result.ticketsPerPeriod).toBe(3);
    expect(result.strategies.map((strategy) => strategy.tickets)).toEqual([330, 330]);
    expect(result.strategies.map((strategy) => strategy.name)).toEqual(['纯随机', '频率加权']);
    for (const strategy of result.strategies) {
      expect(strategy.levels.map((level) => level.level)).toEqual(PRIZE_LEVELS);
      expect(strategy.levels.every((level) => level.tickets === 330)).toBe(true);
      expect(strategy.levels.reduce((sum, level) => sum + level.hits, 0)).toBeLessThanOrEqual(330);
    }
  });

  it('每期注数必须是正整数', () => {
    expect(() =>
      runBacktest({ windows: [], strategies: ['random'], seed: 1, ticketsPerPeriod: 0 }),
    ).toThrow('每期注数必须是正整数');
    expect(() =>
      runBacktest({ windows: [], strategies: ['random'], seed: 1, ticketsPerPeriod: 2.5 }),
    ).toThrow('每期注数必须是正整数');
  });
});

describe('回测区展示口径', () => {
  it('纯随机基线始终在第一列', () => {
    expect(withRandomBaseline([])).toEqual(['random']);
    expect(withRandomBaseline(['freq'])).toEqual(['random', 'freq']);
    expect(withRandomBaseline([...STRATEGY_CODES])).toEqual([...STRATEGY_CODES]);
  });

  it('计数与偏差格式化', () => {
    expect(formatCount(16610)).toBe('16,610');
    expect(formatCount(83050)).toBe('83,050');
    expect(formatCount(7)).toBe('7');
    expect(formatSigma(0.665)).toBe('+0.67σ');
    expect(formatSigma(-0.2306)).toBe('-0.23σ');
    expect(formatRate(0.058459)).toBe('5.8459%');
  });

  it('单元格：样本不足的奖级只显示命中注数', () => {
    expect(levelCell(summarizeLevel(1, 0, 16610))).toEqual({ hits: '0', detail: '样本不足' });
    expect(levelCell(summarizeLevel(6, 971, 16610))).toEqual({
      hits: '971',
      detail: '5.8459% · -0.23σ',
    });
  });

  it('一句话判定：可判断的奖级都在 3σ 内时记为与随机不可区分', () => {
    const tickets = 16610;
    const strategies = ['random', 'freq'].map((strategy) => ({
      strategy: strategy as 'random' | 'freq',
      name: strategy === 'random' ? '纯随机' : '频率加权',
      tickets,
      levels: PRIZE_LEVELS.map((level) =>
        summarizeLevel(level, Math.round(tickets * PRIZE_PROBABILITIES[level]), tickets),
      ),
    }));
    const result: BacktestResult = { periods: 3322, ticketsPerPeriod: 5, strategies };

    expect(verdictSummary(result)).toBe(
      '可判断的 6 项（策略 × 奖级）偏差都在 3σ 内，与随机不可区分。',
    );

    const deviated: BacktestResult = {
      ...result,
      strategies: result.strategies.map((strategy) => ({
        ...strategy,
        levels: strategy.levels.map((level) =>
          level.level === 6 ? summarizeLevel(6, level.hits + 400, tickets) : level,
        ),
      })),
    };
    expect(verdictSummary(deviated)).toContain('超出 3σ');
  });
});
