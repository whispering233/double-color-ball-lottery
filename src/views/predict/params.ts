/**
 * /predict 的查询串读写：`n`（窗口）、`s`（策略子集）、`seed`。
 *
 * 约定：非法值一律回退缺省且不报错；`s` 缺省（没有该参数）= 全部五种，
 * `s=` 或全为未知代号 = 空集（界面据此进入空态）。写入地址栏由调用方用
 * history.replaceState 完成，本模块只负责序列化。
 */

import { SEED_MAX, SEED_MIN, normalizeSeed } from '../../lib/predict/rng';
import { STRATEGY_CODES, isStrategyCode } from '../../lib/predict/strategies';
import type { StrategyCode } from '../../lib/predict/strategies/types';

export type WindowSize = 30 | 50 | 100 | 'all';

export const WINDOW_SIZES: WindowSize[] = [30, 50, 100, 'all'];
export const DEFAULT_WINDOW: WindowSize = 30;

/** 查询串总长上限，超出整体回退缺省值 */
export const MAX_QUERY_LENGTH = 200;

/** 窗口的界面文案 */
export function windowLabel(size: WindowSize): string {
  return size === 'all' ? '全部历史' : `最近 ${size} 期`;
}

export interface PredictParams {
  window: WindowSize;
  strategies: StrategyCode[];
  seed: number;
}

function parseWindow(raw: string | null): WindowSize {
  if (raw === 'all') return 'all';
  const size = Number(raw);
  if (size === 30 || size === 50 || size === 100) return size;
  return DEFAULT_WINDOW;
}

function parseStrategies(raw: string | null): StrategyCode[] {
  if (raw === null) return [...STRATEGY_CODES];
  const requested = new Set(raw.split(',').filter(isStrategyCode));
  return STRATEGY_CODES.filter((code) => requested.has(code));
}

function parseSeed(raw: string | null, fallback: number): number {
  if (raw === null || !/^\d{1,10}$/.test(raw)) return fallback;
  const value = Number(raw);
  if (value < SEED_MIN || value > SEED_MAX) return fallback;
  return value;
}

/**
 * 解析查询串。
 * @param search 含或不含前导 `?` 的查询串
 * @param fallbackSeed 缺省或非法种子时的回退值
 */
export function parseParams(search: string, fallbackSeed: number): PredictParams {
  const query = search.startsWith('?') ? search.slice(1) : search;
  const seed = normalizeSeed(fallbackSeed);
  if (query.length > MAX_QUERY_LENGTH) {
    return { window: DEFAULT_WINDOW, strategies: [...STRATEGY_CODES], seed };
  }
  const params = new URLSearchParams(query);
  return {
    window: parseWindow(params.get('n')),
    strategies: parseStrategies(params.get('s')),
    seed: parseSeed(params.get('seed'), seed),
  };
}

/**
 * 序列化为查询串（不含前导 `?`）。
 * 合法取值下最长约 53 字符，远短于 MAX_QUERY_LENGTH，因此上限只在解析侧拦截。
 */
export function serializeParams(params: PredictParams): string {
  return `n=${params.window}&s=${params.strategies.join(',')}&seed=${params.seed}`;
}
