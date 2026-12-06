/**
 * 指标库入口：所有指标都是纯函数，不做 IO，不依赖视图层。
 * 口径定义见 docs/design/20-frontend.md「指标口径」。
 */

export type { DrawLike, GapStat } from './types';
export {
  acValue,
  bigSmallRatio,
  consecutivePairs,
  mod012Ratio,
  oddEvenRatio,
  primeCompositeRatio,
  spanOf,
  sumOf,
  tailSum,
  zoneRatio,
} from './structural';
export { edgeCount, repeatCount } from './relation';
export {
  blueSequences,
  frequencyOf,
  gapStats,
  redSequences,
  sliceWindow,
} from './frequency';
