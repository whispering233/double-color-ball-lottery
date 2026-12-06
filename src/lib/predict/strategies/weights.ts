/**
 * 五套策略的权重函数与结构约束。
 *
 * 统一规则：所有基础权重都加上平滑项 α，避免零概率导致某号码永不被选；
 * 权重下标 0 对应号码 1，长度等于号码上限（红球 33、蓝球 16）。
 */

import { frequencyOf, gapStats, oddEvenRatio, sumOf, zoneRatio } from '../../indicators';

/** 平滑项 α：任何号码的基础权重至少为 1 */
export const ALPHA = 1;

/** 近期衰减的半衰期（期） */
export const HALF_LIFE = 20;

/** 等权权重（已含平滑项） */
export function uniformWeights(max: number): number[] {
  return new Array<number>(max).fill(ALPHA);
}

/** 频率加权：窗口内出现次数 */
export function frequencyWeights(sequences: number[][], max: number): number[] {
  return frequencyOf(sequences, max).map((count) => count + ALPHA);
}

/** 遗漏回补：当前遗漏期数 */
export function gapWeights(sequences: number[][], max: number): number[] {
  return gapStats(sequences, max).map((stat) => stat.current + ALPHA);
}

/** 近期衰减：每往前一期权重乘 0.5^(1/20)，最近一期权重为 1 */
export function ewmaWeights(sequences: number[][], max: number): number[] {
  const decay = 0.5 ** (1 / HALF_LIFE);
  const weights = new Array<number>(max).fill(0);
  let factor = 1;
  for (let index = sequences.length - 1; index >= 0; index -= 1) {
    for (const value of sequences[index]) {
      if (value >= 1 && value <= max) weights[value - 1] += factor;
    }
    factor *= decay;
  }
  return weights.map((weight) => weight + ALPHA);
}

/** 均衡约束：和值 70–140、奇偶 2:4–4:2、三区（1–11 / 12–22 / 23–33）无空区 */
export function meetsBalance(red: number[]): boolean {
  const sum = sumOf(red);
  if (sum < 70 || sum > 140) return false;
  const { odd } = oddEvenRatio(red);
  if (odd < 2 || odd > 4) return false;
  return zoneRatio(red).every((count) => count > 0);
}
