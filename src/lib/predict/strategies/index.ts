/**
 * 五套策略的注册表与出号入口。
 * 口径见 docs/design/30-predictor.md「五套策略」：统一平滑项 + 红球无放回加权抽样 + 蓝球单独抽样。
 */

import { createRng } from '../rng';
import type { Rng } from '../rng';
import { BLUE_MAX, RED_MAX, sampleRed, sampleWeighted } from './sampler';
import {
  ewmaWeights,
  frequencyWeights,
  gapWeights,
  meetsBalance,
  uniformWeights,
} from './weights';
import type {
  GenerateInput,
  RedBlueDraw,
  Strategy,
  StrategyCode,
  Ticket,
  Weights,
  WindowSeries,
} from './types';

/** 策略展示顺序 */
export const STRATEGY_CODES: StrategyCode[] = ['random', 'freq', 'gap', 'balance', 'ewma'];

/**
 * 约束策略的重采样上限。
 * 均衡约束单次抽中的概率约 63%，连续 200 次全部失败的概率可忽略。
 */
const MAX_RESEED_ATTEMPTS = 200;

export const STRATEGIES: Record<StrategyCode, Strategy> = {
  random: {
    code: 'random',
    name: '纯随机',
    weights: () => ({ red: uniformWeights(RED_MAX), blue: uniformWeights(BLUE_MAX) }),
  },
  freq: {
    code: 'freq',
    name: '频率加权',
    weights: (series) => ({
      red: frequencyWeights(series.red, RED_MAX),
      blue: frequencyWeights(series.blue, BLUE_MAX),
    }),
  },
  gap: {
    code: 'gap',
    name: '遗漏回补',
    weights: (series) => ({
      red: gapWeights(series.red, RED_MAX),
      blue: gapWeights(series.blue, BLUE_MAX),
    }),
  },
  balance: {
    code: 'balance',
    name: '均衡约束',
    weights: () => ({ red: uniformWeights(RED_MAX), blue: uniformWeights(BLUE_MAX) }),
    accept: meetsBalance,
  },
  ewma: {
    code: 'ewma',
    name: '近期衰减',
    weights: (series) => ({
      red: ewmaWeights(series.red, RED_MAX),
      blue: ewmaWeights(series.blue, BLUE_MAX),
    }),
  },
};

export function isStrategyCode(value: string): value is StrategyCode {
  return Object.prototype.hasOwnProperty.call(STRATEGIES, value);
}

/** 把按期次升序的开奖记录转成权重计算所需的号码序列 */
export function seriesOf(draws: readonly RedBlueDraw[]): WindowSeries {
  return {
    red: draws.map((draw) => draw.red),
    blue: draws.map((draw) => [draw.blue]),
  };
}

/** 按策略生成 count 注；同参数逐球可复现 */
export function generateTickets(input: GenerateInput): Ticket[] {
  const definition = STRATEGIES[input.strategy];
  const weights = definition.weights(input.series);
  const rng = createRng(input.seed);
  const tickets: Ticket[] = [];
  for (let index = 0; index < input.count; index += 1) {
    tickets.push(drawTicket(definition, weights, rng));
  }
  return tickets;
}

function drawTicket(definition: Strategy, weights: Weights, rng: Rng): Ticket {
  const blue = sampleWeighted(weights.blue, rng);
  for (let attempt = 0; attempt < MAX_RESEED_ATTEMPTS; attempt += 1) {
    const red = sampleRed(weights.red, rng);
    if (definition.accept === undefined || definition.accept(red)) {
      return { red, blue, strategy: definition.code };
    }
  }
  throw new Error(`结构约束在 ${MAX_RESEED_ATTEMPTS} 次重采样内未满足：${definition.code}`);
}
