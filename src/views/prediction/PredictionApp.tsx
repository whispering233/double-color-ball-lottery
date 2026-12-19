/**
 * 预测入口视图：待机态 → 点击「开始预测」→ 加载/计算 5 注 → 展示结果与最新一期一行。
 * 预测口径见 docs/design/30-predictor.md；动画在后续任务接入。
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import { generatePredictions } from '../../lib/predictor';
import type { PredictionNote } from '../../lib/predictor';
import DrawBalls from '../result/DrawBalls';
import HexagramGlyph from './HexagramGlyph';
import { loadAllForPrediction } from './loadDraws';
import { predictionSummary } from './summary';
import './prediction.css';

export interface LatestDrawInfo {
  issue: string;
  date: string;
  red: number[];
  blue: number;
}

interface Props {
  latest: LatestDrawInfo | null;
  historyHref: string;
}

type Phase = 'idle' | 'loading' | 'done' | 'error';

export default function PredictionApp({ latest, historyHref }: Props) {
  const [phase, setPhase] = useState<Phase>('idle');
  const [notes, setNotes] = useState<PredictionNote[] | null>(null);
  const [error, setError] = useState('');
  const alive = useRef(true);
  const busy = useRef(false);

  useEffect(() => {
    alive.current = true;
    const timer = window.setTimeout(() => {
      void loadAllForPrediction().catch(() => undefined);
    }, 250);
    return () => {
      alive.current = false;
      window.clearTimeout(timer);
    };
  }, []);

  async function runPrediction(): Promise<void> {
    if (busy.current) return;
    busy.current = true;
    setPhase('loading');
    setError('');
    try {
      const draws = await loadAllForPrediction();
      const generated = generatePredictions(draws);
      if (!alive.current) return;
      setNotes(generated);
      setPhase('done');
    } catch (caught) {
      if (!alive.current) return;
      setError(caught instanceof Error ? caught.message : String(caught));
      setPhase('error');
    } finally {
      busy.current = false;
    }
  }

  const loading = phase === 'loading';
  let buttonLabel = '开始预测';
  if (notes !== null) buttonLabel = '重新摇卦';
  if (loading) buttonLabel = '正在载入…';

  return (
    <div class="prediction">
      <section class="prediction-stage card" aria-labelledby="prediction-stage-title">
        <p class="prediction-stage__kicker num">CYBER · SSQ</p>
        <h2 class="prediction-stage__title" id="prediction-stage-title">
          摇卦 · 摇奖
        </h2>
        <p class="prediction-stage__lead">
          生成 5 注号码：4 注时段频率 + 1 注周易卦数。每次点击重新随机生成，仅供娱乐。
        </p>
        <div class="prediction-controls">
          <button
            type="button"
            class="predict-button"
            disabled={loading}
            onClick={() => {
              void runPrediction();
            }}
          >
            {buttonLabel}
          </button>
        </div>
        {loading ? (
          <p class="prediction__status" role="status">
            正在载入历史数据…
          </p>
        ) : null}
        {phase === 'error' ? (
          <div class="prediction__error" role="alert">
            <p>预测失败：{error === '' ? '请稍后重试' : error}</p>
            <button
              type="button"
              class="predict-button predict-button--ghost"
              onClick={() => {
                void runPrediction();
              }}
            >
              重试
            </button>
          </div>
        ) : null}
        <p class="sr-only" role="status" aria-live="polite">
          {phase === 'done' && notes !== null ? predictionSummary(notes) : ''}
        </p>
      </section>

      <section class="prediction-results" aria-labelledby="prediction-results-title">
        <h2 id="prediction-results-title">预测结果</h2>
        {notes === null ? (
          <p class="prediction-empty card">等待摇卦：点击「开始预测」生成 5 注号码。</p>
        ) : (
          <ol class="prediction-notes">
            {notes.map((note, index) => (
              <li class="prediction-note card" key={`${note.kind}-${note.name}`}>
                <div class="prediction-note__head">
                  <span class="prediction-note__index num">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                  <span class="prediction-note__name">{note.name}</span>
                  {note.kind === 'zhouyi' ? (
                    <span class="prediction-note__gua">
                      第 {note.hexagram.number} 卦 · {note.hexagram.name}
                    </span>
                  ) : null}
                </div>
                {note.kind === 'zhouyi' ? <HexagramGlyph hexagram={note.hexagram} /> : null}
                <DrawBalls red={note.red} blue={note.blue} size="compact" />
              </li>
            ))}
          </ol>
        )}
      </section>

      {latest === null ? (
        <p class="latest-line latest-line--empty muted">暂无开奖数据</p>
      ) : (
        <a class="latest-line" href={historyHref}>
          <span class="latest-line__meta num">
            第 {latest.issue} 期 · {latest.date}
          </span>
          <DrawBalls red={latest.red} blue={latest.blue} size="compact" />
        </a>
      )}
    </div>
  );
}
