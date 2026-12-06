import { describe, expect, it } from 'vitest';
import { edgeCount, repeatCount } from '../../src/lib/indicators/relation';

const previous = [1, 5, 10, 15, 20, 25];

describe('重号', () => {
  it('完全相同时为 6', () => {
    expect(repeatCount(previous, previous)).toBe(6);
  });

  it('无交集时为 0', () => {
    expect(repeatCount([2, 6, 11, 16, 21, 26], previous)).toBe(0);
  });

  it('部分相同时按交集计数', () => {
    expect(repeatCount([1, 5, 30, 31, 32, 33], previous)).toBe(2);
  });

  it('首期无上一期时为 0', () => {
    expect(repeatCount(previous, [])).toBe(0);
  });
});

describe('边号', () => {
  it('每个号码都与上期相差 1 时为 6', () => {
    expect(edgeCount([2, 6, 11, 16, 21, 26], previous)).toBe(6);
  });

  it('与上期号码相邻时不计为边号', () => {
    expect(edgeCount(previous, previous)).toBe(0);
  });

  it('首期无上一期时为 0', () => {
    expect(edgeCount(previous, [])).toBe(0);
  });
});
