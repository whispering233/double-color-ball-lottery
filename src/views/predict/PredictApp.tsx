/**
 * 预测视图 island：参数区 + 结果区。
 * 参数写入地址栏（history.replaceState），同种子同参数逐球可复现。
 */

import { useEffect, useMemo, useState } from 'preact/hooks';
import { loadAllDraws } from '../../lib/draws';
import { oddEvenRatio, sliceWindow, spanOf, sumOf, zoneRatio } from '../../lib/indicators';
import { SEED_MAX, SEED_MIN, freshSeed, normalizeSeed } from '../../lib/predict/rng';
import { STRATEGIES, STRATEGY_CODES, generateTickets, seriesOf } from '../../lib/predict/strategies';
import type { RedBlueDraw, StrategyCode, Ticket } from '../../lib/predict/strategies/types';
import { DEFAULT_WINDOW, WINDOW_SIZES, parseParams, serializeParams, windowLabel } from './params';
import type { PredictParams, WindowSize } from './params';
import BacktestPanel from './BacktestPanel';
import './predict.css';

interface Props {
  /** 构建期内联的最近 100 期（升序） */
  draws: RedBlueDraw[];
  /** 缺省种子：由页面在构建期生成，挂载后写入地址栏 */
  seed: number;
}

const DEFAULT_COUNT = 5;
const COUNT_OPTIONS = Array.from({ length: 10 }, (_, index) => index + 1);

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function windowFromValue(value: string): WindowSize {
  return WINDOW_SIZES.find((size) => String(size) === value) ?? DEFAULT_WINDOW;
}

function ticketText(ticket: Ticket): string {
  return `${ticket.red.map(pad).join(' ')} + ${pad(ticket.blue)}`;
}

function profileText(ticket: Ticket): string {
  const { odd, even } = oddEvenRatio(ticket.red);
  return [
    `和值 ${sumOf(ticket.red)}`,
    `跨度 ${spanOf(ticket.red)}`,
    `奇偶 ${odd}:${even}`,
    `三区 ${zoneRatio(ticket.red).join(':')}`,
  ].join(' · ');
}

export default function PredictApp({ draws, seed }: Props) {
  const [params, setParams] = useState<PredictParams>({
    window: DEFAULT_WINDOW,
    strategies: [...STRATEGY_CODES],
    seed: normalizeSeed(seed),
  });
  const [count, setCount] = useState(DEFAULT_COUNT);
  const [seedDraft, setSeedDraft] = useState(String(normalizeSeed(seed)));
  const [allDraws, setAllDraws] = useState<RedBlueDraw[] | null>(null);
  const [allDrawsFailed, setAllDrawsFailed] = useState(false);
  const [copyHint, setCopyHint] = useState('');
  // SSR 阶段无法读查询串，先渲染占位，避免闪现与地址栏不一致的默认号码
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // 服务端渲染时没有 location，挂载后再按查询串覆盖
  useEffect(() => {
    setParams(parseParams(window.location.search, seed));
  }, [seed]);

  // 参数一律 replaceState，不新增历史记录
  useEffect(() => {
    const path = window.location.pathname;
    window.history.replaceState(null, '', `${path}?${serializeParams(params)}`);
  }, [params]);

  // 种子输入框跟随参数区（含「换种子」按钮的回写）
  useEffect(() => {
    setSeedDraft(String(params.seed));
  }, [params.seed]);

  // 窗口取「全部」时按需加载全量数据；失败回退内联切片并提示
  useEffect(() => {
    if (params.window !== 'all' || allDraws !== null) return;
    let cancelled = false;
    loadAllDraws()
      .then((loaded) => {
        if (!cancelled) setAllDraws(loaded);
      })
      .catch(() => {
        if (cancelled) return;
        setAllDrawsFailed(true);
        setAllDraws(draws);
      });
    return () => {
      cancelled = true;
    };
  }, [params.window, allDraws, draws]);

  const series = useMemo(() => {
    const source =
      params.window === 'all' ? (allDraws ?? draws) : sliceWindow(draws, params.window);
    return seriesOf(source);
  }, [params.window, allDraws, draws]);

  const outcome = useMemo(() => {
    if (params.strategies.length === 0) return { tickets: [] as Ticket[], failure: '' };
    try {
      const tickets = params.strategies.flatMap((strategy) =>
        generateTickets({ strategy, series, count, seed: params.seed }),
      );
      return { tickets, failure: '' };
    } catch (error) {
      return {
        tickets: [] as Ticket[],
        failure: error instanceof Error ? error.message : String(error),
      };
    }
  }, [params.strategies, params.seed, count, series]);

  function update(patch: Partial<PredictParams>) {
    setParams((current) => ({ ...current, ...patch }));
  }

  function toggleStrategy(code: StrategyCode) {
    setParams((current) => {
      const strategies = current.strategies.includes(code)
        ? current.strategies.filter((item) => item !== code)
        : STRATEGY_CODES.filter((item) => item === code || current.strategies.includes(item));
      return { ...current, strategies };
    });
  }

  function applySeedDraft(raw: string) {
    setSeedDraft(raw);
    const value = Number(raw);
    if (/^\d{1,10}$/.test(raw) && value >= SEED_MIN && value <= SEED_MAX) {
      update({ seed: value });
    }
  }

  async function copyTicket(ticket: Ticket) {
    const text = ticketText(ticket);
    try {
      if (!navigator.clipboard) throw new Error('当前环境不支持剪贴板');
      await navigator.clipboard.writeText(text);
      setCopyHint(`已复制 ${text}`);
    } catch {
      setCopyHint(`复制失败，请手动记录 ${text}`);
    }
  }

  function renderTickets() {
    return (
      <>
        <p class="predict__summary">
          窗口 {windowLabel(params.window)}（实际 {series.red.length} 期）· 共{' '}
          {outcome.tickets.length} 注 · 种子 {params.seed}
        </p>
        <ul class="tickets">
          {outcome.tickets.map((ticket, index) => (
            <li class="ticket" key={`${ticket.strategy}-${index}`}>
              <span class="ticket__strategy">{STRATEGIES[ticket.strategy].name}</span>
              <ul class="ticket__balls">
                {ticket.red.map((number) => (
                  <li class="ball ball--red" key={number}>
                    <span class="sr-only">红球</span>
                    {pad(number)}
                  </li>
                ))}
                <li class="ball ball--blue">
                  <span class="sr-only">蓝球</span>
                  {pad(ticket.blue)}
                </li>
              </ul>
              <p class="ticket__profile">{profileText(ticket)}</p>
              <button
                type="button"
                class="button button--ghost ticket__copy"
                onClick={() => {
                  void copyTicket(ticket);
                }}
              >
                复制
              </button>
            </li>
          ))}
        </ul>
      </>
    );
  }

  function renderResult() {
    if (params.strategies.length === 0) {
      return <p class="predict__notice">还没有选择策略，至少勾选一种策略后才会生成号码。</p>;
    }
    if (outcome.failure) {
      return (
        <p class="predict__error" role="alert">
          生成失败：{outcome.failure}
        </p>
      );
    }
    return renderTickets();
  }

  if (!mounted) {
    return (
      <div class="predict">
        <p class="predict__notice">正在按地址栏参数准备号码…</p>
      </div>
    );
  }

  return (
    <div class="predict">
      <div class="predict__params">
        <fieldset class="param">
          <legend class="param__legend">策略</legend>
          <div class="param__options">
            {STRATEGY_CODES.map((code) => {
              const selected = params.strategies.includes(code);
              return (
                <label class={selected ? 'option option--on' : 'option'} key={code}>
                  <input
                    type="checkbox"
                    checked={selected}
                    onChange={() => toggleStrategy(code)}
                  />
                  <span>{STRATEGIES[code].name}</span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div class="param__row">
          <label class="field">
            <span class="field__label">窗口</span>
            <select
              value={String(params.window)}
              onChange={(event) => update({ window: windowFromValue(event.currentTarget.value) })}
            >
              {WINDOW_SIZES.map((size) => (
                <option key={String(size)} value={String(size)}>
                  {windowLabel(size)}
                </option>
              ))}
            </select>
          </label>

          <label class="field">
            <span class="field__label">注数</span>
            <select
              value={String(count)}
              onChange={(event) => setCount(Number(event.currentTarget.value))}
            >
              {COUNT_OPTIONS.map((value) => (
                <option key={value} value={String(value)}>
                  {value}
                </option>
              ))}
            </select>
          </label>

          <label class="field">
            <span class="field__label">种子</span>
            <input
              type="number"
              inputMode="numeric"
              min={SEED_MIN}
              max={SEED_MAX}
              step={1}
              value={seedDraft}
              onInput={(event) => applySeedDraft(event.currentTarget.value)}
              onBlur={() => setSeedDraft(String(params.seed))}
            />
          </label>

          <button type="button" class="button" onClick={() => update({ seed: freshSeed() })}>
            换种子
          </button>
        </div>
      </div>

      <div class="predict__result">
        {params.window === 'all' && allDraws === null ? (
          <p class="predict__notice">正在加载全部历史数据…</p>
        ) : null}
        {allDrawsFailed ? (
          <p class="predict__notice">全量数据加载失败，已回退最近 100 期。</p>
        ) : null}

        {renderResult()}

        <p class="predict__copy" role="status" aria-live="polite">
          {copyHint}
        </p>
        <p class="predict__notice">
          号码由确定性随机源按所选策略生成，仅作策略对照实验，不构成投注建议。
        </p>
      </div>

      <BacktestPanel
        seed={params.seed}
        window={params.window}
        strategies={params.strategies}
        ticketsPerPeriod={count}
        inlineDraws={draws}
      />
    </div>
  );
}
