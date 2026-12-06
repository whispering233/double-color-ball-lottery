/**
 * 序列类指标：频率与遗漏。
 * 所有统计都以传入的序列为基准，窗口由调用方切片决定（见 sliceWindow）。
 */

import type { GapStat } from './types';

/**
 * 取最近 size 期；'all' 表示全部。返回顺序保持「旧 → 新」。
 * @param draws 已按时间升序的序列
 * @param size 窗口期数
 */
export function sliceWindow<T>(draws: T[], size: number | 'all'): T[] {
  if (size === 'all') return draws.slice();
  if (!Number.isFinite(size) || size <= 0) return [];
  return draws.slice(-size);
}

/** 每个号码的出现次数，返回下标 0 对应号码 1 */
export function frequencyOf(sequences: number[][], max: number): number[] {
  const counts = new Array<number>(max).fill(0);
  for (const sequence of sequences) {
    for (const value of sequence) {
      if (value >= 1 && value <= max) counts[value - 1] += 1;
    }
  }
  return counts;
}

/**
 * 号码出现与遗漏统计。
 * @param sequences 按期次升序，每项是该期出现的号码集合
 * @param max 号码上限（红球 33、蓝球 16）
 */
export function gapStats(sequences: number[][], max: number): GapStat[] {
  const total = sequences.length;
  const sets = sequences.map((sequence) => new Set(sequence));
  const result: GapStat[] = [];

  for (let number = 1; number <= max; number += 1) {
    let count = 0;
    let run = 0;
    let maxRun = 0;
    for (const set of sets) {
      if (set.has(number)) {
        count += 1;
        maxRun = Math.max(maxRun, run);
        run = 0;
      } else {
        run += 1;
      }
    }
    maxRun = Math.max(maxRun, run);

    const average = count === 0 ? total : (total - count) / count;
    result.push({
      number,
      count,
      current: run,
      average,
      max: maxRun,
      expectation: average === 0 ? 0 : run / average,
    });
  }

  return result;
}

/** 从开奖序列中取出红球号码序列 */
export function redSequences(draws: { red: number[] }[]): number[][] {
  return draws.map((draw) => draw.red);
}

/** 从开奖序列中取出蓝球号码序列 */
export function blueSequences(draws: { blue: number }[]): number[][] {
  return draws.map((draw) => [draw.blue]);
}
