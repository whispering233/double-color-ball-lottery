import { describe, expect, it } from 'vitest';
import drawsFile from '../../data/draws.json';
import {
  FUNDS_FIRST_ISSUE,
  buildStatsModel,
  fundsPoints,
  sampleFundsPoints,
} from '../../src/views/charts/model';
import type { StatsDraw } from '../../src/views/charts/model';

const data = drawsFile as unknown as { draws: StatsDraw[] };

describe('资金走势的真实数据口径', () => {
  const complete = data.draws.filter(
    (draw) => !draw.partial && draw.sales !== null && draw.pool !== null,
  );

  it('只取 partial === false 的完整期次', () => {
    const points = fundsPoints(data.draws);
    expect(points).toHaveLength(complete.length);
    expect(points.some((point) => point.sales === null || point.pool === null)).toBe(false);
    expect(points.length).toBeLessThan(data.draws.length);
  });

  it('全量窗口的起点为 2005001，末期与全量末期一致', () => {
    const model = buildStatsModel(data.draws, 'all');
    expect(model.funds[0]?.issue).toBe(FUNDS_FIRST_ISSUE);
    expect(model.funds[model.funds.length - 1]?.issue).toBe(data.draws[data.draws.length - 1]?.issue);
    expect(model.funds).toHaveLength(complete.length);
    expect(model.fundsShown.length).toBeLessThanOrEqual(240);
    expect(model.fundsShown[0]).toBe(model.funds[0]);
    expect(model.fundsShown[model.fundsShown.length - 1]).toBe(
      model.funds[model.funds.length - 1],
    );
  });

  it('最近 30 期窗口只包含窗口内的完整期次', () => {
    const model = buildStatsModel(data.draws, 30);
    const last30 = data.draws.slice(-30);
    const expectedIssues = last30
      .filter((draw) => !draw.partial && draw.sales !== null && draw.pool !== null)
      .map((draw) => draw.issue);
    expect(model.funds.map((point) => point.issue)).toEqual(expectedIssues);
    expect(sampleFundsPoints(model.funds, 240)).toEqual(model.funds);
  });
});
