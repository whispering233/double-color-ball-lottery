/**
 * 回测的公共类型。口径见 docs/design/30-predictor.md「回测协议（防泄漏）」。
 */

import type { RedBlueDraw, StrategyCode } from '../strategies/types';

/** 奖级：1 为一等奖，6 为六等奖 */
export type PrizeLevel = 1 | 2 | 3 | 4 | 5 | 6;

/** 判定奖级所需的最小一注形状 */
export interface TicketPick {
  red: readonly number[];
  blue: number;
}

/** 一个回测窗口：history 严格早于 actual */
export interface BacktestWindow {
  /** 该窗口所预测期次在开奖序列中的下标（0 起），只用于派生每期种子 */
  drawIndex: number;
  history: readonly RedBlueDraw[];
  actual: RedBlueDraw;
}

/** 窗口长度：固定期数，或 'all' 表示扩张窗口 */
export type BacktestWindowSize = number | 'all';

/** 偏差判定：样本不足 / 与随机不可区分 / 偏离 3σ */
export type Verdict = 'insufficient' | 'indistinguishable' | 'deviation';

/** 单个奖级的统计 */
export interface LevelStats {
  level: PrizeLevel;
  /** 命中注数 */
  hits: number;
  /** 总注数 */
  tickets: number;
  /** 命中率 = hits / tickets */
  rate: number;
  /** 理论概率 */
  probability: number;
  /** 理论期望注数 = tickets × probability */
  expected: number;
  /** 偏差，以 √期望 为一个标准差 */
  sigma: number;
  verdict: Verdict;
}

/** 单个策略的回测结果 */
export interface StrategyStats {
  strategy: StrategyCode;
  name: string;
  /** 该策略的总注数 = 回测期数 × 每期注数 */
  tickets: number;
  /** 一等奖至六等奖，顺序固定 */
  levels: LevelStats[];
}

export interface BacktestInput {
  /** 已按 t 切好的窗口；history 严格早于 actual */
  windows: Iterable<BacktestWindow>;
  /** 参与回测的策略，顺序即结果顺序 */
  strategies: readonly StrategyCode[];
  /** 基准种子，每期实际种子由 periodSeed 推出 */
  seed: number;
  /** 每期注数，默认 5 */
  ticketsPerPeriod?: number;
}

export interface BacktestResult {
  /** 实际回测期数 */
  periods: number;
  ticketsPerPeriod: number;
  strategies: StrategyStats[];
}
