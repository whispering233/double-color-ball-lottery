/**
 * 按期次滚动切窗：回测里唯一接触全量开奖数据的地方。
 *
 * 产出的 history 严格早于 actual：固定窗口取 t-W 至 t-1，扩张窗口取 0 至 t-1。
 * runBacktest 只接收这样切好的窗口，自己不会读到第 t 期及以后的数据。
 */

import type { RedBlueDraw } from '../strategies/types';
import type { BacktestWindow, BacktestWindowSize } from './types';

/** 扩张窗口的预热期数：取固定窗口最小档，避免最初几期几乎没有历史可算权重 */
export const EXPANSION_WARMUP = 30;

/**
 * 生成回测窗口（按期次升序）。
 *
 * 固定窗口每期给出一份新切片；扩张窗口复用同一个数组，每期只在尾部追加一期，
 * 不为每期重建历史切片——因此消费方必须在迭代到下一期前处理完当前窗口。
 */
export function* backtestWindows(
  draws: readonly RedBlueDraw[],
  size: BacktestWindowSize,
): Generator<BacktestWindow> {
  if (size === 'all') {
    const history: RedBlueDraw[] = [];
    for (let index = 0; index < draws.length; index += 1) {
      if (index >= EXPANSION_WARMUP) yield { drawIndex: index, history, actual: draws[index] };
      history.push(draws[index]);
    }
    return;
  }
  if (!Number.isInteger(size) || size < 1) {
    throw new Error(`窗口期数必须是正整数：${size}`);
  }
  for (let index = size; index < draws.length; index += 1) {
    yield { drawIndex: index, history: draws.slice(index - size, index), actual: draws[index] };
  }
}
