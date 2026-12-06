import { axisTicks } from './model';

export interface BarPoint {
  label: string;
  value: number;
  /** 悬浮提示文案，写入 SVG <title> */
  title: string;
}

/** 叠加参考线：横线（期望值）或竖线（理论均值） */
export type BarReference =
  | { kind: 'y'; value: number; label: string }
  | { kind: 'x'; value: number; label: string; domain: [number, number] };

export interface BarChartProps {
  points: BarPoint[];
  /** 画布宽度（CSS 像素），由容器实测传入，保证文字不被缩放 */
  width: number;
  ariaLabel: string;
  tone: 'red' | 'blue' | 'accent';
  reference?: BarReference;
}

const HEIGHT = 240;
const PADDING = { top: 20, right: 14, bottom: 36, left: 40 };
const TICK_COUNT = 4;

/**
 * 柱状/直方图：用内联 SVG 绘制，颜色全部来自 CSS 变量。
 * 每个柱子带 <title>，整图以 role="img" + aria-label 提供数据摘要。
 */
export default function BarChart({ points, width, ariaLabel, tone, reference }: BarChartProps) {
  const plotWidth = Math.max(1, width - PADDING.left - PADDING.right);
  const plotHeight = HEIGHT - PADDING.top - PADDING.bottom;
  const dataMax = points.reduce((max, point) => Math.max(max, point.value), 0);
  const referenceValue = reference?.kind === 'y' ? reference.value : 0;
  const ticks = axisTicks(Math.max(dataMax, referenceValue), TICK_COUNT);
  const yMax = ticks[ticks.length - 1] ?? 1;
  const band = plotWidth / Math.max(1, points.length);
  const barWidth = Math.max(1, band * 0.66);
  const maxChars = points.reduce((max, point) => Math.max(max, point.label.length), 1);
  const labelStep = Math.max(
    1,
    Math.ceil((points.length * (maxChars * 6 + 6)) / plotWidth),
  );

  const yOf = (value: number): number => PADDING.top + plotHeight - (value / yMax) * plotHeight;
  const xCenter = (index: number): number => PADDING.left + band * (index + 0.5);

  return (
    <svg
      class="chart-svg"
      viewBox={`0 0 ${width} ${HEIGHT}`}
      width="100%"
      role="img"
      aria-label={ariaLabel}
    >
      <title>{ariaLabel}</title>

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

      <g class={`chart-bars chart-bars--${tone}`}>
        {points.map((point, index) => {
          const height = Math.max(0, (point.value / yMax) * plotHeight);
          return (
            <rect
              class="chart-bar"
              x={xCenter(index) - barWidth / 2}
              y={PADDING.top + plotHeight - height}
              width={barWidth}
              height={height}
            >
              <title>{point.title}</title>
            </rect>
          );
        })}
      </g>

      {reference?.kind === 'y' ? (
        <g class="chart-reference">
          <line
            class="chart-ref-line"
            x1={PADDING.left}
            x2={width - PADDING.right}
            y1={yOf(reference.value)}
            y2={yOf(reference.value)}
          />
          <text
            class="chart-ref-text"
            x={width - PADDING.right}
            y={12}
            text-anchor="end"
          >
            {reference.label}
          </text>
        </g>
      ) : null}

      {reference?.kind === 'x' ? (
        <g class="chart-reference">
          <line
            class="chart-ref-line"
            x1={referenceX(reference, plotWidth)}
            x2={referenceX(reference, plotWidth)}
            y1={PADDING.top}
            y2={PADDING.top + plotHeight}
          />
          <text
            class="chart-ref-text"
            x={referenceX(reference, plotWidth)}
            y={PADDING.top - 6}
            text-anchor="middle"
          >
            {reference.label}
          </text>
        </g>
      ) : null}

      <line
        class="chart-axis-line"
        x1={PADDING.left}
        x2={width - PADDING.right}
        y1={PADDING.top + plotHeight}
        y2={PADDING.top + plotHeight}
      />

      <g class="chart-labels">
        {points.map((point, index) =>
          index % labelStep === 0 ? (
            <text
              class="chart-tick-text"
              x={xCenter(index)}
              y={HEIGHT - 14}
              text-anchor="middle"
            >
              {point.label}
            </text>
          ) : null,
        )}
      </g>
    </svg>
  );
}

function referenceX(reference: Extract<BarReference, { kind: 'x' }>, plotWidth: number): number {
  const [start, end] = reference.domain;
  const fraction = end === start ? 0.5 : (reference.value - start) / (end - start);
  return PADDING.left + Math.min(1, Math.max(0, fraction)) * plotWidth;
}
