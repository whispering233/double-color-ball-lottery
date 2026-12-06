/**
 * 奖级判定与理论概率。
 *
 * 概率按「33 选 6 × 16 选 1」= 17,721,088 种等可能组合换算，与
 * docs/design/30-predictor.md「奖级判定与理论概率」一致：
 * 一等 1/17,721,088｜二等 1/1,181,406｜三等 1/109,389｜四等 1/2,302.9｜
 * 五等 1/128.9｜六等 1/16.98（5.8893%）。
 * 六等奖不是 1/16（6.25%，那是「蓝球命中」）：蓝球命中且红球命中 ≥ 3 个时
 * 已归入更高奖级，剩下的组合只占 1,043,640 / 17,721,088。
 */

import type { RedBlueDraw } from '../strategies/types';
import type { PrizeLevel, TicketPick } from './types';

/** 一等奖至六等奖，顺序即界面展示顺序 */
export const PRIZE_LEVELS: PrizeLevel[] = [1, 2, 3, 4, 5, 6];

export const PRIZE_LABELS: Record<PrizeLevel, string> = {
  1: '一等奖',
  2: '二等奖',
  3: '三等奖',
  4: '四等奖',
  5: '五等奖',
  6: '六等奖',
};

export const PRIZE_PROBABILITIES: Record<PrizeLevel, number> = {
  1: 1 / 17721088,
  2: 1 / 1181406,
  3: 1 / 109389,
  4: 1 / 2302.9,
  5: 1 / 128.9,
  6: 0.058893,
};

/** 界面展示用的概率原文，避免浮点换算带来的尾数噪声 */
export const PRIZE_PROBABILITY_TEXT: Record<PrizeLevel, string> = {
  1: '1/17,721,088',
  2: '1/1,181,406',
  3: '1/109,389',
  4: '1/2,302.9',
  5: '1/128.9',
  6: '5.8893%',
};

/**
 * 判定一注号码的奖级，未中奖返回 null。
 * 四等奖 = 5 红 或 4 红 + 蓝；五等奖 = 4 红 或 3 红 + 蓝；
 * 六等奖 = 2/1/0 红 + 蓝。
 */
export function gradeTicket(pick: TicketPick, actual: RedBlueDraw): PrizeLevel | null {
  let redHits = 0;
  for (const number of pick.red) {
    if (actual.red.includes(number)) redHits += 1;
  }
  const blueHit = pick.blue === actual.blue;
  if (redHits === 6) return blueHit ? 1 : 2;
  if (redHits === 5) return blueHit ? 3 : 4;
  if (redHits === 4) return blueHit ? 4 : 5;
  if (redHits === 3) return blueHit ? 5 : null;
  return blueHit ? 6 : null;
}
