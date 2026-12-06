/**
 * 数据访问层：视图与 islands 只通过本模块取数。
 * - 构建期内联最近 100 期（首屏零请求）
 * - 需要更早期次时按需拉取全量文件（URL 带内容哈希，可长缓存）
 */

import { manifest, latestDraws as generatedLatest } from './generated';
import type { DataManifest, Draw } from './types';

export type { DataManifest, Draw } from './types';

export const manifestInfo: DataManifest = manifest;

/** 构建期内联的最近 100 期，按时间升序 */
export const latestDraws: Draw[] = generatedLatest;

let cache: Promise<Draw[]> | null = null;

/** 全量数据的静态资源地址（带版本查询串） */
export function allDrawsUrl(): string {
  const base = import.meta.env.BASE_URL;
  return `${base}data/draws.json?v=${manifestInfo.version}`;
}

/**
 * 加载全量数据；同一次页面生命周期内只发一次请求。
 * 失败时抛出错误，调用方回退到 latestDraws。
 */
export function loadAllDraws(): Promise<Draw[]> {
  cache ??= fetch(allDrawsUrl())
    .then((response) => {
      if (!response.ok) throw new Error(`数据加载失败：HTTP ${response.status}`);
      return response.json() as Promise<{ draws: Draw[] }>;
    })
    .then((payload) => payload.draws);
  return cache;
}

/** 数据状态条文案用的摘要 */
export function dataStatusText(): string {
  const latest = latestDraws.at(-1);
  return latest === undefined
    ? `数据更新至 ${manifestInfo.lastIssue}`
    : `数据更新至 ${manifestInfo.lastIssue}（${latest.date}）`;
}
