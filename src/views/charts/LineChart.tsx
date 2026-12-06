import { FUNDS_UNIT_LABEL, axisTicks, toYi } from './model';
import type { FundsPoint } from './model';

export interface LineChartProps {
  /** 抽稀后的资金序列，按时间升序 */
  points: FundsPoint[];
  /** 画布宽度（CSS 像素），由容器实测传入 */
  width: number;
  ariaLabel: string;
}

const HEIGHT = 240;
const PADDING = { top: 28, right: 14, bottom: 30, left: 44 };
const TICK_COUNT = 5;

/**
 * 资金走势双序列折线：销售额与奖池都换算成「亿元」。
 * 起点、末期与单位直接标注在图上；每个数据点带 <title>，数据表提供等价内容。
 */
export default function LineChart({ points, width, ariaLabel }: LineChartProps) {
  const plotWidth = Math.max(1, width - PADDING.left - PADDING.right);
  const plotHeight = HEIGHT - PADDING.top - PADDING.bottom;
  const sales = points.map((point) => toYi(point.sales));
  const pool = points.map((point) => toYi(point.pool));
  const dataMax = Math.max(0, ...sales, ...pool);
  const ticks = axisTicks(dataMax, TICK_COUNT);
  const yMax = ticks[ticks.length - 1] ?? 1;

  const xOf = (index: number): number =>
    PADDING.left +
    (points.length <= 1 ? plotWidth / 2 : (index / (points.length - 1)) * plotWidth);
  const yOf = (value: number): number => PADDING.top + plotHeight - (value / yMax) * plotHeight;
  const salesPath = linePath(sales, xOf, yOf);
  const poolPath = linePath(pool, xOf, yOf);
  const first = points[0];
  const last = points[points.length - 1];

  return (
    <div class="chart-plot">
      <ul class="chart-legend">
        <li>
          <span class="chart-swatch chart-swatch--sales" aria-hidden="true" />
          销售额
        </li>
        <li>
          <span class="chart-swatch chart-swatch--pool" aria-hidden="true" />
          奖池
        </li>
      </ul>

      <svg
        class="chart-svg"
        viewBox={`0 0 ${width} ${HEIGHT}`}
        width="100%"
        role="img"
        aria-label={ariaLabel}
      >
        <title>{ariaLabel}</title>

        <text class="chart-note-text" x={PADDING.left} y={12} text-anchor="start">
          {first === undefined ? '起点：暂无期次' : `起点 ${first.issue}`}
        </text>
        <text class="chart-note-text" x={width - PADDING.right} y={12} text-anchor="end">
          单位：{FUNDS_UNIT_LABEL}
        </text>

        <g class="chart-grid">
          {ticks.map((tick) => (
            <g>
              <line
                class="chart-grid-line"
                x1={PADDING.left}
                x2={width - PADDING.right}
                y1={yOf(tick)}
                y2={yOf(tick)}
              />
              <text
                class="chart-tick-text"
                x={PADDING.left - 6}
                y={yOf(tick) + 3}
                text-anchor="end"
              >
                {tick}
              </text>
            </g>
          ))}
        </g>

        <line
          class="chart-axis-line"
          x1={PADDING.left}
          x2={width - PADDING.right}
          y1={PADDING.top + plotHeight}
          y2={PADDING.top + plotHeight}
        />

        <path class="chart-line chart-line--sales" d={salesPath} fill="none" />
        <path class="chart-line chart-line--pool" d={poolPath} fill="none" />

        <g class="chart-dots">
          {points.map((point, index) => (
            <circle class="chart-dot chart-dot--sales" cx={xOf(index)} cy={yOf(sales[index])} r="1.8">
              <title>{`${point.issue} 销售额 ${sales[index].toFixed(2)} ${FUNDS_UNIT_LABEL}`}</title>
            </circle>
          ))}
          {points.map((point, index) => (
            <circle class="chart-dot chart-dot--pool" cx={xOf(index)} cy={yOf(pool[index])} r="1.8">
              <title>{`${point.issue} 奖池 ${pool[index].toFixed(2)} ${FUNDS_UNIT_LABEL}`}</title>
            </circle>
          ))}
        </g>

        {first === undefined ? null : (
          <g class="chart-labels">
            <text class="chart-tick-text" x={xOf(0)} y={HEIGHT - 12} text-anchor="start">
              {first.issue}
            </text>
            <text
              class="chart-tick-text"
              x={xOf(points.length - 1)}
              y={HEIGHT - 12}
              text-anchor="end"
            >
              {last.issue}
            </text>
          </g>
        )}
      </svg>
    </div>
  );
}

/** 折线路径：相邻点用直线连接，坐标保留 1 位小数控制 DOM 体积 */
function linePath(
  values: number[],
  xOf: (index: number) => number,
  yOf: (value: number) => number,
): string {
  return values
    .map((value, index) => `${index === 0 ? 'M' : 'L'}${xOf(index).toFixed(1)} ${yOf(value).toFixed(1)}`)
    .join(' ');
}
