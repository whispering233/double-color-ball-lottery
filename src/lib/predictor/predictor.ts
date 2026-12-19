/**
 * 预测算法：4 注时段频率 + 1 注周易卦数。口径见 docs/design/30-predictor.md。
 * 纯函数、无 IO；随机源可注入。
 */

import { hexagramByNumber } from '../hexagram';
import type { PeriodPrediction, PeriodRatio, PeriodSpec, PredictDraw, PredictionNote, RandomSource, ZhouyiPrediction } from './types';

export const MIN_DRAWS = 64;
export const POOL_BASE = 1000;
export const RED_MAX = 33;
export const BLUE_MAX = 16;

export const PERIOD_SPECS: readonly PeriodSpec[] = [
  { ratio: 1, label: '100%', name: '全时段预测' },
  { ratio: 0.75, label: '75%', name: '近75%时段预测' },
  { ratio: 0.5, label: '50%', name: '近50%时段预测' },
  { ratio: 0.25, label: '25%', name: '近25%时段预测' },
];

export const ZHOUYI_NAME = '周易卦数预测';

export function sliceCount(total: number, ratio: PeriodRatio): number {
  return ratio === 1 ? total : Math.floor(total * ratio);
}

/** 取最新（尾部）count 期；不改动原数组 */
export function sliceLatest<T>(draws: readonly T[], ratio: PeriodRatio): T[] {
  const count = sliceCount(draws.length, ratio);
  return draws.slice(draws.length - count);
}

/** 加权池：权重 = max(1, floor(freq / totalFreq × poolSize × totalCount))；totalFreq 为 0 时均匀回退 */
export function buildWeightedPool(
  frequencies: readonly number[],
  totalCount: number,
  poolSize = POOL_BASE,
): number[] {
  const pool: number[] = [];
  const totalFreq = frequencies.reduce((sum, count) => sum + count, 0);

  if (totalFreq === 0) {
    const each = Math.floor(poolSize / totalCount);
    for (let number = 1; number <= totalCount; number += 1) {
      for (let copy = 0; copy < each; copy += 1) pool.push(number);
    }
    return pool;
  }

  for (let number = 1; number <= totalCount; number += 1) {
    const freq = frequencies[number - 1] ?? 0;
    const weight = Math.max(1, Math.floor((freq / totalFreq) * poolSize * totalCount));
    for (let copy = 0; copy < weight; copy += 1) pool.push(number);
  }
  return pool;
}

export function positionFrequencies(slice: readonly PredictDraw[], position: number): number[] {
  const counts = Array.from({ length: RED_MAX }, () => 0);
  for (const draw of slice) {
    const value = draw.red[position];
    if (value !== undefined && value >= 1 && value <= RED_MAX) counts[value - 1] += 1;
  }
  return counts;
}

export function blueFrequencies(slice: readonly PredictDraw[]): number[] {
  const counts = Array.from({ length: BLUE_MAX }, () => 0);
  for (const draw of slice) {
    if (draw.blue >= 1 && draw.blue <= BLUE_MAX) counts[draw.blue - 1] += 1;
  }
  return counts;
}

/** 红球第 1–6 位各自的位置频率加权池（K = 33） */
export function buildPositionPools(slice: readonly PredictDraw[]): number[][] {
  const pools: number[][] = [];
  for (let position = 0; position < 6; position += 1) {
    pools.push(buildWeightedPool(positionFrequencies(slice, position), RED_MAX));
  }
  return pools;
}

/** 蓝球加权池（K = 16，不分位） */
export function buildBluePool(slice: readonly PredictDraw[]): number[] {
  return buildWeightedPool(blueFrequencies(slice), BLUE_MAX);
}

function randomPick<T>(pool: readonly T[], random: RandomSource): T {
  if (pool.length === 0) throw new Error('样本池为空');
  const index = Math.min(pool.length - 1, Math.floor(random() * pool.length));
  return pool[index] as T;
}

/** 从池中取未使用号码；池中无可用时回退到 1–33 中最小未使用号码 */
export function pickUniqueFromPool(
  pool: readonly number[],
  exclude: readonly number[],
  random: RandomSource,
): number {
  const available = pool.filter((value) => !exclude.includes(value));
  if (available.length > 0) return randomPick(available, random);
  for (let value = 1; value <= RED_MAX; value += 1) {
    if (!exclude.includes(value)) return value;
  }
  return 1;
}

/** 一注时段频率预测 */
export function predictPeriod(
  draws: readonly PredictDraw[],
  spec: PeriodSpec,
  random: RandomSource,
): PeriodPrediction {
  const slice = sliceLatest(draws, spec.ratio);
  const redPools = buildPositionPools(slice);
  const bluePool = buildBluePool(slice);
  const red: number[] = [];

  for (let position = 0; position < 6; position += 1) {
    const pool = redPools[position] as number[];
    let picked = pickUniqueFromPool(pool, red, random);
    let attempts = 0;
    while (red.includes(picked) && attempts < 100) {
      attempts += 1;
      picked = pickUniqueFromPool(pool, red, random);
    }
    if (red.includes(picked)) {
      for (let value = 1; value <= RED_MAX; value += 1) {
        if (!red.includes(value)) {
          red.push(value);
          break;
        }
      }
    } else {
      red.push(picked);
    }
  }
  red.sort((a, b) => a - b);

  return {
    kind: 'period',
    name: spec.name,
    ratio: spec.ratio,
    sampleSize: slice.length,
    red,
    blue: randomPick(bluePool, random),
  };
}

/** 第 5 注：周易卦数（最新 64 期，x ∈ [1,64]，各位置排序取第 x 位，重复循环顺延） */
export function predictZhouyi(draws: readonly PredictDraw[], random: RandomSource): ZhouyiPrediction {
  if (draws.length < MIN_DRAWS) throw new Error(`有效数据不足 ${MIN_DRAWS} 期，无法预测`);
  const sample = draws.slice(draws.length - MIN_DRAWS);
  const x = Math.floor(random() * MIN_DRAWS) + 1;
  const red: number[] = [];

  for (let position = 0; position < 6; position += 1) {
    const values = sample
      .map((draw) => draw.red[position])
      .sort((a, b) => (a ?? 0) - (b ?? 0)) as number[];
    let selected = values[x - 1] as number;
    let offset = 0;
    while (red.includes(selected) && offset < MIN_DRAWS) {
      offset += 1;
      selected = values[(x - 1 + offset) % MIN_DRAWS] as number;
    }
    if (red.includes(selected)) {
      for (let value = 1; value <= RED_MAX; value += 1) {
        if (!red.includes(value)) {
          selected = value;
          break;
        }
      }
    }
    red.push(selected);
  }
  red.sort((a, b) => a - b);

  const blueValues = sample.map((draw) => draw.blue).sort((a, b) => a - b);
  const blue = blueValues[x - 1] as number;

  return {
    kind: 'zhouyi',
    name: ZHOUYI_NAME,
    red,
    blue,
    hexagram: hexagramByNumber(x),
  };
}

/** 生成 5 注：4 注时段频率 + 1 注周易卦数 */
export function generatePredictions(
  draws: readonly PredictDraw[],
  random: RandomSource = Math.random,
): PredictionNote[] {
  if (draws.length < MIN_DRAWS) throw new Error(`有效数据不足 ${MIN_DRAWS} 期，无法预测`);
  const notes: PredictionNote[] = PERIOD_SPECS.map((spec) => predictPeriod(draws, spec, random));
  notes.push(predictZhouyi(draws, random));
  return notes;
}
