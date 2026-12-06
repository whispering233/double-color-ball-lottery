/**
 * 统计视图的数据模型：纯函数，构建期与客户端共用，不依赖 DOM。
 *
 * 口径见 docs/design/20-frontend.md「视图三：统计 /stats」与「指标口径」：
 * - 所有指标都在当前窗口内计算，不做跨窗口缓存；
 * - 资金走势只使用 partial === false 的期次（完整数据自 2005001 起）；
 * - 直方图分箱从固定下界开始，空箱保留，窗口切换后坐标轴不跳动。
 */

import type { GapStat } from '../../lib/indicators';
import {
  bigSmallRatio,
  blueSequences,
  frequencyOf,
  gapStats,
  mod012Ratio,
  oddEvenRatio,
  redSequences,
  sliceWindow,
  spanOf,
  sumOf,
  zoneRatio,
} from '../../lib/indicators';

/** 统计视图只需要这些字段，页面在构建期把 Draw 裁成最小形状后再交给 island */
export interface StatsDraw {
  issue: string;
  red: number[];
  blue: number;
  sales: number | null;
  pool: number | null;
  partial: boolean;
}

export const RED_COUNT = 33;
export const BLUE_COUNT = 16;
/** 每期开出的红球个数与蓝球个数，用于理论期望线 */
const RED_PICK = 6;
const BLUE_PICK = 1;

export const STATS_WINDOWS = [30, 50, 100, 'all'] as const;
export type StatsWindow = (typeof STATS_WINDOWS)[number];
export const DEFAULT_STATS_WINDOW: StatsWindow = 30;

/** 查询串 n 的窗口值；缺省与非法值回退 30 */
export function parseStatsWindow(raw: string | null | undefined): StatsWindow {
  for (const size of STATS_WINDOWS) {
    if (String(size) === raw) return size;
  }
  return DEFAULT_STATS_WINDOW;
}

export function windowLabel(size: StatsWindow): string {
  return size === 'all' ? '全部历史' : `最近 ${size} 期`;
}

/** 期号区间文案；空窗口返回「暂无期次」 */
export function rangeLabel(firstIssue: string, lastIssue: string): string {
  if (firstIssue === '' || lastIssue === '') return '暂无期次';
  return `第 ${firstIssue}–${lastIssue} 期`;
}

export interface StatsWindowSlice {
  /** 当前窗口内的期次，保持「旧 → 新」顺序 */
  draws: StatsDraw[];
  drawCount: number;
  firstIssue: string;
  lastIssue: string;
}

export function sliceStatsWindow(draws: StatsDraw[], size: StatsWindow): StatsWindowSlice {
  const sliced = sliceWindow(draws, size);
  return {
    draws: sliced,
    drawCount: sliced.length,
    firstIssue: sliced[0]?.issue ?? '',
    lastIssue: sliced[sliced.length - 1]?.issue ?? '',
  };
}

export interface FrequencyChart {
  /** 号码标签，如 '01' */
  labels: string[];
  /** 与 labels 一一对应的出现次数 */
  counts: number[];
  /** 理论期望：窗口期数 × 每期开出个数 / 号码总数 */
  expected: number;
}

export function redFrequencyChart(draws: StatsDraw[]): FrequencyChart {
  return {
    labels: numberLabels(RED_COUNT),
    counts: frequencyOf(redSequences(draws), RED_COUNT),
    expected: (draws.length * RED_PICK) / RED_COUNT,
  };
}

export function blueFrequencyChart(draws: StatsDraw[]): FrequencyChart {
  return {
    labels: numberLabels(BLUE_COUNT),
    counts: frequencyOf(blueSequences(draws), BLUE_COUNT),
    expected: (draws.length * BLUE_PICK) / BLUE_COUNT,
  };
}

export const SUM_BIN_SIZE = 10;
/** 和值理论均值：(21 + 183) / 2 */
export const SUM_THEORY_MEAN = 102;

export interface HistogramBin {
  /** 闭区间下界 */
  start: number;
  /** 闭区间上界 */
  end: number;
  label: string;
  count: number;
}

/**
 * 和值直方图：分箱 10，区间从 20–29 到 180–189，
 * 覆盖口径允许的全部和值 21–183；没有样本的箱子也保留。
 */
export function sumHistogram(draws: StatsDraw[]): HistogramBin[] {
  const bins: HistogramBin[] = [];
  const first = Math.floor(21 / SUM_BIN_SIZE) * SUM_BIN_SIZE;
  const last = Math.ceil(183 / SUM_BIN_SIZE) * SUM_BIN_SIZE;
  for (let start = first; start < last; start += SUM_BIN_SIZE) {
    const end = start + SUM_BIN_SIZE - 1;
    bins.push({ start, end, label: `${start}–${end}`, count: 0 });
  }
  for (const draw of draws) {
    const index = Math.floor((sumOf(draw.red) - first) / SUM_BIN_SIZE);
    if (index >= 0 && index < bins.length) bins[index].count += 1;
  }
  return bins;
}

export const SPAN_MIN = 5;
export const SPAN_MAX = 32;

export interface SpanBin {
  span: number;
  count: number;
}

/** 跨度分布：取值 5–32 逐值一档，空档保留 */
export function spanHistogram(draws: StatsDraw[]): SpanBin[] {
  const bins: SpanBin[] = [];
  for (let span = SPAN_MIN; span <= SPAN_MAX; span += 1) {
    bins.push({ span, count: 0 });
  }
  for (const draw of draws) {
    const span = spanOf(draw.red);
    if (span >= SPAN_MIN && span <= SPAN_MAX) bins[span - SPAN_MIN].count += 1;
  }
  return bins;
}

export type BallTone = 'red' | 'blue';

export interface GapRow extends GapStat {
  tone: BallTone;
}

/**
 * 遗漏排行：33 红 + 16 蓝，按欲出机率降序；
 * 同值依次按当前遗漏降序、红先蓝后、号码升序，保证结果稳定。
 */
export function gapRanking(draws: StatsDraw[]): GapRow[] {
  const rows: GapRow[] = [
    ...gapStats(redSequences(draws), RED_COUNT).map((stat) => ({ ...stat, tone: 'red' as const })),
    ...gapStats(blueSequences(draws), BLUE_COUNT).map((stat) => ({ ...stat, tone: 'blue' as const })),
  ];
  return rows.sort(compareGap);
}

function compareGap(a: GapRow, b: GapRow): number {
  if (b.expectation !== a.expectation) return b.expectation - a.expectation;
  if (b.current !== a.current) return b.current - a.current;
  if (a.tone !== b.tone) return a.tone === 'red' ? -1 : 1;
  return a.number - b.number;
}

export interface StructureRow {
  /** 比值文案，如 '4:2' 或 '2:2:2' */
  label: string;
  count: number;
  /** 占比，保留 1 位小数 */
  percent: number;
}

export interface StructureGroup {
  key: string;
  title: string;
  rows: StructureRow[];
}

/** 结构分布：四组比值的出现次数与百分比，只列出现过的组合 */
export function structureGroups(draws: StatsDraw[]): StructureGroup[] {
  const oddEven = new Map<string, number>();
  const bigSmall = new Map<string, number>();
  const zones = new Map<string, number>();
  const mods = new Map<string, number>();

  for (const draw of draws) {
    const odd = oddEvenRatio(draw.red);
    bump(oddEven, `${odd.odd}:${odd.even}`);
    const size = bigSmallRatio(draw.red);
    bump(bigSmall, `${size.big}:${size.small}`);
    const zone = zoneRatio(draw.red);
    bump(zones, `${zone[0]}:${zone[1]}:${zone[2]}`);
    const mod = mod012Ratio(draw.red);
    bump(mods, `${mod[0]}:${mod[1]}:${mod[2]}`);
  }

  const total = draws.length;
  return [
    { key: 'odd-even', title: '奇偶比', rows: structureRows(oddEven, total) },
    { key: 'big-small', title: '大小比', rows: structureRows(bigSmall, total) },
    { key: 'zone', title: '三区比', rows: structureRows(zones, total) },
    { key: 'mod012', title: '012 路', rows: structureRows(mods, total) },
  ];
}

function bump(counter: Map<string, number>, label: string): void {
  counter.set(label, (counter.get(label) ?? 0) + 1);
}

function structureRows(counter: Map<string, number>, total: number): StructureRow[] {
  const rows: StructureRow[] = [];
  for (const [label, count] of counter) {
    rows.push({ label, count, percent: total === 0 ? 0 : Math.round((count / total) * 1000) / 10 });
  }
  rows.sort((a, b) => b.count - a.count || compareText(a.label, b.label));
  return rows;
}

function compareText(a: string, b: string): number {
  if (a === b) return 0;
  return a < b ? -1 : 1;
}

export interface FundsPoint {
  issue: string;
  /** 销售额，单位：元 */
  sales: number;
  /** 奖池，单位：元 */
  pool: number;
}

export const FUNDS_UNIT = 100_000_000;
export const FUNDS_UNIT_LABEL = '亿元';
/** 完整数据（partial === false）的首期 */
export const FUNDS_FIRST_ISSUE = '2005001';
/**
 * 折线最多绘制的点数。资金图最长 3000+ 期，
 * 按本视图最大画布宽度（约 720 px）每 3 px 一个点取 240 点，避免 SVG 节点过多。
 */
export const FUNDS_MAX_POINTS = 240;

/** 资金走势：只保留 bool 完整（partial === false）且销售额/奖池齐全的期次 */
export function fundsPoints(draws: StatsDraw[]): FundsPoint[] {
  const points: FundsPoint[] = [];
  for (const draw of draws) {
    if (draw.partial || draw.sales === null || draw.pool === null) continue;
    points.push({ issue: draw.issue, sales: draw.sales, pool: draw.pool });
  }
  return points;
}

/** 元 → 亿元 */
export function toYi(value: number): number {
  return value / FUNDS_UNIT;
}

/**
 * 折线抽稀：始终保留首末点与销售额、奖池各自的极值点，
 * 其余名额按下标等距补齐。抽稀只用于绘制与「等价数据表」，极值不会丢失。
 */
export function sampleFundsPoints(
  points: FundsPoint[],
  maxPoints = FUNDS_MAX_POINTS,
): FundsPoint[] {
  const limit = Math.max(6, Math.floor(maxPoints));
  if (points.length <= limit) return points.slice();

  const picked = new Set<number>([0, points.length - 1]);
  let minSales = 0;
  let maxSales = 0;
  let minPool = 0;
  let maxPool = 0;
  for (let index = 1; index < points.length; index += 1) {
    const point = points[index];
    if (point.sales < points[minSales].sales) minSales = index;
    if (point.sales > points[maxSales].sales) maxSales = index;
    if (point.pool < points[minPool].pool) minPool = index;
    if (point.pool > points[maxPool].pool) maxPool = index;
  }
  for (const index of [minSales, maxSales, minPool, maxPool]) picked.add(index);

  const slots = limit - picked.size;
  const stride = (points.length - 1) / (slots + 1);
  for (let slot = 1; slot <= slots; slot += 1) picked.add(Math.round(slot * stride));

  return [...picked].sort((a, b) => a - b).map((index) => points[index]);
}

/**
 * 轴刻度：0 起、等距、上限覆盖最大值。步长取 1/2/5/10 × 10^n，
 * 使编码过的值保持整数（亿元与次数都用同一套规则）。
 */
export function axisTicks(maxValue: number, count = 4): number[] {
  const target = Number.isFinite(maxValue) && maxValue > 0 ? maxValue : 1;
  const rough = target / Math.max(1, count);
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const normalized = rough / magnitude;
  const rawStep = (normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 5 ? 5 : 10) * magnitude;
  // 次数与亿元都是整数域：最大值为整数且原始步长小于 1 时抬到 1，避免出现 0.5 次的刻度
  const step = Number.isInteger(target) ? Math.max(1, rawStep) : rawStep;
  const top = Math.ceil(target / step) * step;
  const ticks: number[] = [];
  for (let value = 0; value <= top + step / 2; value += step) ticks.push(roundTick(value));
  return ticks;
}

function roundTick(value: number): number {
  return Math.round(value * 1e6) / 1e6;
}

export interface StatsModel {
  size: StatsWindow;
  drawCount: number;
  firstIssue: string;
  lastIssue: string;
  red: FrequencyChart;
  blue: FrequencyChart;
  sums: HistogramBin[];
  spans: SpanBin[];
  gaps: GapRow[];
  structures: StructureGroup[];
  /** 当前窗口内全部完整期次 */
  funds: FundsPoint[];
  /** 绘制与等价数据表共用的抽稀结果 */
  fundsShown: FundsPoint[];
}

export function buildStatsModel(draws: StatsDraw[], size: StatsWindow): StatsModel {
  const slice = sliceStatsWindow(draws, size);
  const funds = fundsPoints(slice.draws);
  return {
    size,
    drawCount: slice.drawCount,
    firstIssue: slice.firstIssue,
    lastIssue: slice.lastIssue,
    red: redFrequencyChart(slice.draws),
    blue: blueFrequencyChart(slice.draws),
    sums: sumHistogram(slice.draws),
    spans: spanHistogram(slice.draws),
    gaps: gapRanking(slice.draws),
    structures: structureGroups(slice.draws),
    funds,
    fundsShown: sampleFundsPoints(funds),
  };
}

function numberLabels(count: number): string[] {
  const labels: string[] = [];
  for (let value = 1; value <= count; value += 1) labels.push(pad2(value));
  return labels;
}

export function pad2(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}
