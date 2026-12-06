/**
 * 开奖视图的纯格式化函数：号码、日期、金额、注数与奖级行。
 * 缺失（null）一律渲染为「—」，0 是合法金额与注数，两者不可混用，
 * 口径见 docs/db/00-db-index.md「全局字段约定」。
 */

import type { Draw } from '../../lib/draws/types';

export const MISSING_TEXT = '—';

const PRIZE_LEVELS = [
  '一等奖',
  '二等奖',
  '三等奖',
  '四等奖',
  '五等奖',
  '六等奖',
] as const;

const WEEKDAYS = [
  '星期日',
  '星期一',
  '星期二',
  '星期三',
  '星期四',
  '星期五',
  '星期六',
] as const;

export interface PrizeRow {
  level: string;
  count: string;
  amount: string;
}

export interface MoneyField {
  label: string;
  value: string;
}

/** 千分位分组；不用 toLocaleString，避免构建机与浏览器 ICU 差异 */
export function groupThousands(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** 注数：null 为「—」，0 为「0」 */
export function formatCount(value: number | null): string {
  return value === null ? MISSING_TEXT : groupThousands(value);
}

/** 金额（单位元）：null 为「—」，0 为「0 元」 */
export function formatMoney(value: number | null): string {
  return value === null ? MISSING_TEXT : `${groupThousands(value)} 元`;
}

/** 球号补零到两位 */
export function formatBall(value: number): string {
  return String(value).padStart(2, '0');
}

/** 开奖日期对应的星期；按 UTC 解析，避免时区偏移一天 */
export function formatWeekday(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isNaN(parsed.getTime()) ? MISSING_TEXT : WEEKDAYS[parsed.getUTCDay()]!;
}

/** 最新卡片的资金三行；缺失字段已是「—」 */
export function moneyFields(
  draw: Pick<Draw, 'sales' | 'pool' | 'awardEnd'>,
): MoneyField[] {
  return [
    { label: '销售额', value: formatMoney(draw.sales) },
    { label: '奖池滚存', value: formatMoney(draw.pool) },
    { label: '兑奖截止', value: draw.awardEnd ?? MISSING_TEXT },
  ];
}

/**
 * 奖级明细行（一至六等奖，末位附派奖期次的六等奖翻番）。
 * prizes 整组缺失时返回 null，由视图显示「—」占位。
 */
export function prizeRows(
  draw: Pick<Draw, 'prizes' | 'sixthBonusExtra'>,
): PrizeRow[] | null {
  if (draw.prizes === null) return null;
  const rows = draw.prizes.map(([count, amount], index) => ({
    level: PRIZE_LEVELS[index] ?? `第 ${index + 1} 等奖`,
    count: formatCount(count),
    amount: formatMoney(amount),
  }));
  const extra = draw.sixthBonusExtra;
  if (extra === null) return rows;
  return [
    ...rows,
    {
      level: '六等奖翻番',
      count: formatCount(extra[0]),
      amount: formatMoney(extra[1]),
    },
  ];
}
