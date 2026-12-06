import type { ComponentChildren } from 'preact';

export interface ChartFigureProps {
  title: string;
  /** 一句话摘要，同时用于图表的 aria-label 文案 */
  summary: string;
  /** SVG 图形 */
  children: ComponentChildren;
  /** 等价数据表（可展开） */
  table: ComponentChildren;
}

/**
 * 图表外壳：标题 + 摘要 + 图形 + 可折叠等价数据表。
 * 5 张图共用，保证每张图都有可访问的文本替代。
 */
export default function ChartFigure({ title, summary, children, table }: ChartFigureProps) {
  return (
    <figure class="chart-figure">
      <figcaption class="chart-caption">
        <h3 class="chart-title">{title}</h3>
        <p class="chart-summary">{summary}</p>
      </figcaption>
      {children}
      <details class="chart-details">
        <summary>查看等价数据表</summary>
        {table}
      </details>
    </figure>
  );
}
