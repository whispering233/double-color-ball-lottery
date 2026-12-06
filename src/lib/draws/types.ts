/** 开奖记录（事实源 data/draws.json 的记录形状） */
export interface Draw {
  issue: string;
  date: string;
  red: number[];
  blue: number;
  sales: number | null;
  pool: number | null;
  prizes: [number, number][] | null;
  sixthBonusExtra: [number, number] | null;
  awardEnd: string | null;
  partial: boolean;
}

/** 构建期生成的清单信息 */
export interface DataManifest {
  source: string;
  version: string;
  schemaVersion: number;
  count: number;
  firstIssue: string;
  lastIssue: string;
  fetchedAt: string;
}
