/**
 * 用 data/draws.json 的 3422 期快照复算 docs/design/30-predictor.md「实现证据基线」。
 *
 * 快照 = 前 3422 期（2003001 – 2026025，与 data/reference/ssq_history.csv 逐期一致）。
 * 固定窗口 100：3322 期 × 5 注 = 16,610 注/策略；
 * 扩张窗口：预热 30 期，3392 期 × 5 注 = 16,960 注/策略。
 * 五策略共用基准种子 SEED_MIN（即 1），每期种子 = 1 + 该期下标。
 */

import { describe, expect, it } from 'vitest';
import drawsFile from '../../data/draws.json';
import { backtestWindows, runBacktest } from '../../src/lib/predict/backtest';
import type { BacktestResult, StrategyStats } from '../../src/lib/predict/backtest/types';
import { SEED_MIN } from '../../src/lib/predict/rng';
import { STRATEGY_CODES } from '../../src/lib/predict/strategies';
import type { RedBlueDraw } from '../../src/lib/predict/strategies/types';

const SNAPSHOT: RedBlueDraw[] = (drawsFile.draws as RedBlueDraw[]).slice(0, 3422);

function strategyOf(result: BacktestResult, code: string): StrategyStats {
  const found = result.strategies.find((strategy) => strategy.strategy === code);
  if (found === undefined) throw new Error(`回测结果里缺少策略 ${code}`);
  return found;
}

describe('3422 期快照 · 固定窗口 100', () => {
  const result = runBacktest({
    windows: backtestWindows(SNAPSHOT, 100),
    strategies: [...STRATEGY_CODES],
    seed: SEED_MIN,
  });

  it('3322 期 × 5 注 = 16,610 注/策略，五策略共 83,050 注', () => {
    expect(SNAPSHOT).toHaveLength(3422);
    expect(result.periods).toBe(3322);
    expect(result.ticketsPerPeriod).toBe(5);
    for (const strategy of result.strategies) {
      expect(strategy.tickets).toBe(16610);
    }
    expect(result.strategies.reduce((sum, strategy) => sum + strategy.tickets, 0)).toBe(83050);
  });

  it('频率加权四/五/六等奖命中与文档基线同量级', () => {
    const freq = strategyOf(result, 'freq');
    // 文档基线：四等 9（期望 7.21）、五等 126（期望 128.86）、六等 971（期望 978.21）
    expect(freq.levels[3].hits).toBeGreaterThanOrEqual(4);
    expect(freq.levels[3].hits).toBeLessThanOrEqual(16);
    expect(freq.levels[4].hits).toBeGreaterThanOrEqual(100);
    expect(freq.levels[4].hits).toBeLessThanOrEqual(160);
    expect(freq.levels[5].hits).toBeGreaterThanOrEqual(900);
    expect(freq.levels[5].hits).toBeLessThanOrEqual(1060);
  });

  it('六等奖命中率与 5.8893% 的偏差可解释（|偏差| < 3σ）', () => {
    for (const strategy of result.strategies) {
      const sixth = strategy.levels[5];
      expect(sixth.expected).toBeCloseTo(978.21, 1);
      expect(Math.abs(sixth.rate - 0.058893)).toBeLessThan(0.006);
      expect(sixth.verdict).toBe('indistinguishable');
      expect(Math.abs(sixth.sigma)).toBeLessThan(3);
    }
  });

  it('一～三等奖期望不足 5 注，标注样本不足', () => {
    for (const strategy of result.strategies) {
      for (const level of strategy.levels.slice(0, 3)) {
        expect(level.expected).toBeLessThan(5);
        expect(level.verdict).toBe('insufficient');
      }
    }
  });
});

describe('3422 期快照 · 扩张窗口（all）', () => {
  it('预热 30 期 → 3392 期 × 5 注 = 16,960 注/策略', () => {
    const result = runBacktest({
      windows: backtestWindows(SNAPSHOT, 'all'),
      strategies: [...STRATEGY_CODES],
      seed: SEED_MIN,
    });

    expect(result.periods).toBe(3392);
    for (const strategy of result.strategies) {
      expect(strategy.tickets).toBe(16960);
    }
    for (const strategy of result.strategies) {
      const sixth = strategy.levels[5];
      expect(Math.abs(sixth.rate - 0.058893)).toBeLessThan(0.003);
      expect(sixth.verdict).toBe('indistinguishable');
    }
  }, 300000);
});

describe('同参数重复回测', () => {
  it('同一窗口序列 + 同一策略 + 同一基准种子逐注一致', () => {
    const run = () =>
      runBacktest({
        windows: backtestWindows(SNAPSHOT, 100),
        strategies: ['freq'],
        seed: SEED_MIN,
      });
    expect(run()).toEqual(run());
  });
});
