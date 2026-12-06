/**
 * 结构类指标：仅依赖单期 6 个红球。
 * 前置条件：入参为升序、互异、取值 1–33 的 6 个号码（由数据层保证）。
 */

/** 质数集合（1 不计入质数，质合比中的「合」= 非质数，含 1） */
const PRIMES = new Set([2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31]);

/** 和值：6 个红球之和，取值 21–183 */
export function sumOf(red: number[]): number {
  return red.reduce((total, value) => total + value, 0);
}

/** 跨度：最大红球 − 最小红球，取值 5–32 */
export function spanOf(red: number[]): number {
  return Math.max(...red) - Math.min(...red);
}

/** AC 值：两两差值去重个数 − 5，取值 0–10 */
export function acValue(red: number[]): number {
  const differences = new Set<number>();
  for (let i = 0; i < red.length; i += 1) {
    for (let j = i + 1; j < red.length; j += 1) {
      differences.add(Math.abs(red[i] - red[j]));
    }
  }
  return differences.size - (red.length - 1);
}

/** 奇偶比：奇数与偶数个数 */
export function oddEvenRatio(red: number[]): { odd: number; even: number } {
  const odd = red.filter((value) => value % 2 === 1).length;
  return { odd, even: red.length - odd };
}

/** 大小比：≤16 为小、≥17 为大 */
export function bigSmallRatio(red: number[]): { big: number; small: number } {
  const big = red.filter((value) => value >= 17).length;
  return { big, small: red.length - big };
}

/** 三区比：1–11 / 12–22 / 23–33 */
export function zoneRatio(red: number[]): [number, number, number] {
  const counts: [number, number, number] = [0, 0, 0];
  for (const value of red) {
    if (value <= 11) counts[0] += 1;
    else if (value <= 22) counts[1] += 1;
    else counts[2] += 1;
  }
  return counts;
}

/** 012 路：按除以 3 的余数分组计数 */
export function mod012Ratio(red: number[]): [number, number, number] {
  const counts: [number, number, number] = [0, 0, 0];
  for (const value of red) counts[value % 3] += 1;
  return counts;
}

/** 质合比：质数个数与其外个数 */
export function primeCompositeRatio(red: number[]): { prime: number; composite: number } {
  const prime = red.filter((value) => PRIMES.has(value)).length;
  return { prime, composite: red.length - prime };
}

/** 尾数和：各号码个位数字之和，取值 0–54 */
export function tailSum(red: number[]): number {
  return red.reduce((total, value) => total + (value % 10), 0);
}

/** 连号对数：排序后相邻两球差为 1 的对数，取值 0–5 */
export function consecutivePairs(red: number[]): number {
  let pairs = 0;
  for (let i = 1; i < red.length; i += 1) {
    if (red[i] - red[i - 1] === 1) pairs += 1;
  }
  return pairs;
}
