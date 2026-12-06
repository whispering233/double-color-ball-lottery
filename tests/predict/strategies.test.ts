import { describe, expect, it } from 'vitest';
import { oddEvenRatio, sumOf, zoneRatio } from '../../src/lib/indicators';
import { STRATEGIES, STRATEGY_CODES, generateTickets, seriesOf } from '../../src/lib/predict/strategies';
import { sampleRed, sampleWeighted } from '../../src/lib/predict/strategies/sampler';
import { meetsBalance } from '../../src/lib/predict/strategies/weights';
import type { RedBlueDraw, Ticket } from '../../src/lib/predict/strategies/types';
import { createRng } from '../../src/lib/predict/rng';

/** 固定序列的 30 期假数据：只为权重计算提供形态稳定的输入 */
function syntheticDraws(count: number): RedBlueDraw[] {
  const draws: RedBlueDraw[] = [];
  let state = 7;
  for (let index = 0; index < count; index += 1) {
    const red = new Set<number>();
    while (red.size < 6) {
      state = (Math.imul(state, 1103515245) + 12345) >>> 0;
      red.add((state % 33) + 1);
    }
    draws.push({ red: [...red].sort((left, right) => left - right), blue: (state % 16) + 1 });
  }
  return draws;
}

const series = seriesOf(syntheticDraws(30));

function expectLegal(ticket: Ticket) {
  expect(ticket.red).toHaveLength(6);
  expect(new Set(ticket.red).size).toBe(6);
  expect(ticket.red).toEqual([...ticket.red].sort((left, right) => left - right));
  for (const number of ticket.red) {
    expect(Number.isInteger(number)).toBe(true);
    expect(number).toBeGreaterThanOrEqual(1);
    expect(number).toBeLessThanOrEqual(33);
  }
  expect(Number.isInteger(ticket.blue)).toBe(true);
  expect(ticket.blue).toBeGreaterThanOrEqual(1);
  expect(ticket.blue).toBeLessThanOrEqual(16);
}

describe('五套策略出号', () => {
  it('各策略各 1 注结构合法', () => {
    for (const code of STRATEGY_CODES) {
      const tickets = generateTickets({ strategy: code, series, count: 1, seed: 20250101 });
      expect(tickets).toHaveLength(1);
      expect(tickets[0].strategy).toBe(code);
      expectLegal(tickets[0]);
    }
  });

  it('同种子两次生成逐球一致，换种子后号码变化', () => {
    const input = { strategy: 'freq', series, count: 5, seed: 20250101 } as const;
    const first = generateTickets({ ...input });
    const again = generateTickets({ ...input });
    const other = generateTickets({ ...input, seed: 20250102 });

    expect(again).toEqual(first);
    expect(other).not.toEqual(first);
  });

  it('每种策略批量出号都满足号码域', () => {
    for (const code of STRATEGY_CODES) {
      const tickets = generateTickets({ strategy: code, series, count: 10, seed: 424242 });
      expect(tickets).toHaveLength(10);
      for (const ticket of tickets) expectLegal(ticket);
    }
  });
});

describe('均衡约束', () => {
  it('判定边界：和值、奇偶、三区', () => {
    expect(meetsBalance([1, 2, 3, 4, 5, 6])).toBe(false); // 和值 21
    expect(meetsBalance([28, 29, 30, 31, 32, 33])).toBe(false); // 和值 183
    expect(meetsBalance([2, 4, 12, 18, 24, 30])).toBe(false); // 奇偶 0:6
    expect(meetsBalance([12, 15, 17, 20, 21, 22])).toBe(false); // 三区首区为空
    expect(meetsBalance([3, 8, 15, 20, 26, 31])).toBe(true); // 和值 103、奇偶 3:3、三区 2:2:2
  });

  it('批量出号全部落在约束内', () => {
    for (const seed of [1, 2, 3, 42, 999, 20250101, 2147483646]) {
      const tickets = generateTickets({ strategy: 'balance', series, count: 10, seed });
      for (const ticket of tickets) {
        expectLegal(ticket);
        expect(sumOf(ticket.red)).toBeGreaterThanOrEqual(70);
        expect(sumOf(ticket.red)).toBeLessThanOrEqual(140);
        const { odd } = oddEvenRatio(ticket.red);
        expect(odd).toBeGreaterThanOrEqual(2);
        expect(odd).toBeLessThanOrEqual(4);
        expect(zoneRatio(ticket.red).every((count) => count > 0)).toBe(true);
      }
    }
  });
});

describe('权重口径', () => {
  const threeDraws = seriesOf([
    { red: [1, 2, 3, 4, 5, 6], blue: 1 },
    { red: [1, 2, 3, 4, 5, 7], blue: 2 },
    { red: [8, 9, 10, 11, 12, 13], blue: 3 },
  ]);

  it('频率加权 = 窗口内出现次数 + α', () => {
    const weights = STRATEGIES.freq.weights(threeDraws);
    expect(weights.red[0]).toBe(3); // 号码 1 出现 2 次
    expect(weights.red[7]).toBe(2); // 号码 8 出现 1 次
    expect(weights.red[32]).toBe(1); // 号码 33 未出现，只剩平滑项
  });

  it('遗漏回补 = 当前遗漏期数 + α', () => {
    const weights = STRATEGIES.gap.weights(threeDraws);
    expect(weights.red[7]).toBe(1); // 号码 8 最后一期出现，遗漏 0
    expect(weights.red[0]).toBe(2); // 号码 1 遗漏 1 期
    expect(weights.red[32]).toBe(1 + 3); // 号码 33 从未出现，遗漏 3 期
  });

  it('近期衰减按半衰期 20 期折半', () => {
    const twoDraws = seriesOf([
      { red: [2], blue: 1 },
      { red: [1], blue: 2 },
    ]);
    const shortWeights = STRATEGIES.ewma.weights(twoDraws);
    expect(shortWeights.red[0]).toBe(2); // 最近一期出现：1 + α
    expect(shortWeights.red[1]).toBeCloseTo(1 + 0.5 ** (1 / 20), 10);

    const longSeries = seriesOf([
      { red: [1], blue: 1 },
      ...Array.from({ length: 20 }, () => ({ red: [2], blue: 2 })),
    ]);
    expect(STRATEGIES.ewma.weights(longSeries).red[0]).toBeCloseTo(1.5, 10); // 20 期前出现一次
  });
});

describe('加权抽样', () => {
  it('零权重号码不会被选中，红球无放回升序', () => {
    const onlyFive = new Array<number>(33).fill(0);
    onlyFive[4] = 1;
    const rng = createRng(2024);
    for (let index = 0; index < 20; index += 1) {
      expect(sampleWeighted(onlyFive, rng)).toBe(5);
    }

    const uniform = new Array<number>(33).fill(1);
    for (let index = 0; index < 50; index += 1) {
      const red = sampleRed(uniform, rng);
      expect(red).toHaveLength(6);
      expect(new Set(red).size).toBe(6);
      expect(red).toEqual([...red].sort((left, right) => left - right));
    }
  });

  it('权重全为零时报错而不是死循环', () => {
    expect(() => sampleWeighted(new Array<number>(33).fill(0), createRng(1))).toThrow(
      '权重总和必须为正数',
    );
  });
});
