/**
 * 统计视图 island：窗口选择器 + 5 张 SVG 图 + 2 张表。
 * 窗口写入查询串 n（30/50/100/all，非法回退 30），切换时图表整体重建。
 * 「全部」按需 fetch 全量数据，失败时回退内联最近 100 期并提示。
 */

import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { loadAllDraws } from '../../lib/draws';
import BarChart from './BarChart';
import ChartFigure from './ChartFigure';
import ChartTable from './ChartTable';
import GapTable from './GapTable';
import LineChart from './LineChart';
import StructureTable from './StructureTable';
import {
  DEFAULT_STATS_WINDOW,
  FUNDS_UNIT_LABEL,
  STATS_WINDOWS,
  SUM_THEORY_MEAN,
  buildStatsModel,
  parseStatsWindow,
  rangeLabel,
  toYi,
  windowLabel,
} from './model';
import type { StatsDraw, StatsWindow } from './model';
import './charts.css';

export interface StatsAppProps {
  /** 构建期内联的最近 100 期（升序） */
  draws: StatsDraw[];
}

/** SSR 阶段按桌面宽度绘制；挂载后立即换成容器实测宽度 */
const SSR_CHART_WIDTH = 640;
const MIN_CHART_WIDTH = 280;

type ColorScheme = 'light' | 'dark';

function frequencyPeak(labels: string[], counts: number[]): { label: string; count: number } {
  let index = 0;
  for (let cursor = 1; cursor < counts.length; cursor += 1) {
    if (counts[cursor] > counts[index]) index = cursor;
  }
  return { label: labels[index] ?? '', count: counts[index] ?? 0 };
}

function peakOf<T>(items: T[], countOf: (item: T) => number, labelOf: (item: T) => string) {
  let best = items[0];
  for (const item of items) {
    if (best === undefined || countOf(item) > countOf(best)) best = item;
  }
  return best === undefined
    ? { label: '', count: 0 }
    : { label: labelOf(best), count: countOf(best) };
}

function pointsOf(labels: string[], counts: number[], tone: string) {
  return labels.map((label, index) => ({
    label,
    value: counts[index] ?? 0,
    title: `${tone} ${label}：出现 ${counts[index] ?? 0} 次`,
  }));
}

export default function StatsApp({ draws }: StatsAppProps) {
  const [size, setSize] = useState<StatsWindow>(DEFAULT_STATS_WINDOW);
  const [allDraws, setAllDraws] = useState<StatsDraw[] | null>(null);
  const [allFailed, setAllFailed] = useState(false);
  const [width, setWidth] = useState(SSR_CHART_WIDTH);
  const [scheme, setScheme] = useState<ColorScheme>('light');
  const hostRef = useRef<HTMLDivElement>(null);

  // 查询串只能在挂载后读；SSR 与客户端首帧都按缺省 30 渲染，避免 hydration 不一致
  useEffect(() => {
    setSize(parseStatsWindow(new URLSearchParams(location.search).get('n')));
  }, []);

  // 窗口 = 全部 时按需拉全量；失败回退内联切片并提示
  useEffect(() => {
    if (size !== 'all' || allDraws !== null || allFailed) return;
    let cancelled = false;
    loadAllDraws()
      .then((loaded) => {
        if (!cancelled) setAllDraws(loaded);
      })
      .catch(() => {
        if (!cancelled) setAllFailed(true);
      });
    return () => {
      cancelled = true;
    };
  }, [size, allDraws, allFailed]);

  // SVG 以真实 CSS 像素宽度绘制，文字不随 viewBox 缩放
  useEffect(() => {
    const host = hostRef.current;
    if (host === null) return;
    const update = (): void => {
      setWidth(Math.max(MIN_CHART_WIDTH, Math.round(host.clientWidth)));
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(host);
    return () => observer.disconnect();
  }, []);

  // 深色模式切换后重建图表实例（颜色本身来自 CSS 变量，重建遵守图表生命周期约定）
  useEffect(() => {
    const media = matchMedia('(prefers-color-scheme: dark)');
    const update = (): void => setScheme(media.matches ? 'dark' : 'light');
    update();
    media.addEventListener('change', update);
    return () => media.removeEventListener('change', update);
  }, []);

  const source = size === 'all' ? (allDraws ?? draws) : draws;
  const model = useMemo(() => buildStatsModel(source, size), [source, size]);

  const selectWindow = (next: StatsWindow): void => {
    setSize(next);
    const url = new URL(location.href);
    url.searchParams.set('n', String(next));
    history.replaceState(history.state, '', url);
  };

  const scope = windowLabel(size);
  const range = rangeLabel(model.firstIssue, model.lastIssue);
  const statusNote =
    size !== 'all'
      ? ''
      : allFailed
        ? '全量数据加载失败，已回退到内联的最近 100 期。'
        : allDraws === null
          ? '正在加载全量数据…'
          : '';

  const redPeak = frequencyPeak(model.red.labels, model.red.counts);
  const bluePeak = frequencyPeak(model.blue.labels, model.blue.counts);
  const sumPeak = peakOf(
    model.sums,
    (bin) => bin.count,
    (bin) => bin.label,
  );
  const spanPeak = peakOf(
    model.spans,
    (bin) => bin.count,
    (bin) => `${bin.span}`,
  );
  const fundsFirst = model.funds[0]?.issue ?? '—';
  const fundsLast = model.funds[model.funds.length - 1]?.issue ?? '—';

  // 窗口、数据量或主题变化时都换 key，由 Preact 卸载旧图表再挂载新图表
  const chartKey = `${size}-${model.drawCount}-${scheme}`;
  const sumDomain: [number, number] = [
    model.sums[0]?.start ?? 20,
    (model.sums[model.sums.length - 1]?.end ?? 189) + 1,
  ];

  const redAria =
    `红球频率柱状图：${scope}（${range}），共 ${model.drawCount} 期；` +
    `理论期望 ${model.red.expected.toFixed(2)} 次，最高 ${redPeak.count} 次（红球 ${redPeak.label}）。`;
  const blueAria =
    `蓝球频率柱状图：${scope}（${range}），共 ${model.drawCount} 期；` +
    `理论期望 ${model.blue.expected.toFixed(2)} 次，最高 ${bluePeak.count} 次（蓝球 ${bluePeak.label}）。`;
  const sumAria =
    `和值分布直方图：${scope}，分箱 10，理论均值 ${SUM_THEORY_MEAN}；` +
    `出现最多的区间是 ${sumPeak.label}（${sumPeak.count} 次）。`;
  const spanAria =
    `跨度分布直方图：${scope}，取值 5–32；` +
    `出现最多的跨度是 ${spanPeak.label}（${spanPeak.count} 次）。`;
  const fundsAria =
    `资金走势折线图：仅统计数据完整（partial 为 false）的期次，起点 ${fundsFirst}，末期 ${fundsLast}，` +
    `共 ${model.funds.length} 期；销售额与奖池单位${FUNDS_UNIT_LABEL}。` +
    (model.fundsShown.length < model.funds.length
      ? `为保证可读性绘制 ${model.fundsShown.length} 个抽稀点（保留首末与极值）。`
      : '');

  return (
    <div class="stats" ref={hostRef}>
      <div class="stats-toolbar">
        <div class="stats-windows" role="group" aria-label="窗口期数">
          {STATS_WINDOWS.map((option) => (
            <button
              type="button"
              class={option === size ? 'stats-window stats-window--active' : 'stats-window'}
              aria-pressed={option === size}
              onClick={() => selectWindow(option)}
            >
              {option === 'all' ? '全部' : `${option} 期`}
            </button>
          ))}
        </div>
        <p class="stats-summary">
          {scope}（{range}），共 {model.drawCount} 期。
        </p>
      </div>
      {statusNote === '' ? null : (
        <p class="stats-note" role="status">
          {statusNote}
        </p>
      )}

      <ChartFigure
        title="红球频率"
        summary={`理论期望 ${model.red.expected.toFixed(2)} 次/号 · 最高 ${redPeak.count} 次（红球 ${redPeak.label}）`}
        table={
          <ChartTable
            caption={`红球频率（${scope}）：33 个红球在窗口内的出现次数。`}
            head={['号码', '出现次数', '理论期望']}
            rows={model.red.labels.map((label, index) => [
              label,
              model.red.counts[index] ?? 0,
              model.red.expected.toFixed(2),
            ])}
          />
        }
      >
        <BarChart
          key={`red-${chartKey}`}
          points={pointsOf(model.red.labels, model.red.counts, '红球')}
          width={width}
          ariaLabel={redAria}
          tone="red"
          reference={{ kind: 'y', value: model.red.expected, label: `期望 ${model.red.expected.toFixed(2)}` }}
        />
      </ChartFigure>

      <ChartFigure
        title="蓝球频率"
        summary={`理论期望 ${model.blue.expected.toFixed(2)} 次/号 · 最高 ${bluePeak.count} 次（蓝球 ${bluePeak.label}）`}
        table={
          <ChartTable
            caption={`蓝球频率（${scope}）：16 个蓝球在窗口内的出现次数。`}
            head={['号码', '出现次数', '理论期望']}
            rows={model.blue.labels.map((label, index) => [
              label,
              model.blue.counts[index] ?? 0,
              model.blue.expected.toFixed(2),
            ])}
          />
        }
      >
        <BarChart
          key={`blue-${chartKey}`}
          points={pointsOf(model.blue.labels, model.blue.counts, '蓝球')}
          width={width}
          ariaLabel={blueAria}
          tone="blue"
          reference={{
            kind: 'y',
            value: model.blue.expected,
            label: `期望 ${model.blue.expected.toFixed(2)}`,
          }}
        />
      </ChartFigure>

      <ChartFigure
        title="和值分布"
        summary={`分箱 10 · 理论均值 ${SUM_THEORY_MEAN} · 众数区间 ${sumPeak.label}（${sumPeak.count} 次）`}
        table={
          <ChartTable
            caption={`和值分布（${scope}）：分箱 10 的出现次数，理论均值 ${SUM_THEORY_MEAN}。`}
            head={['和值区间', '出现次数']}
            rows={model.sums.map((bin) => [bin.label, bin.count])}
          />
        }
      >
        <BarChart
          key={`sum-${chartKey}`}
          points={model.sums.map((bin) => ({
            label: bin.label,
            value: bin.count,
            title: `和值 ${bin.label}：${bin.count} 次`,
          }))}
          width={width}
          ariaLabel={sumAria}
          tone="accent"
          reference={{ kind: 'x', value: SUM_THEORY_MEAN, label: `理论均值 ${SUM_THEORY_MEAN}`, domain: sumDomain }}
        />
      </ChartFigure>

      <ChartFigure
        title="跨度分布"
        summary={`取值 5–32 · 众数跨度 ${spanPeak.label}（${spanPeak.count} 次）`}
        table={
          <ChartTable
            caption={`跨度分布（${scope}）：跨度 5–32 的出现次数。`}
            head={['跨度', '出现次数']}
            rows={model.spans.map((bin) => [bin.span, bin.count])}
          />
        }
      >
        <BarChart
          key={`span-${chartKey}`}
          points={model.spans.map((bin) => ({
            label: `${bin.span}`,
            value: bin.count,
            title: `跨度 ${bin.span}：${bin.count} 次`,
          }))}
          width={width}
          ariaLabel={spanAria}
          tone="accent"
        />
      </ChartFigure>

      <ChartFigure
        title="资金走势"
        summary={
          `仅统计完整期次 · 起点 ${fundsFirst} · 末期 ${fundsLast} · 共 ${model.funds.length} 期 · 单位${FUNDS_UNIT_LABEL}` +
          (model.fundsShown.length < model.funds.length
            ? `（绘制 ${model.fundsShown.length} 个抽稀点）`
            : '')
        }
        table={
          <ChartTable
            caption={
              `资金走势（${scope}）：仅含 partial 为 false 的期次，共 ${model.funds.length} 期` +
              (model.fundsShown.length < model.funds.length
                ? `；表格与图形使用同一份抽稀结果（${model.fundsShown.length} 点，含首末与极值）。`
                : '。')
            }
            head={['期号', `销售额（${FUNDS_UNIT_LABEL}）`, `奖池（${FUNDS_UNIT_LABEL}）`]}
            rows={model.fundsShown.map((point) => [
              point.issue,
              toYi(point.sales).toFixed(2),
              toYi(point.pool).toFixed(2),
            ])}
          />
        }
      >
        <LineChart
          key={`funds-${chartKey}`}
          points={model.fundsShown}
          width={width}
          ariaLabel={fundsAria}
        />
      </ChartFigure>

      <section class="stats-section">
        <h3 class="chart-title">遗漏排行</h3>
        <p class="chart-summary">
          当前遗漏 ÷ 平均遗漏 = 欲出机率（比值，不是概率）；所有遗漏都在当前窗口内计算。
        </p>
        <GapTable rows={model.gaps} scopeLabel={scope} />
      </section>

      <section class="stats-section">
        <h3 class="chart-title">结构分布</h3>
        <p class="chart-summary">奇偶比 / 大小比 / 三区比 / 012 路在窗口内的出现次数与占比。</p>
        <StructureTable groups={model.structures} scopeLabel={scope} />
      </section>
    </div>
  );
}
