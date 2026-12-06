import { describe, expect, it } from 'vitest';
import {
  MISSING_TEXT,
  formatBall,
  formatCount,
  formatMoney,
  formatWeekday,
  groupThousands,
  moneyFields,
  prizeRows,
} from '../../src/views/result/format';
import { PAGE_SIZE, latestFirst } from '../../src/views/result/history';
import type { Draw } from '../../src/lib/draws/types';

/** 2004122 期：早期资金与奖级整组缺失（partial: true，见 docs/db/10-db-draws.md） */
const partialDraw: Draw = {
  issue: '2004122',
  date: '2004-12-30',
  red: [3, 11, 14, 22, 24, 31],
  blue: 15,
  sales: null,
  pool: null,
  prizes: null,
  sixthBonusExtra: null,
  awardEnd: null,
  partial: true,
};

/** 2026140 期：资金与六个奖级齐全，另有六等奖翻番派奖 */
const fullDraw: Draw = {
  issue: '2026140',
  date: '2026-12-06',
  red: [1, 6, 7, 10, 12, 18],
  blue: 2,
  sales: 433581256,
  pool: 1202681238,
  prizes: [
    [7, 8279442],
    [162, 177130],
    [1820, 3000],
    [95062, 200],
    [1654006, 10],
    [11332374, 5],
  ],
  sixthBonusExtra: [6960399, 5],
  awardEnd: '2027-02-14',
  partial: false,
};

describe('缺失资金字段', () => {
  it('null 显示「—」，不显示 0', () => {
    expect(formatMoney(null)).toBe(MISSING_TEXT);
    expect(formatCount(null)).toBe(MISSING_TEXT);
    expect(MISSING_TEXT).not.toContain('0');
  });

  it('partial 期次的资金三行与奖级明细都不含数字 0', () => {
    const money = moneyFields(partialDraw);
    expect(money.map((field) => field.value)).toEqual([
      MISSING_TEXT,
      MISSING_TEXT,
      MISSING_TEXT,
    ]);
    expect(prizeRows(partialDraw)).toBeNull();

    const rendered = money.map((field) => field.value).join(' ');
    expect(rendered).not.toContain('0');
  });

  it('0 是合法金额与合法注数，照常显示', () => {
    expect(formatMoney(0)).toBe('0 元');
    expect(formatCount(0)).toBe('0');
  });
});

describe('金额与注数格式', () => {
  it('千分位分组', () => {
    expect(groupThousands(433581256)).toBe('433,581,256');
    expect(groupThousands(999)).toBe('999');
    expect(groupThousands(0)).toBe('0');
  });

  it('完整期次的资金三行', () => {
    expect(moneyFields(fullDraw)).toEqual([
      { label: '销售额', value: '433,581,256 元' },
      { label: '奖池滚存', value: '1,202,681,238 元' },
      { label: '兑奖截止', value: '2027-02-14' },
    ]);
  });
});

describe('奖级明细', () => {
  it('一至六等奖顺序、注数与单注金额', () => {
    const rows = prizeRows(fullDraw);
    expect(rows).not.toBeNull();
    expect(rows).toHaveLength(7);
    expect(rows?.[0]).toEqual({
      level: '一等奖',
      count: '7',
      amount: '8,279,442 元',
    });
    expect(rows?.[5]).toEqual({
      level: '六等奖',
      count: '11,332,374',
      amount: '5 元',
    });
    expect(rows?.[6]).toEqual({
      level: '六等奖翻番',
      count: '6,960,399',
      amount: '5 元',
    });
  });

  it('无翻番派奖时只有六行', () => {
    const rows = prizeRows({ ...fullDraw, sixthBonusExtra: null });
    expect(rows).toHaveLength(6);
  });
});

describe('号码与日期格式', () => {
  it('球号补零到两位', () => {
    expect(formatBall(1)).toBe('01');
    expect(formatBall(33)).toBe('33');
  });

  it('开奖日期对应星期', () => {
    expect(formatWeekday('2026-12-06')).toBe('星期日');
    expect(formatWeekday('2026-12-01')).toBe('星期二');
  });
});

describe('历史列表切片', () => {
  const draws = [1, 2, 3, 4].map((index) => ({
    ...partialDraw,
    issue: `200400${index}`,
  }));

  it('最新在前，默认取最近 30 期', () => {
    expect(PAGE_SIZE).toBe(30);
    expect(latestFirst(draws, 3).map((draw) => draw.issue)).toEqual([
      '2004004',
      '2004003',
      '2004002',
    ]);
  });

  it('取全部时不报错', () => {
    expect(latestFirst(draws, 30)).toHaveLength(4);
  });
});
