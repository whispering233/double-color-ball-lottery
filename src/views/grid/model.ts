/**
 * 走势网格的数据模型（构建期计算，不依赖 DOM）。
 *
 * 口径见 docs/design/20-frontend.md「视图二：走势 /trends」：
 * - 遗漏以全量历史为基准，窗口只决定展示多少行，不截断遗漏计数；
 * - 早于首期之前的期次视为不存在，从首期开始累计；
 * - 行序为最新期在首行，向下依次更早。
 */

/** 网格计算所需的最小开奖记录形状 */
export interface GridDraw {
  issue: string;
  date: string;
  red: number[];
  blue: number;
}

/** 一期一行的遗漏值；0 表示该号码在该期出现（命中） */
export interface GridRow {
  issue: string;
  date: string;
  /** 下标 0 对应红球 01，长度 RED_COUNT */
  redGaps: number[];
  /** 下标 0 对应蓝球 01，长度 BLUE_COUNT */
  blueGaps: number[];
}

export const RED_COUNT = 33;
export const BLUE_COUNT = 16;

export const GRID_WINDOWS = [30, 50, 100] as const;
export type GridWindow = (typeof GRID_WINDOWS)[number];
export const DEFAULT_GRID_WINDOW: GridWindow = 30;

/**
 * 多取一行：窗口内最早期次也要能取到「上一期」，用于重号标记。
 * 该行不参与展示。
 */
export const GRID_ROW_LIMIT = Math.max(...GRID_WINDOWS) + 1;

/** 查询串 `n` 的窗口值；缺省与非法值回退 30（走势不支持 all） */
export function parseGridWindow(raw: string | null | undefined): GridWindow {
  for (const window of GRID_WINDOWS) {
    if (String(window) === raw) return window;
  }
  return DEFAULT_GRID_WINDOW;
}

/**
 * 取最近 count 期，算出每个号码在每期的遗漏值，返回最新期在前的行。
 *
 * 遗漏定义：截至该期、向更早期次连续未出现的期数；该期出现则为 0。
 * 从未出现时累计到首期为止（首期之前视为不存在，不额外累计）。
 *
 * @param draws 全量历史，按时间升序
 * @param count 取最近多少期
 */
export function buildGridRows(draws: GridDraw[], count: number): GridRow[] {
  const first = Math.max(0, draws.length - count);
  const redLastSeen = filledArray(RED_COUNT + 1, -1);
  const blueLastSeen = filledArray(BLUE_COUNT + 1, -1);
  const rows: GridRow[] = [];

  for (let index = 0; index < draws.length; index += 1) {
    const draw = draws[index];
    markRedSeen(redLastSeen, draw.red, index);
    if (draw.blue >= 1 && draw.blue <= BLUE_COUNT) blueLastSeen[draw.blue] = index;
    if (index < first) continue;

    const redGaps = filledArray(RED_COUNT, 0);
    for (let value = 1; value <= RED_COUNT; value += 1) {
      redGaps[value - 1] = index - redLastSeen[value];
    }
    const blueGaps = filledArray(BLUE_COUNT, 0);
    for (let value = 1; value <= BLUE_COUNT; value += 1) {
      blueGaps[value - 1] = index - blueLastSeen[value];
    }
    rows.push({ issue: draw.issue, date: draw.date, redGaps, blueGaps });
  }

  return rows.reverse();
}

function markRedSeen(lastSeen: number[], values: number[], index: number): void {
  for (const value of values) {
    if (value >= 1 && value <= RED_COUNT) lastSeen[value] = index;
  }
}

function filledArray(length: number, value: number): number[] {
  const result: number[] = [];
  for (let index = 0; index < length; index += 1) result.push(value);
  return result;
}
