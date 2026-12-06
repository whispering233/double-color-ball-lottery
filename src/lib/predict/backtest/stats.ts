/**
 * 回测统计：命中率、理论期望与偏差（σ）。
 *
 * 命中次数近似服从泊松分布，标准差取 √期望，偏差记为 (观测 − 期望) / √期望。
 * 判定阈值见 docs/design/30-predictor.md 回测协议第 5 条。
 */

import { PRIZE_PROBABILITIES } from './prize';
import type { LevelStats, PrizeLevel, Verdict } from './types';

/** 理论期望低于该注数的奖级只标注「样本不足」，不参与偏差判断 */
export const MIN_EXPECTED_HITS = 5;

/** 偏差阈值：|偏差| < 3σ 记为「与随机不可区分」 */
export const SIGMA_THRESHOLD = 3;

export function verdictOf(sigma: number, expected: number): Verdict {
  if (expected < MIN_EXPECTED_HITS) return 'insufficient';
  if (Math.abs(sigma) < SIGMA_THRESHOLD) return 'indistinguishable';
  return 'deviation';
}

/** 汇总一个奖级：hits 为命中注数，tickets 为总注数 */
export function summarizeLevel(level: PrizeLevel, hits: number, tickets: number): LevelStats {
  const probability = PRIZE_PROBABILITIES[level];
  const expected = tickets * probability;
  const sigma = expected > 0 ? (hits - expected) / Math.sqrt(expected) : 0;
  return {
    level,
    hits,
    tickets,
    rate: tickets > 0 ? hits / tickets : 0,
    probability,
    expected,
    sigma,
    verdict: verdictOf(sigma, expected),
  };
}
