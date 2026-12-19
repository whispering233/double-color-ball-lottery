import { describe, expect, it } from 'vitest';
import {
  HEXAGRAMS,
  LATER_HEAVEN_RING,
  TRIGRAMS,
  hexagramByNumber,
  selfCheck,
} from '../../src/lib/hexagram';

describe('卦象数据', () => {
  it('自检无报错', () => {
    expect(selfCheck()).toEqual([]);
  });

  it('64 卦按文王卦序连续且唯一', () => {
    expect(HEXAGRAMS).toHaveLength(64);
    expect(HEXAGRAMS.map((item) => item.number)).toEqual(
      Array.from({ length: 64 }, (_, index) => index + 1),
    );
    expect(new Set(HEXAGRAMS.map((item) => item.name)).size).toBe(64);
    expect(HEXAGRAMS[0]?.name).toBe('乾');
    expect(HEXAGRAMS[63]?.name).toBe('未济');
  });

  it('爻序自下而上（初爻在 index 0）', () => {
    expect(hexagramByNumber(1).lines).toEqual([1, 1, 1, 1, 1, 1]);
    expect(hexagramByNumber(2).lines).toEqual([0, 0, 0, 0, 0, 0]);
    expect(hexagramByNumber(3).name).toBe('屯');
    expect(hexagramByNumber(3).lines).toEqual([1, 0, 0, 0, 1, 0]);
    expect(hexagramByNumber(63).name).toBe('既济');
    expect(hexagramByNumber(63).lines).toEqual([1, 0, 1, 0, 1, 0]);
    expect(hexagramByNumber(64).lines).toEqual([0, 1, 0, 1, 0, 1]);
  });

  it('非法卦号报错', () => {
    expect(() => hexagramByNumber(0)).toThrow();
    expect(() => hexagramByNumber(65)).toThrow();
    expect(() => hexagramByNumber(1.5)).toThrow();
  });

  it('后天八卦环按上北下南、自顶顺时针排列', () => {
    expect(LATER_HEAVEN_RING.map((item) => [item.name, item.direction])).toEqual([
      ['坎', '北'],
      ['艮', '东北'],
      ['震', '东'],
      ['巽', '东南'],
      ['离', '南'],
      ['坤', '西南'],
      ['兑', '西'],
      ['乾', '西北'],
    ]);
    expect(TRIGRAMS.find((item) => item.name === '离')?.houtianDirection).toBe('南');
  });
});
