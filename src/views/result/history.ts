/** 历史列表的窗口参数与倒序切片；默认 30 条，每次「加载更多」再加 30 条。 */

import type { Draw } from '../../lib/draws/types';

export const PAGE_SIZE = 30;

/** 取最近 limit 期并按最新在前排列 */
export function latestFirst(draws: Draw[], limit: number): Draw[] {
  return draws.slice(Math.max(draws.length - limit, 0)).reverse();
}
