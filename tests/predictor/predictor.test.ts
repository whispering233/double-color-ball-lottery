import { describe, expect, it } from 'vitest';
import {
  BLUE_MAX,
  MIN_DRAWS,
  PERIOD_SPECS,
  RED_MAX,
  blueFrequencies,
  buildBluePool,
  buildPositionPools,
  buildWeightedPool,
  generatePredictions,
  pickUniqueFromPool,
  positionFrequencies,
  predictPeriod,
  predictZhouyi,
  sliceCount,
  sliceLatest,
} from '../../src/lib/predictor';
import type { PeriodSpec, PredictDraw, RandomSource } from '../../src/lib/predictor';

function sequence(values: number[]): RandomSource {
  let index = 0;
  return () => {
    const value = values[index];
    index += 1;
    return value ?? 0;
  };
}

function makeDraw(index: number): PredictDraw {
  const base = index % 28;
  return {
    red: [base + 1, base + 2, base + 3, base + 4, base + 5, base + 6],
    blue: (index % BLUE_MAX) + 1,
  };
}

function makeDraws(count: number): PredictDraw[] {
  return Array.from({ length: count }, (_, index) => makeDraw(index));
}

function expectValidNote(note: { red: number[]; blue: number }): void {
  expect(note.red).toHaveLength(6);
  expect(new Set(note.red).size).toBe(6);
  expect(note.red).toEqual([...note.red].sort((a, b) => a - b));
  expect(note.red.every((value) => Number.isInteger(value) && value >= 1 && value <= RED_MAX)).toBe(true);
  expect(Number.isInteger(note.blue) && note.blue >= 1 && note.blue <= BLUE_MAX).toBe(true);
}

describe('时段切片', () => {
  it('100/75/50/25 取整并取最新切片', () => {
    expect(sliceCount(100, 1)).toBe(100);
    expect(sliceCount(100, 0.75)).toBe(75);
    expect(sliceCount(100, 0.5)).toBe(50);
    expect(sliceCount(100, 0.25)).toBe(25);
    expect(sliceCount(101, 0.75)).toBe(75);
    expect(sliceCount(101, 0.5)).toBe(50);
    expect(sliceCount(101, 0.25)).toBe(25);
  });

  it('sliceLatest 返回尾部期次且不改动原数组', () => {
    const draws = makeDraws(10);
    const before = draws.slice();
    const sliced = sliceLatest(draws, 0.25);
    expect(sliced).toHaveLength(2);
    expect(sliced[0]).toBe(draws[8]);
    expect(sliced[1]).toBe(draws[9]);
    expect(draws).toEqual(before);
  });

  it('切片为 0 期时返回空数组', () => {
    expect(sliceLatest(makeDraws(3), 0.25)).toEqual([]);
  });
});

describe('加权池', () => {
  it('零频率时按均匀回退（P=1000，K=33 → 每号 30 份）', () => {
    const pool = buildWeightedPool(Array.from({ length: RED_MAX }, () => 0), RED_MAX);
    expect(pool).toHaveLength(990);
    expect(pool.filter((value) => value === 1)).toHaveLength(30);
    expect(pool.filter((value) => value === RED_MAX)).toHaveLength(30);
  });

  it('蓝球零频率回退（K=16 → 每号 62 份）', () => {
    const pool = buildWeightedPool(Array.from({ length: BLUE_MAX }, () => 0), BLUE_MAX);
    expect(pool).toHaveLength(992);
    expect(pool.filter((value) => value === 1)).toHaveLength(62);
  });

  it('权重 = max(1, floor(freq / totalFreq × P × K))', () => {
    const frequencies = Array.from({ length: RED_MAX }, () => 0);
    frequencies[0] = 10;
    const pool = buildWeightedPool(frequencies, RED_MAX);
    expect(pool.filter((value) => value === 1)).toHaveLength(33_000);
    expect(pool.filter((value) => value === 2)).toHaveLength(1);
    expect(pool).toHaveLength(33_000 + 32);
  });

  it('最小权重为 1，且不均匀频率按比例分配', () => {
    const frequencies = Array.from({ length: RED_MAX }, () => 0);
    frequencies[0] = 3;
    frequencies[1] = 1;
    const pool = buildWeightedPool(frequencies, RED_MAX);
    expect(pool.filter((value) => value === 1)).toHaveLength(24_750);
    expect(pool.filter((value) => value === 2)).toHaveLength(8_250);
    expect(pool.filter((value) => value === 3)).toHaveLength(1);
  });
});

describe('位置频率与加权池', () => {
  const draws: PredictDraw[] = [
    { red: [1, 5, 10, 15, 20, 25], blue: 3 },
    { red: [2, 5, 11, 16, 21, 26], blue: 3 },
  ];

  it('红球按第 1–6 位分别统计', () => {
    expect(positionFrequencies(draws, 0)[0]).toBe(1);
    expect(positionFrequencies(draws, 0)[1]).toBe(1);
    expect(positionFrequencies(draws, 1)[4]).toBe(2);
    expect(positionFrequencies(draws, 5)[24]).toBe(1);
    expect(positionFrequencies(draws, 5)[25]).toBe(1);
  });

  it('蓝球不分位', () => {
    const counts = blueFrequencies(draws);
    expect(counts[2]).toBe(2);
    expect(counts).toHaveLength(BLUE_MAX);
  });

  it('构造 6 个位置红球池与 1 个蓝球池', () => {
    expect(buildPositionPools(draws)).toHaveLength(6);
    expect(buildBluePool(draws).filter((value) => value === 3)).toHaveLength(16_000);
  });
});

describe('池内取样', () => {
  it('从可用号码中随机取一个', () => {
    const pool = [1, 1, 1, 2, 2, 3];
    expect(pickUniqueFromPool(pool, [], () => 0)).toBe(1);
    expect(pickUniqueFromPool(pool, [], () => 0.5)).toBe(2);
    expect(pickUniqueFromPool(pool, [], () => 0.99)).toBe(3);
  });

  it('排除已选号码', () => {
    const pool = [1, 1, 1, 2, 2, 3];
    expect(pickUniqueFromPool(pool, [1, 2], () => 0)).toBe(3);
    expect(pickUniqueFromPool(pool, [1], () => 0)).toBe(2);
  });

  it('池中无可用号码时回退到 1–33 最小未使用号码', () => {
    expect(pickUniqueFromPool([1, 2], [1, 2], () => 0)).toBe(3);
    expect(pickUniqueFromPool([1], Array.from({ length: RED_MAX }, (_, i) => i + 1), () => 0)).toBe(1);
  });
});

describe('时段频率预测', () => {
  it('按切片期数生成合法注面', () => {
    const draws = makeDraws(100);
    const spec = PERIOD_SPECS.find((item) => item.ratio === 0.25) as PeriodSpec;
    const note = predictPeriod(draws, spec, sequence([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7]));
    expect(note.kind).toBe('period');
    expect(note.name).toBe('近25%时段预测');
    expect(note.ratio).toBe(0.25);
    expect(note.sampleSize).toBe(25);
    expectValidNote(note);
  });

  it('固定随机源时输出可重复', () => {
    const draws = makeDraws(100);
    const spec = PERIOD_SPECS[0] as PeriodSpec;
    const values = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7];
    expect(predictPeriod(draws, spec, sequence(values))).toEqual(predictPeriod(draws, spec, sequence(values)));
  });

  it('切片只有 1 期时仍生成合法注面', () => {
    const draws = makeDraws(4);
    const spec = PERIOD_SPECS[3] as PeriodSpec;
    const note = predictPeriod(draws, spec, sequence([0.9, 0.9, 0.9, 0.5, 0.5, 0.5, 0.5]));
    expectValidNote(note);
  });
});

describe('周易卦数预测', () => {
  const identical = Array.from({ length: MIN_DRAWS }, () => ({
    red: [1, 2, 3, 4, 5, 6],
    blue: 7,
  }));

  it('x=1 取各位置最小，同一 x 映射文王卦序第 x 卦', () => {
    const note = predictZhouyi(identical, () => 0);
    expect(note.kind).toBe('zhouyi');
    expect(note.name).toBe('周易卦数预测');
    expect(note.red).toEqual([1, 2, 3, 4, 5, 6]);
    expect(note.blue).toBe(7);
    expect(note.hexagram.number).toBe(1);
    expect(note.hexagram.name).toBe('乾');
    expect(note.hexagram.lines).toEqual([1, 1, 1, 1, 1, 1]);
  });

  it('x=64 映射未济且取排序最后一位', () => {
    const note = predictZhouyi(identical, () => 0.99);
    expect(note.hexagram.number).toBe(64);
    expect(note.hexagram.name).toBe('未济');
    expect(note.hexagram.lines).toEqual([0, 1, 0, 1, 0, 1]);
    expectValidNote(note);
  });

  it('重复时按 x 起循环顺延取下一个位置的值，蓝球取排序第 x 位', () => {
    const sample = Array.from({ length: MIN_DRAWS }, () => ({
      red: [2, 3, 4, 5, 6, 7],
      blue: 1,
    }));
    sample[0] = { red: [2, 2, 4, 5, 6, 7], blue: 2 };

    const note = predictZhouyi(sample, () => 0);
    expect(note.hexagram.number).toBe(1);
    expect(note.red).toEqual([2, 3, 4, 5, 6, 7]);
    expect(note.blue).toBe(1);
  });

  it('循环顺延后仍重复则回退到最小未选号码', () => {
    const sample = Array.from({ length: MIN_DRAWS }, () => ({
      red: [1, 1, 1, 1, 1, 1],
      blue: 1,
    }));
    const note = predictZhouyi(sample, () => 0);
    expect(note.red).toEqual([1, 2, 3, 4, 5, 6]);
    expect(note.blue).toBe(1);
  });

  it('不足 64 期时报错', () => {
    expect(() => predictZhouyi(makeDraws(63), () => 0)).toThrow(/有效数据不足 64 期/);
  });
});

describe('五注生成', () => {
  it('输出 4 注时段频率 + 1 注周易卦数，顺序与名称固定', () => {
    const draws = makeDraws(100);
    const notes = generatePredictions(draws, sequence([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.7]));
    expect(notes.map((note) => note.name)).toEqual([
      '全时段预测',
      '近75%时段预测',
      '近50%时段预测',
      '近25%时段预测',
      '周易卦数预测',
    ]);
    expect(notes.map((note) => (note.kind === 'period' ? note.sampleSize : 0))).toEqual([100, 75, 50, 25, 0]);
    for (const note of notes) {
      expectValidNote(note);
    }
    const zhouyi = notes[4];
    expect(zhouyi?.kind).toBe('zhouyi');
    if (zhouyi?.kind === 'zhouyi') {
      expect(zhouyi.hexagram.number).toBeGreaterThanOrEqual(1);
      expect(zhouyi.hexagram.number).toBeLessThanOrEqual(64);
    }
  });

  it('不足 64 期的数据拒绝预测', () => {
    expect(() => generatePredictions(makeDraws(63))).toThrow(/有效数据不足 64 期/);
  });
});
