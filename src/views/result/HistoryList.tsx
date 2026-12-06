import './HistoryList.css';
import { useState } from 'preact/hooks';
import { loadAllDraws } from '../../lib/draws';
import type { Draw } from '../../lib/draws/types';
import DrawBalls from './DrawBalls';
import PrizeTable from './PrizeTable';
import { MISSING_TEXT, formatMoney } from './format';
import { PAGE_SIZE, latestFirst } from './history';

interface Props {
  rows: Draw[];
  total: number;
}

/** 单期行：行摘要常显，奖级明细用原生 details 展开，展开状态不需要额外的 JS 状态 */
function HistoryRow({ draw }: { draw: Draw }) {
  return (
    <li class="history__item">
      <details class="history__row">
        <summary class="history__summary">
          <span class="history__head">
            <span class="history__issue num">{draw.issue}</span>
            <span class="history__date num">{draw.date}</span>
          </span>
          <DrawBalls red={draw.red} blue={draw.blue} size="compact" />
          <span class="history__sales">
            销售额 <span class="num">{formatMoney(draw.sales)}</span>
          </span>
        </summary>
        <div class="history__detail">
          <PrizeTable draw={draw} />
          <p class="history__meta">
            <span class="history__meta-item">
              奖池滚存 <span class="num">{formatMoney(draw.pool)}</span>
            </span>
            <span class="history__meta-item">
              兑奖截止 <span class="num">{draw.awardEnd ?? MISSING_TEXT}</span>
            </span>
          </p>
        </div>
      </details>
    </li>
  );
}

/** 最近 30 期（最新在前）列表；「加载更多」按需拉取全量文件 */
export default function HistoryList({ rows: initialRows, total }: Props) {
  const [rows, setRows] = useState(initialRows);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const exhausted = rows.length >= total;

  async function handleMore() {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const all = await loadAllDraws();
      setRows(latestFirst(all, rows.length + PAGE_SIZE));
    } catch {
      setError('全量数据加载失败，请稍后重试。');
    } finally {
      setLoading(false);
    }
  }

  return (
    <section class="history">
      <h2>最近开奖</h2>
      <ol class="history__list">
        {rows.map((draw) => (
          <HistoryRow draw={draw} key={draw.issue} />
        ))}
      </ol>
      <div class="history__actions">
        {error !== null && (
          <p class="history__error" role="alert">
            {error}
          </p>
        )}
        {exhausted ? (
          <p class="history__exhausted">已显示全部 {total} 期。</p>
        ) : (
          <button
            class="history__more"
            type="button"
            onClick={handleMore}
            disabled={loading}
          >
            {loading ? '加载中…' : `加载更多（已显示 ${rows.length} / ${total} 期）`}
          </button>
        )}
      </div>
    </section>
  );
}
