/**
 * 走势网格 island：表格主体由构建期算好的行渲染（SSR 首屏即有内容），
 * 客户端只负责按查询串 n 切换窗口（30/50/100），切换时用 history.replaceState 写回地址。
 */

import { useEffect, useState } from 'preact/hooks';
import {
  BLUE_COUNT,
  DEFAULT_GRID_WINDOW,
  GRID_WINDOWS,
  parseGridWindow,
  RED_COUNT,
  type GridRow,
  type GridWindow,
} from './model';
import './grid.css';

interface TrendGridProps {
  /** 构建期由全量历史折成的行，最新期在前；最多 GRID_ROW_LIMIT 行 */
  rows: GridRow[];
}

type BallTone = 'red' | 'blue';

interface CellSpec {
  /** 列号，即球号（红 01–33 / 蓝 01–16） */
  value: number;
  /** 截至该期的遗漏值；0 表示该期命中 */
  gap: number;
  tone: BallTone;
  consecutive: boolean;
  repeat: boolean;
}

const RED_VALUES = numbers(RED_COUNT);
const BLUE_VALUES = numbers(BLUE_COUNT);

function numbers(count: number): number[] {
  const result: number[] = [];
  for (let value = 1; value <= count; value += 1) result.push(value);
  return result;
}

function formatBall(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

function rowCells(row: GridRow, previous: GridRow | undefined): CellSpec[] {
  const redHits = row.redGaps.map((gap) => gap === 0);
  const cells: CellSpec[] = [];

  for (let value = 1; value <= RED_COUNT; value += 1) {
    const hit = redHits[value - 1] === true;
    cells.push({
      value,
      gap: row.redGaps[value - 1],
      tone: 'red',
      // 连号：同一期内相邻两号同时命中
      consecutive: hit && (redHits[value - 2] === true || redHits[value] === true),
      // 重号：与上期（数组中的下一行）同一号码重复
      repeat: hit && previous !== undefined && previous.redGaps[value - 1] === 0,
    });
  }

  for (let value = 1; value <= BLUE_COUNT; value += 1) {
    cells.push({
      value,
      gap: row.blueGaps[value - 1],
      tone: 'blue',
      consecutive: false,
      repeat: false,
    });
  }

  return cells;
}

function cellClass(cell: CellSpec): string {
  const classes = ['trend-cell', `trend-cell--${cell.tone}`];
  if (cell.gap === 0) classes.push('trend-cell--hit');
  if (cell.consecutive) classes.push('trend-cell--consecutive');
  if (cell.repeat) classes.push('trend-cell--repeat');
  if (cell.tone === 'blue' && cell.value === 1) classes.push('trend-blue-start');
  return classes.join(' ');
}

export default function TrendGrid({ rows }: TrendGridProps) {
  const [windowSize, setWindowSize] = useState<GridWindow>(DEFAULT_GRID_WINDOW);

  useEffect(() => {
    setWindowSize(parseGridWindow(new URLSearchParams(location.search).get('n')));
  }, []);

  const selectWindow = (next: GridWindow): void => {
    setWindowSize(next);
    const url = new URL(location.href);
    url.searchParams.set('n', String(next));
    history.replaceState(history.state, '', url);
  };

  const visible = rows.slice(0, windowSize);
  const newest = visible[0];
  const oldest = visible[visible.length - 1];
  const windowLabel = `最近 ${windowSize} 期`;
  const rangeLabel =
    newest === undefined || oldest === undefined
      ? '暂无期次'
      : `第 ${oldest.issue}–${newest.issue} 期`;
  const summary =
    `${windowLabel}（${rangeLabel}）：命中格显示号码，其余数字为该号码截至该期的遗漏值，` +
    '遗漏按全量历史计算。';
  const caption =
    `${windowLabel}号码走势网格（${rangeLabel}），共 ${RED_COUNT + BLUE_COUNT} 列：` +
    `红球 01–${formatBall(RED_COUNT)} 与蓝球 01–${formatBall(BLUE_COUNT)}。` +
    '单元格为号码或该号码截至该期的遗漏值。';

  return (
    <div class="trend-grid">
      <div class="trend-toolbar">
        <div class="trend-windows" role="group" aria-label="窗口期数">
          {GRID_WINDOWS.map((size) => (
            <button
              type="button"
              class={size === windowSize ? 'trend-window trend-window--active' : 'trend-window'}
              aria-pressed={size === windowSize}
              onClick={() => selectWindow(size)}
            >
              {size} 期
            </button>
          ))}
        </div>
        <p class="trend-summary">{summary}</p>
      </div>

      <div
        class="trend-scroll"
        role="region"
        aria-label={`走势网格，${windowLabel}（${rangeLabel}），可横向滚动`}
        tabIndex={0}
      >
        <table class="trend-table">
          <caption class="visually-hidden">{caption}</caption>
          <colgroup>
            <col class="trend-col-issue" />
            {RED_VALUES.map(() => (
              <col class="trend-col-ball" />
            ))}
            {BLUE_VALUES.map(() => (
              <col class="trend-col-ball" />
            ))}
          </colgroup>
          <thead>
            <tr>
              <th scope="col" class="trend-issue-head">
                期号
              </th>
              {RED_VALUES.map((value) => (
                <th scope="col" class="trend-head trend-head--red" aria-label={`红球 ${value}`}>
                  {formatBall(value)}
                </th>
              ))}
              {BLUE_VALUES.map((value) => (
                <th
                  scope="col"
                  class={
                    value === 1
                      ? 'trend-head trend-head--blue trend-blue-start'
                      : 'trend-head trend-head--blue'
                  }
                  aria-label={`蓝球 ${value}`}
                >
                  {formatBall(value)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {visible.map((row, index) => (
              <tr key={row.issue}>
                <th scope="row" class="trend-issue">
                  <span class="trend-issue-id">{row.issue}</span>
                  <span class="trend-issue-date">{row.date}</span>
                </th>
                {rowCells(row, rows[index + 1]).map((cell) => (
                  <td class={cellClass(cell)}>
                    {cell.gap === 0 ? formatBall(cell.value) : cell.gap}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
