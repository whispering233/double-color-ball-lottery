/** 指标库的公共类型 */

/** 指标计算所需的最小开奖记录形状 */
export interface DrawLike {
  issue: string;
  date: string;
  red: number[];
  blue: number;
}

/** 号码出现与遗漏统计（按当前传入序列为基准计算） */
export interface GapStat {
  number: number;
  /** 序列内出现次数 */
  count: number;
  /** 当前遗漏：距今连续未出现的期数，最后一期出现则为 0 */
  current: number;
  /** 平均遗漏：(N - c) / max(c, 1) */
  average: number;
  /** 最大遗漏：序列内最长连续未出现期数 */
  max: number;
  /** 欲出机率：current / average（比值，不是概率） */
  expectation: number;
}
