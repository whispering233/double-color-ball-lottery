import { describe, expect, it } from 'vitest';
import {
  DEFAULT_STATS_WINDOW,
  axisTicks,
  buildStatsModel,
  fundsPoints,
  gapRanking,
  parseStatsWindow,
  sampleFundsPoints,
  sliceStatsWindow,
  spanHistogram,
  structureGroups,
  sumHistogram,
  toYi,
} from '../../src/views/charts/model';
import type { FundsPoint, StatsDraw } from '../../src/views/charts/model';

const draw = (
  issue: string,
  red: number[],
  blue = 1,
  extra: Partial<StatsDraw> = {},
): StatsDraw => ({
  issue,
  red,
  blue,
  sales: 100_000_000,
  pool: 200_000_000,
  partial: false,
  ...extra,
});

const series = (count: number): StatsDraw[] =>
  Array.from({ length: count }, (_, index) =>
    draw(String(2003001 + index), [1, 2, 3, 4, 5, 6 + (index % 10)], (index % 16) + 1),
  );

describe('窗口参数', () => {
  it('识别 30/50/100/all', () => {
    expect(parseStatsWindow('30')).toBe(30);
    expect(parseStatsWindow('50')).toBe(50);
    expect(parseStatsWindow('100')).toBe(100);
    expect(parseStatsWindow('all')).toBe('all');
  });

  it('缺省与非法值回退 30', () => {
    for (const raw of [null, undefined, '', '0', '7', 'ALL', '-30', 'all ']) {
      expect(parseStatsWindow(raw)).toBe(DEFAULT_STATS_WINDOW);
    }
  });
});

describe('窗口切片', () => {
  const draws = series(120);

  it('取最近 N 期并保持升序', () => {
    const slice = sliceStatsWindow(draws, 30);
    expect(slice.drawCount).toBe(30);
    expect(slice.draws[0]).toBe(draws[90]);
    expect(slice.draws[29]).toBe(draws[119]);
    expect(slice.firstIssue).toBe(draws[90].issue);
    expect(slice.lastIssue).toBe(draws[119].issue);
  });

  it('all 返回全量副本', () => {
    const slice = sliceStatsWindow(draws, 'all');
    expect(slice.drawCount).toBe(120);
    expect(slice.draws).not.toBe(draws);
    expect(slice.firstIssue).toBe(draws[0].issue);
  });

  it('空序列返回空窗口', () => {
    const slice = sliceStatsWindow([], 50);
    expect(slice.drawCount).toBe(0);
    expect(slice.firstIssue).toBe('');
    expect(slice.lastIssue).toBe('');
  });
});

describe('频率与理论期望', () => {
  const draws = [draw('1', [1, 2, 3, 4, 5, 6], 1), draw('2', [1, 2, 3, 4, 5, 7], 2)];
  const model = buildStatsModel(draws, 'all');

  it('红球 33 项，出现次数与期望线按窗口计算', () => {
    expect(model.red.labels).toHaveLength(33);
    expect(model.red.labels[0]).toBe('01');
    expect(model.red.labels[32]).toBe('33');
    expect(model.red.counts[0]).toBe(2);
    expect(model.red.counts[6]).toBe(1);
    expect(model.red.counts.reduce((sum, count) => sum + count, 0)).toBe(12);
    expect(model.red.expected).toBeCloseTo((2 * 6) / 33, 10);
  });

  it('蓝球 16 项，期望为窗口期数 × 1/16', () => {
    expect(model.blue.labels).toHaveLength(16);
    expect(model.blue.counts[0]).toBe(1);
    expect(model.blue.counts[1]).toBe(1);
    expect(model.blue.counts.reduce((sum, count) => sum + count, 0)).toBe(2);
    expect(model.blue.expected).toBeCloseTo(2 / 16, 10);
  });

  it('期望随窗口变化', () => {
    const window30 = buildStatsModel(series(100), 30);
    const window100 = buildStatsModel(series(100), 100);
    expect(window30.red.expected).toBeCloseTo((30 * 6) / 33, 10);
    expect(window100.red.expected).toBeCloseTo((100 * 6) / 33, 10);
  });
});

describe('和值直方图', () => {
  const draws = [
    draw('1', [1, 2, 3, 4, 5, 6]), // 21
    draw('2', [1, 2, 3, 4, 5, 14]), // 29
    draw('3', [16, 17, 18, 19, 20, 22]), // 112
    draw('4', [28, 29, 30, 31, 32, 33]), // 183
  ];
  const bins = sumHistogram(draws);

  it('分箱 10，覆盖 20–189，空箱保留', () => {
    expect(bins).toHaveLength(17);
    expect(bins[0]).toMatchObject({ start: 20, end: 29, count: 2 });
    expect(bins[16]).toMatchObject({ start: 180, end: 189, count: 1 });
    expect(bins.reduce((sum, bin) => sum + bin.count, 0)).toBe(draws.length);
  });

  it('和值按上界坐标落入对应箱', () => {
    expect(bins.find((bin) => bin.start === 110)?.count).toBe(1);
    expect(bins.find((bin) => bin.start === 30)?.count).toBe(0);
  });
});

describe('跨度直方图', () => {
  const draws = [
    draw('1', [1, 2, 3, 4, 5, 6]), // 跨度 5
    draw('2', [10, 11, 12, 13, 14, 15]), // 跨度 5
    draw('3', [1, 7, 8, 23, 27, 28]), // 跨度 27
  ];
  const bins = spanHistogram(draws);

  it('取值 5–32 逐值一档', () => {
    expect(bins).toHaveLength(28);
    expect(bins[0]).toMatchObject({ span: 5, count: 2 });
    expect(bins[1]).toMatchObject({ span: 6, count: 0 });
    expect(bins[27]).toMatchObject({ span: 32, count: 0 });
    expect(bins[22]).toMatchObject({ span: 27, count: 1 });
    expect(bins.reduce((sum, bin) => sum + bin.count, 0)).toBe(draws.length);
  });
});

describe('遗漏排行', () => {
  const draws = [
    draw('1', [1, 2, 3, 4, 5, 6], 1),
    draw('2', [7, 8, 9, 10, 11, 12], 2),
    draw('3', [13, 14, 15, 16, 17, 18], 3),
  ];
  const rows = gapRanking(draws);

  it('33 红 + 16 蓝，按欲出机率降序排列', () => {
    expect(rows).toHaveLength(49);
    expect(rows.filter((row) => row.tone === 'red')).toHaveLength(33);
    expect(rows.filter((row) => row.tone === 'blue')).toHaveLength(16);
    for (let index = 1; index < rows.length; index += 1) {
      expect(rows[index - 1].expectation).toBeGreaterThanOrEqual(rows[index].expectation);
    }
  });

  it('从未出现的红球当前遗漏等于窗口期数，欲出机率为最大值', () => {
    const top = rows[0];
    expect(top.tone).toBe('red');
    expect(top.number).toBe(19);
    expect(top.current).toBe(3);
    expect(top.average).toBe(3);
    expect(top.expectation).toBe(1);
  });

  it('近期出现的号码欲出机率更低', () => {
    const lastSeen = rows.find((row) => row.tone === 'red' && row.number === 13);
    expect(lastSeen?.current).toBe(0);
    expect(lastSeen?.expectation).toBe(0);
  });
});

describe('结构分布', () => {
  const draws = [
    draw('1', [1, 2, 3, 4, 5, 6]),
    draw('2', [7, 9, 11, 13, 15, 17]),
  ];
  const groups = structureGroups(draws);

  it('包含四组结构，且每组次数等于窗口期数', () => {
    expect(groups.map((group) => group.title)).toEqual(['奇偶比', '大小比', '三区比', '012 路']);
    for (const group of groups) {
      expect(group.rows.reduce((sum, row) => sum + row.count, 0)).toBe(draws.length);
    }
  });

  it('统计具体比值与百分比', () => {
    const oddEven = groups[0].rows;
    expect(oddEven).toEqual([
      { label: '3:3', count: 1, percent: 50 },
      { label: '6:0', count: 1, percent: 50 },
    ]);
    expect(groups[1].rows).toEqual([
      { label: '0:6', count: 1, percent: 50 },
      { label: '1:5', count: 1, percent: 50 },
    ]);
    expect(groups[2].rows).toEqual([
      { label: '3:3:0', count: 1, percent: 50 },
      { label: '6:0:0', count: 1, percent: 50 },
    ]);
    expect(groups[3].rows).toEqual([{ label: '2:2:2', count: 2, percent: 100 }]);
  });

  it('空窗口没有结构行', () => {
    for (const group of structureGroups([])) expect(group.rows).toEqual([]);
  });
});

describe('资金走势取数与抽稀', () => {
  it('只用 partial === false 且销售额/奖池齐全的期次', () => {
    const draws = [
      draw('1', [1, 2, 3, 4, 5, 6], 1, { partial: true }),
      draw('2', [1, 2, 3, 4, 5, 6], 1, { sales: null }),
      draw('3', [1, 2, 3, 4, 5, 6], 1),
      draw('4', [1, 2, 3, 4, 5, 6], 1, { pool: null }),
      draw('5', [1, 2, 3, 4, 5, 6], 1),
    ];
    const points = fundsPoints(draws);
    expect(points.map((point) => point.issue)).toEqual(['3', '5']);
  });

  it('抽稀保留首末与四个极值', () => {
    const points: FundsPoint[] = Array.from({ length: 1000 }, (_, index) => ({
      issue: String(index),
      sales: index + 1,
      pool: 2000 - index,
    }));
    // 制造与首末不同的极值点
    points[500] = { issue: 'max-sales', sales: 10_000, pool: 1 };
    points[600] = { issue: 'min-sales', sales: 0, pool: 1 };
    points[700] = { issue: 'max-pool', sales: 1, pool: 20_000 };
    points[800] = { issue: 'min-pool', sales: 1, pool: 0 };

    const sampled = sampleFundsPoints(points, 100);
    expect(sampled.length).toBeLessThanOrEqual(100);
    const issues = sampled.map((point) => point.issue);
    for (const issue of ['0', '999', 'max-sales', 'min-sales', 'max-pool', 'min-pool']) {
      expect(issues).toContain(issue);
    }
    expect(issues[0]).toBe('0');
    expect(issues[issues.length - 1]).toBe('999');
  });

  it('点数不超过上限时原样复制', () => {
    const points = fundsPoints(series(20));
    const sampled = sampleFundsPoints(points, 100);
    expect(sampled).toEqual(points);
    expect(sampled).not.toBe(points);
  });

  it('元换算为亿元', () => {
    expect(toYi(100_000_000)).toBe(1);
    expect(toYi(823_453_28 + 300_000_000)).toBeCloseTo(3.82345328, 8);
  });
});

describe('坐标轴刻度', () => {
  it('次数域给出整数刻度并覆盖最大值', () => {
    expect(axisTicks(10, 4)).toEqual([0, 5, 10]);
    expect(axisTicks(33, 4)).toEqual([0, 10, 20, 30, 40]);
    expect(axisTicks(0, 4)).toEqual([0, 1]);
  });

  it('亿元域使用 1/2/5 × 10^n 步长', () => {
    expect(axisTicks(29.6, 5)).toEqual([0, 10, 20, 30]);
    expect(axisTicks(5.4, 5)).toEqual([0, 2, 4, 6]);
  });

  it('刻度单调递增且末项不小于最大值', () => {
    for (const max of [0.3, 1, 7, 12.5, 183]) {
      const ticks = axisTicks(max);
      for (let index = 1; index < ticks.length; index += 1) {
        expect(ticks[index]).toBeGreaterThan(ticks[index - 1]);
      }
      expect(ticks[ticks.length - 1]).toBeGreaterThanOrEqual(max);
    }
  });
});

describe('统计模型', () => {
  it('窗口切换后每张图的数据都按窗口重算', () => {
    const draws = series(120);
    const window30 = buildStatsModel(draws, 30);
    const window100 = buildStatsModel(draws, 100);

    expect(window30.drawCount).toBe(30);
    expect(window100.drawCount).toBe(100);
    expect(window30.firstIssue).not.toBe(window100.firstIssue);
    expect(window30.red.counts).not.toEqual(window100.red.counts);
    expect(window30.sums.reduce((sum, bin) => sum + bin.count, 0)).toBe(30);
    expect(window100.sums.reduce((sum, bin) => sum + bin.count, 0)).toBe(100);
    expect(window30.spans.reduce((sum, bin) => sum + bin.count, 0)).toBe(30);
    expect(window30.gaps[0].average).not.toBe(window100.gaps[0].average);
  });
});
