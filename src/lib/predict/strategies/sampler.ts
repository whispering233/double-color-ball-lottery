/** 加权抽样：红球无放回、蓝球抽 1 个。 */

import type { Rng } from '../rng';

/** 红球号码上限 */
export const RED_MAX = 33;
/** 蓝球号码上限 */
export const BLUE_MAX = 16;
/** 每注红球个数 */
export const RED_COUNT = 6;

/**
 * 单次加权抽样，返回 1 起的号码。
 * 权重为 0 的号码不会被选中；浮点累加误差时回退到最后一个正权重号码。
 */
export function sampleWeighted(weights: number[], rng: Rng): number {
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  if (!(total > 0)) throw new Error('权重总和必须为正数');

  let point = rng.nextFloat() * total;
  let fallback = 0;
  for (let index = 0; index < weights.length; index += 1) {
    const weight = weights[index];
    if (weight <= 0) continue;
    fallback = index + 1;
    point -= weight;
    if (point < 0) return index + 1;
  }
  return fallback;
}

/** 红球无放回加权抽样：选中后权重归零再归一化，返回升序的 6 个号码 */
export function sampleRed(weights: number[], rng: Rng): number[] {
  const remaining = weights.slice();
  const picked: number[] = [];
  for (let index = 0; index < RED_COUNT; index += 1) {
    const number = sampleWeighted(remaining, rng);
    picked.push(number);
    remaining[number - 1] = 0;
  }
  return picked.sort((left, right) => left - right);
}
