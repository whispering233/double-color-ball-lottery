/**
 * 回测核心：纯函数，逐期按策略生成号码并与该期开奖比对。
 *
 * 入口只接收调用方切好的窗口（见 windows.ts），逐球可复现：同一窗口序列、
 * 同一策略、同一基准种子必然得到同一份统计结果。
 */

import { SEED_MAX, SEED_MIN, normalizeSeed } from '../rng';
import { STRATEGIES, generateTickets, seriesOf } from '../strategies';
import type { StrategyCode } from '../strategies/types';
import { PRIZE_LEVELS, gradeTicket } from './prize';
import { summarizeLevel } from './stats';
import type { BacktestInput, BacktestResult, StrategyStats } from './types';

/** 每期默认注数 */
export const DEFAULT_TICKETS_PER_PERIOD = 5;

/**
 * 每期种子：基准种子 + 该期下标，在合法种子区间内回绕。
 * 同一期在任何窗口模式下都拿到同一随机流起点，横向比较只差策略权重；
 * 同参数重复跑逐注一致。
 */
export function periodSeed(base: number, index: number): number {
  const span = SEED_MAX - SEED_MIN + 1;
  const offset = ((normalizeSeed(base) - SEED_MIN + index) % span + span) % span;
  return SEED_MIN + offset;
}

export function runBacktest(input: BacktestInput): BacktestResult {
  const ticketsPerPeriod = input.ticketsPerPeriod ?? DEFAULT_TICKETS_PER_PERIOD;
  if (!Number.isInteger(ticketsPerPeriod) || ticketsPerPeriod < 1) {
    throw new Error(`每期注数必须是正整数：${ticketsPerPeriod}`);
  }

  // 下标与 input.strategies 对齐，每项按奖级记命中注数
  const tallies: number[][] = input.strategies.map(() =>
    new Array<number>(PRIZE_LEVELS.length).fill(0),
  );

  let periods = 0;
  for (const window of input.windows) {
    const series = seriesOf(window.history);
    const seed = periodSeed(input.seed, window.drawIndex);
    for (let index = 0; index < input.strategies.length; index += 1) {
      const strategy: StrategyCode = input.strategies[index];
      const counts = tallies[index];
      for (const ticket of generateTickets({ strategy, series, count: ticketsPerPeriod, seed })) {
        const level = gradeTicket(ticket, window.actual);
        if (level !== null) counts[level - 1] += 1;
      }
    }
    periods += 1;
  }

  const tickets = periods * ticketsPerPeriod;
  const strategies: StrategyStats[] = input.strategies.map((strategy, index) => ({
    strategy,
    name: STRATEGIES[strategy].name,
    tickets,
    levels: PRIZE_LEVELS.map((level) => summarizeLevel(level, tallies[index][level - 1], tickets)),
  }));

  return { periods, ticketsPerPeriod, strategies };
}
