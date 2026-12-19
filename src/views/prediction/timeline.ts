/** 预测动画的分镜时间与状态机（纯函数，供视图与单测共用）。 */

export type Stage = 'press' | 'mixing' | 'notes' | 'hexagram' | 'settling' | 'done';
export type UiStage = Stage | 'idle';
export type UiPhase = 'idle' | 'loading' | 'running' | 'settled' | 'error';

export interface TimelineMark {
  stage: Exclude<Stage, 'done'>;
  start: number;
  end: number;
}

export const TIMELINE: readonly TimelineMark[] = [
  { stage: 'press', start: 0, end: 400 },
  { stage: 'mixing', start: 400, end: 2200 },
  { stage: 'notes', start: 2200, end: 4000 },
  { stage: 'hexagram', start: 4000, end: 5800 },
  { stage: 'settling', start: 5800, end: 6200 },
];

export const TIMELINE_TOTAL = 6200;
export const HEXAGRAM_COUNT = 64;
export const RING_TURNS = 4;
export const BAGUA_TURNS = 3;

/** 5 注 × (6 红 + 1 蓝) 圆形号码球总数 */
export const CELL_COUNT = 35;
export const FIRST_FOUR_ROWS_CELLS = 28;

export interface AnimationState {
  stage: Stage;
  /** 已填满的圆球数（0–35，按行从左到右、从上到下） */
  filled: number;
}

export function stateAt(elapsed: number): AnimationState {
  if (elapsed >= TIMELINE_TOTAL) return { stage: 'done', filled: CELL_COUNT };
  const clamped = Math.max(0, elapsed);
  const stage = stageAt(clamped);
  return { stage, filled: filledAt(clamped, stage) };
}

export function stageAt(elapsed: number): Stage {
  if (elapsed >= TIMELINE_TOTAL) return 'done';
  const clamped = Math.max(0, elapsed);
  for (const mark of TIMELINE) {
    if (clamped >= mark.start && clamped < mark.end) return mark.stage;
  }
  return 'done';
}

function filledAt(elapsed: number, stage: Stage): number {
  if (elapsed < 2200) return 0;
  if (stage === 'notes') {
    const step = (4000 - 2200) / FIRST_FOUR_ROWS_CELLS;
    return Math.min(FIRST_FOUR_ROWS_CELLS, Math.floor((elapsed - 2200) / step) + 1);
  }
  if (stage === 'hexagram') {
    if (elapsed < 4600) return FIRST_FOUR_ROWS_CELLS;
    const extra = Math.min(6, Math.floor((elapsed - 4600) / 200) + 1);
    return FIRST_FOUR_ROWS_CELLS + extra;
  }
  return CELL_COUNT;
}

export function finalState(): AnimationState {
  return { stage: 'done', filled: CELL_COUNT };
}

export function canTrigger(phase: UiPhase): boolean {
  return phase !== 'loading' && phase !== 'running';
}

/** 八卦盘与 64 卦环的转动进度：0 → 1（加速 → 匀速 → 减速 → 定格） */
export function rotationProgress(elapsed: number): number {
  if (elapsed <= 400) return 0;
  if (elapsed < 2200) {
    const p = (elapsed - 400) / 1800;
    return 0.25 * p * p;
  }
  if (elapsed < 4000) {
    const p = (elapsed - 2200) / 1800;
    return 0.25 + 0.4 * p;
  }
  if (elapsed < 5800) {
    const p = (elapsed - 4000) / 1800;
    const eased = 1 - (1 - p) ** 3;
    return 0.65 + 0.35 * eased;
  }
  return 1;
}

/** 后天八卦盘：转 BAGUA_TURNS 圈，终态回到 0°（方位复原） */
export function baguaAngleAt(elapsed: number): number {
  return BAGUA_TURNS * 360 * rotationProgress(elapsed);
}

/** 64 卦环：转 RING_TURNS 圈，终态把文王卦序第 x 卦的刻度停在正上方 */
export function hexagramAngleAt(elapsed: number, hexagramNumber: number): number {
  const step = 360 / HEXAGRAM_COUNT;
  const target = RING_TURNS * 360 - (hexagramNumber - 1) * step;
  return target * rotationProgress(elapsed);
}
