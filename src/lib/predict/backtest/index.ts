/**
 * 回测库入口：五策略横向回测的纯函数实现，无 IO、无 Math.random。
 * 口径见 docs/design/30-predictor.md「回测协议（防泄漏）」。
 */

export { periodSeed, runBacktest } from './run';
export { EXPANSION_WARMUP, backtestWindows } from './windows';
export {
  PRIZE_LABELS,
  PRIZE_LEVELS,
  PRIZE_PROBABILITIES,
  PRIZE_PROBABILITY_TEXT,
  gradeTicket,
} from './prize';
export { MIN_EXPECTED_HITS, SIGMA_THRESHOLD, summarizeLevel, verdictOf } from './stats';
export type {
  BacktestInput,
  BacktestResult,
  BacktestWindow,
  BacktestWindowSize,
  LevelStats,
  PrizeLevel,
  StrategyStats,
  TicketPick,
  Verdict,
} from './types';
