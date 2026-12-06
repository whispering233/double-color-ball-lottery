/**
 * 跨期关系指标：依赖当前期与上一期的红球。
 * 首期没有上一期时调用方应传空数组，结果为 0。
 */

/** 重号数：与上期红球的交集个数，取值 0–6 */
export function repeatCount(red: number[], previousRed: number[]): number {
  const previous = new Set(previousRed);
  return red.filter((value) => previous.has(value)).length;
}

/** 边号数：与上期任一红球相差 1 的号码个数，取值 0–6 */
export function edgeCount(red: number[], previousRed: number[]): number {
  if (previousRed.length === 0) return 0;
  const previous = new Set(previousRed);
  return red.filter((value) => previous.has(value - 1) || previous.has(value + 1)).length;
}
