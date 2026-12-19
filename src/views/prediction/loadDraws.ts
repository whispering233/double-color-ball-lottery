/** 预测入口按需加载全量开奖数据；失败后可重试，成功后在页面生命周期内复用。 */

import { allDrawsUrl } from '../../lib/draws';
import type { Draw } from '../../lib/draws/types';

let pending: Promise<Draw[]> | null = null;

export function loadAllForPrediction(): Promise<Draw[]> {
  if (pending === null) {
    pending = fetch(allDrawsUrl())
      .then((response) => {
        if (!response.ok) throw new Error(`数据加载失败：HTTP ${response.status}`);
        return response.json() as Promise<{ draws?: Draw[] }>;
      })
      .then((payload) => {
        if (!Array.isArray(payload.draws)) throw new Error('数据格式异常：缺少 draws');
        return payload.draws;
      })
      .catch((error: unknown) => {
        pending = null;
        throw error;
      });
  }
  return pending;
}
