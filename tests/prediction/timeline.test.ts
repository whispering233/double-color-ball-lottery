import { describe, expect, it } from 'vitest';
import {
  CELL_COUNT,
  TIMELINE,
  TIMELINE_TOTAL,
  baguaAngleAt,
  canTrigger,
  finalState,
  hexagramAngleAt,
  rotationProgress,
  stageAt,
  stateAt,
} from '../../src/views/prediction/timeline';

describe('预测动画分镜时间', () => {
  it('阶段顺序连续且总时长在 5–7 秒内', () => {
    expect(TIMELINE.map((mark) => mark.stage)).toEqual([
      'press',
      'mixing',
      'notes',
      'hexagram',
      'settling',
    ]);
    let cursor = 0;
    for (const mark of TIMELINE) {
      expect(mark.start).toBe(cursor);
      expect(mark.end).toBeGreaterThan(mark.start);
      cursor = mark.end;
    }
    expect(TIMELINE_TOTAL).toBe(cursor);
    expect(TIMELINE_TOTAL).toBeGreaterThanOrEqual(5000);
    expect(TIMELINE_TOTAL).toBeLessThanOrEqual(7000);
  });

  it('按时间返回阶段与矩阵填充格数', () => {
    expect(stateAt(0)).toEqual({ stage: 'press', filled: 0 });
    expect(stateAt(399)).toEqual({ stage: 'press', filled: 0 });
    expect(stageAt(400)).toBe('mixing');
    expect(stateAt(2199)).toEqual({ stage: 'mixing', filled: 0 });
    expect(stateAt(2200)).toEqual({ stage: 'notes', filled: 1 });
    expect(stateAt(3999)).toEqual({ stage: 'notes', filled: 28 });
    expect(stateAt(4000)).toEqual({ stage: 'hexagram', filled: 28 });
    expect(stateAt(4599)).toEqual({ stage: 'hexagram', filled: 28 });
    expect(stateAt(4600)).toEqual({ stage: 'hexagram', filled: 29 });
    expect(stateAt(4800)).toEqual({ stage: 'hexagram', filled: 30 });
    expect(stateAt(5600)).toEqual({ stage: 'hexagram', filled: 34 });
    expect(stateAt(5799)).toEqual({ stage: 'hexagram', filled: 34 });
    expect(stateAt(5800)).toEqual({ stage: 'settling', filled: 35 });
    expect(stageAt(5799)).toBe('hexagram');
    expect(stageAt(5800)).toBe('settling');
    expect(stageAt(6199)).toBe('settling');
    expect(stateAt(6200)).toEqual({ stage: 'done', filled: 35 });
  });

  it('矩阵填充格数在整个动画中单调递增并覆盖 0–35', () => {
    let previous = 0;
    for (let elapsed = 0; elapsed <= TIMELINE_TOTAL; elapsed += 50) {
      const { filled } = stateAt(elapsed);
      expect(filled).toBeGreaterThanOrEqual(previous);
      expect(filled).toBeLessThanOrEqual(CELL_COUNT);
      previous = filled;
    }
    expect(stateAt(TIMELINE_TOTAL).filled).toBe(CELL_COUNT);
  });

  it('减少动效的终态与播放完一致', () => {
    expect(finalState()).toEqual(stateAt(TIMELINE_TOTAL));
    expect(finalState()).toEqual({ stage: 'done', filled: CELL_COUNT });
    expect(stateAt(TIMELINE_TOTAL + 5000)).toEqual(finalState());
  });

  it('状态机只在空闲/已定格/错误时允许触发', () => {
    expect(canTrigger('idle')).toBe(true);
    expect(canTrigger('settled')).toBe(true);
    expect(canTrigger('error')).toBe(true);
    expect(canTrigger('loading')).toBe(false);
    expect(canTrigger('running')).toBe(false);
  });
});

describe('八卦盘与 64 卦环旋转', () => {
  it('转动进度从 0 单调增到 1', () => {
    expect(rotationProgress(0)).toBe(0);
    expect(rotationProgress(400)).toBe(0);
    let previous = 0;
    for (let elapsed = 400; elapsed <= TIMELINE_TOTAL; elapsed += 100) {
      const value = rotationProgress(elapsed);
      expect(value).toBeGreaterThanOrEqual(previous);
      previous = value;
    }
    expect(rotationProgress(TIMELINE_TOTAL)).toBe(1);
  });

  it('八卦盘终态回到 0°（后天方位复原）', () => {
    expect(baguaAngleAt(0)).toBe(0);
    expect(baguaAngleAt(TIMELINE_TOTAL) % 360).toBe(0);
  });

  it('64 卦环终态把第 x 卦刻度停在正上方', () => {
    for (const x of [1, 2, 33, 64]) {
      const angle = hexagramAngleAt(TIMELINE_TOTAL, x);
      const step = 360 / 64;
      expect(angle % 360).toBeCloseTo((360 - ((x - 1) * step) % 360) % 360, 5);
    }
    expect(hexagramAngleAt(TIMELINE_TOTAL, 1) % 360).toBe(0);
    expect(hexagramAngleAt(TIMELINE_TOTAL, 64) % 360).toBeCloseTo(360 - (63 * 360) / 64, 5);
  });
});
