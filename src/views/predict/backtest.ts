/**
 * 回测区的展示口径：选号清洗与数字格式化（纯函数，便于测试）。
 * 统计口径全部来自 lib/predict/backtest，这里只做「怎么显示」。
 */

import { PRIZE_LABELS } from '../../lib/predict/backtest';
import type { BacktestResult, LevelStats } from '../../lib/predict/backtest/types';
import { STRATEGY_CODES } from '../../lib/predict/strategies';
import type { StrategyCode } from '../../lib/predict/strategies/types';

/** 纯随机基线始终参与回测，且排在第一列 */
export function withRandomBaseline(selection: readonly StrategyCode[]): StrategyCode[] {
  const chosen = new Set<StrategyCode>(selection);
  chosen.add('random');
  return STRATEGY_CODES.filter((code) => chosen.has(code));
}

/** 千分位分组，避免依赖运行环境的 locale */
export function formatCount(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 偏差：带符号两位小数，单位 σ */
export function formatSigma(sigma: number): string {
  return `${sigma >= 0 ? '+' : '-'}${Math.abs(sigma).toFixed(2)}σ`;
}

/** 命中率：四位小数百分比（六等奖的量级需要 4 位才看得见差异） */
export function formatRate(rate: number): string {
  return `${(rate * 100).toFixed(4)}%`;
}

/** 奖级单元格：主行为命中注数，副行为「命中率 · 偏差 σ」或「样本不足」 */
export function levelCell(stats: LevelStats): { hits: string; detail: string } {
  return {
    hits: formatCount(stats.hits),
    detail: stats.verdict === 'insufficient' ? '样本不足' : `${formatRate(stats.rate)} · ${formatSigma(stats.sigma)}`,
  };
}

/**
 * 一句话总结偏差判定：只有理论期望 ≥ 5 注的奖级才参与判断，
 * 其余标注「样本不足」（判定阈值见 lib/predict/backtest/stats）。
 */
export function verdictSummary(result: BacktestResult): string {
  let judged = 0;
  const deviated: string[] = [];
  for (const strategy of result.strategies) {
    for (const level of strategy.levels) {
      if (level.verdict === 'insufficient') continue;
      judged += 1;
      if (level.verdict === 'deviation') {
        deviated.push(`${strategy.name}${PRIZE_LABELS[level.level]} ${formatSigma(level.sigma)}`);
      }
    }
  }
  if (judged === 0) return '各级理论期望都低于 5 注，样本不足，暂不做判断。';
  if (deviated.length === 0) {
    return `可判断的 ${judged} 项（策略 × 奖级）偏差都在 3σ 内，与随机不可区分。`;
  }
  const listed = deviated.slice(0, 3).join('、');
  return `有 ${deviated.length} 项偏差超出 3σ：${listed}${deviated.length > 3 ? ' 等' : ''}。`;
}
