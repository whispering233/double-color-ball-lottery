/**
 * 回测区 island：按钮触发五策略横向回测，展示各级命中注数、命中率与偏差（σ）。
 *
 * 回测本身是纯函数（lib/predict/backtest），本组件只负责取数、计时与展示。
 * 全量数据在点击后按需加载，失败时回退构建期内联的最近 100 期并提示。
 */

import { useEffect, useMemo, useState } from 'preact/hooks';
import { loadAllDraws } from '../../lib/draws';
import {
  EXPANSION_WARMUP,
  PRIZE_LABELS,
  PRIZE_LEVELS,
  PRIZE_PROBABILITY_TEXT,
  backtestWindows,
  runBacktest,
} from '../../lib/predict/backtest';
import type { BacktestResult } from '../../lib/predict/backtest/types';
import type { RedBlueDraw, StrategyCode } from '../../lib/predict/strategies/types';
import {
  formatCount,
  levelCell,
  verdictSummary,
  withRandomBaseline,
} from './backtest';
import { windowLabel } from './params';
import type { WindowSize } from './params';
import './backtest.css';

interface Props {
  /** 基准种子，取自地址栏参数 */
  seed: number;
  /** 窗口：固定期数或「全部」（扩张窗口） */
  window: WindowSize;
  /** 当前勾选的策略；纯随机会作为基线自动补上 */
  strategies: StrategyCode[];
  /** 每期注数，与预测区共用 */
  ticketsPerPeriod: number;
  /** 构建期内联的最近 100 期，全量数据加载失败时回退用 */
  inlineDraws: RedBlueDraw[];
}

interface Report {
  result: BacktestResult;
  elapsedMs: number;
  /** 数据来源：全量或内联回退 */
  source: 'full' | 'inline';
}

/** 让「正在回测」先绘制一帧，再开始同步计算 */
function nextPaint(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

export default function BacktestPanel({
  seed,
  window: windowSize,
  strategies,
  ticketsPerPeriod,
  inlineDraws,
}: Props) {
  const [phase, setPhase] = useState<'idle' | 'busy'>('idle');
  const [report, setReport] = useState<Report | null>(null);
  const [failure, setFailure] = useState('');

  const selection = useMemo(() => withRandomBaseline(strategies), [strategies]);
  const selectionKey = selection.join(',');

  // 参数一变就丢弃旧结果，避免用旧参数的表解释新参数；selectionKey 代表选号集合本身
  useEffect(() => {
    setReport(null);
    setFailure('');
    setPhase('idle');
  }, [seed, windowSize, ticketsPerPeriod, selectionKey]);

  async function run() {
    if (strategies.length === 0) return;
    setFailure('');
    setReport(null);
    setPhase('busy');
    await nextPaint();

    let draws = inlineDraws;
    let source: Report['source'] = 'inline';
    try {
      draws = await loadAllDraws();
      source = 'full';
    } catch {
      source = 'inline';
    }

    const started = performance.now();
    try {
      const result = runBacktest({
        windows: backtestWindows(draws, windowSize),
        strategies: selection,
        seed,
        ticketsPerPeriod,
      });
      setReport({ result, elapsedMs: performance.now() - started, source });
    } catch (error) {
      setFailure(error instanceof Error ? error.message : String(error));
    }
    setPhase('idle');
  }

  function renderTable(result: BacktestResult) {
    return (
      <div class="backtest__scroll" role="region" aria-label="五策略回测对比表" tabIndex={0}>
        <table class="backtest__table">
          <caption class="sr-only">
            五策略回测：各奖级命中注数与命中率，以及与理论期望的偏差；纯随机为基线
          </caption>
          <thead>
            <tr>
              <th scope="col">奖级</th>
              <th scope="col">理论概率</th>
              {result.strategies.map((strategy) => (
                <th scope="col" key={strategy.strategy}>
                  {strategy.name}
                  {strategy.strategy === 'random' ? (
                    <span class="backtest__tag">基线</span>
                  ) : null}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {PRIZE_LEVELS.map((level, index) => (
              <tr key={level}>
                <th scope="row">{PRIZE_LABELS[level]}</th>
                <td class="backtest__num">
                  <span class="backtest__hits">{PRIZE_PROBABILITY_TEXT[level]}</span>
                  <span class="backtest__detail">
                    期望 {(result.strategies[0]?.levels[index]?.expected ?? 0).toFixed(2)} 注
                  </span>
                </td>
                {result.strategies.map((strategy) => {
                  const cell = levelCell(strategy.levels[index]);
                  return (
                    <td key={strategy.strategy}>
                      <span class="backtest__hits">{cell.hits}</span>
                      <span class="backtest__detail">{cell.detail}</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">总注数</th>
              <td />
              {result.strategies.map((strategy) => (
                <td class="backtest__num" key={strategy.strategy}>
                  {formatCount(strategy.tickets)}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    );
  }

  function renderReport(current: Report) {
    const { result } = current;
    if (result.periods === 0) {
      return (
        <p class="backtest__notice">
          可用期次不足：窗口「{windowLabel(windowSize)}」需要更多期开奖数据，当前只有
          {current.source === 'full' ? '全量数据' : '内联的最近 100 期'}可用。
        </p>
      );
    }
    const tickets = result.strategies[0]?.tickets ?? 0;
    return (
      <>
        <p class="backtest__summary" role="status">
          回测 {formatCount(result.periods)} 期 · 每期 {result.ticketsPerPeriod} 注 · 每策略{' '}
          {formatCount(tickets)} 注 · 耗时 {Math.round(current.elapsedMs)} ms
        </p>
        {current.source === 'inline' ? (
          <p class="backtest__notice">全量数据加载失败，已回退最近 100 期。</p>
        ) : null}
        {renderTable(result)}
        <p class="backtest__verdict">{verdictSummary(result)}</p>
        <p class="backtest__legend">
          每格为命中注数，下行是命中率与偏差；第二列是理论概率与理论期望注数。|偏差| &lt; 3σ
          记为「与随机不可区分」，理论期望 &lt; 5 注的奖级只标注「样本不足」。号码只用回测窗口内
          严格早于当期的开奖生成。
        </p>
      </>
    );
  }

  return (
    <section class="backtest" aria-labelledby="backtest-title">
      <h3 class="backtest__title" id="backtest-title">
        回测对比
      </h3>
      <p class="backtest__intro">
        {windowSize === 'all'
          ? `全部历史（扩张窗口，预热 ${EXPANSION_WARMUP} 期）`
          : `窗口 ${windowSize} 期`}
        {" · "}每期 {ticketsPerPeriod} 注 · 纯随机基线始终参与，其余策略只与它比较。
      </p>
      <div class="backtest__actions">
        <button
          type="button"
          class="button"
          disabled={strategies.length === 0 || phase === 'busy'}
          onClick={() => {
            void run();
          }}
        >
          {phase === 'busy' ? '正在回测…' : report === null ? '跑回测' : '重新回测'}
        </button>
        {strategies.length === 0 ? (
          <span class="backtest__hint">先勾选至少一种策略（纯随机基线会自动加入）。</span>
        ) : null}
      </div>
      {failure ? (
        <p class="predict__error" role="alert">
          回测失败：{failure}
        </p>
      ) : null}
      {report ? renderReport(report) : null}
    </section>
  );
}
