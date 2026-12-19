/**
 * 预测入口视图：待机态 → 点击「开始预测」→ 加载/计算 5 注 → 预测动画 → 终态结果与最新一期一行。
 * 预测口径见 docs/design/30-predictor.md；分镜见 docs/ui/prototype/README.md。
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { Hexagram } from '../../lib/hexagram';
import { generatePredictions } from '../../lib/predictor';
import type { PredictionNote } from '../../lib/predictor';
import DrawBalls from '../result/DrawBalls';
import HexagramGlyph from './HexagramGlyph';
import LotteryStage from './LotteryStage';
import { createMachineScene } from './machineScene';
import type { MachineScene } from './machineScene';
import { loadAllForPrediction } from './loadDraws';
import { predictionSummary } from './summary';
import {
  TIMELINE_TOTAL,
  baguaAngleAt,
  canTrigger,
  hexagramAngleAt,
  stateAt,
} from './timeline';
import type { Stage, UiPhase, UiStage } from './timeline';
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

const MIXING_START = 400;
const MIXING_END = 2200;

export default function PredictionApp({ latest, historyHref }: Props) {
  const [phase, setPhase] = useState<UiPhase>('idle');
  const [displayStage, setDisplayStage] = useState<UiStage>('idle');
  const [notes, setNotes] = useState<PredictionNote[] | null>(null);
  const [revealed, setRevealed] = useState(0);
  const [error, setError] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [instant, setInstant] = useState(false);

  const alive = useRef(true);
  const phaseRef = useRef<UiPhase>('idle');
  const busy = useRef(false);
  const elapsedRef = useRef(0);
  const lastTsRef = useRef(0);
  const frameIdRef = useRef<number | null>(null);
  const pausedRef = useRef(false);
  const inViewRef = useRef(true);
  const runNotesRef = useRef<PredictionNote[] | null>(null);
  const runStageRef = useRef<Stage>('press');
  const runRevealedRef = useRef(0);
  const finalizedRef = useRef(false);
  const ringRef = useRef<SVGGElement | null>(null);
  const baguaRef = useRef<SVGGElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<MachineScene | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const focusAfterSettleRef = useRef(false);

  function changePhase(next: UiPhase): void {
    phaseRef.current = next;
    setPhase(next);
  }

  function applyRotors(elapsed: number, currentNotes: PredictionNote[] | null): void {
    if (baguaRef.current !== null) {
      baguaRef.current.setAttribute('transform', `rotate(${baguaAngleAt(elapsed)} 200 200)`);
    }
    const fifth = currentNotes?.[4];
    if (fifth !== undefined && fifth.kind === 'zhouyi' && ringRef.current !== null) {
      ringRef.current.setAttribute(
        'transform',
        `rotate(${hexagramAngleAt(elapsed, fifth.hexagram.number)} 200 200)`,
      );
    }
  }

  function finishRun(): void {
    if (finalizedRef.current) return;
    finalizedRef.current = true;
    if (frameIdRef.current !== null) {
      cancelAnimationFrame(frameIdRef.current);
      frameIdRef.current = null;
    }
    const current = runNotesRef.current;
    elapsedRef.current = TIMELINE_TOTAL;
    applyRotors(TIMELINE_TOTAL, current);
    if (sceneRef.current !== null) {
      sceneRef.current.frame(0, false);
      sceneRef.current.draw();
    }
    runStageRef.current = 'done';
    setDisplayStage('done');
    runRevealedRef.current = 5;
    setRevealed(5);
    if (current !== null) {
      setNotes(current);
      setAnnouncement(predictionSummary(current));
    }
    runNotesRef.current = null;
    changePhase('settled');
    busy.current = false;
  }

  function tick(ts: number): void {
    frameIdRef.current = null;
    if (!alive.current) return;
    const previous = lastTsRef.current;
    lastTsRef.current = ts;
    const dt = previous === 0 ? 0 : Math.min(ts - previous, 64);

    if (!pausedRef.current) {
      elapsedRef.current = Math.min(elapsedRef.current + dt, TIMELINE_TOTAL);
      const mixing = elapsedRef.current >= MIXING_START && elapsedRef.current < MIXING_END;
      if (sceneRef.current !== null) {
        sceneRef.current.frame(dt, mixing);
        sceneRef.current.draw();
      }
      applyRotors(elapsedRef.current, runNotesRef.current);

      const state = stateAt(elapsedRef.current);
      if (state.stage !== runStageRef.current) {
        runStageRef.current = state.stage;
        setDisplayStage(state.stage);
      }
      if (state.revealed !== runRevealedRef.current) {
        runRevealedRef.current = state.revealed;
        setRevealed(state.revealed);
      }
      if (elapsedRef.current >= TIMELINE_TOTAL) {
        finishRun();
        return;
      }
    }

    frameIdRef.current = requestAnimationFrame(tick);
  }

  function startLoop(): void {
    if (frameIdRef.current !== null) cancelAnimationFrame(frameIdRef.current);
    lastTsRef.current = 0;
    frameIdRef.current = requestAnimationFrame(tick);
  }

  function startAnimation(generated: PredictionNote[]): void {
    finalizedRef.current = false;
    runNotesRef.current = generated;
    runStageRef.current = 'press';
    runRevealedRef.current = 0;
    elapsedRef.current = 0;
    lastTsRef.current = 0;
    setInstant(false);
    setError('');
    setAnnouncement('');
    setNotes(generated);
    setRevealed(0);
    setDisplayStage('press');
    changePhase('running');
    busy.current = true;
    applyRotors(0, generated);
    startLoop();
  }

  function settleImmediately(generated: PredictionNote[]): void {
    finalizedRef.current = true;
    runNotesRef.current = null;
    elapsedRef.current = TIMELINE_TOTAL;
    setInstant(true);
    setNotes(generated);
    runRevealedRef.current = 5;
    setRevealed(5);
    runStageRef.current = 'done';
    setDisplayStage('done');
    applyRotors(TIMELINE_TOTAL, generated);
    if (sceneRef.current !== null) {
      sceneRef.current.frame(0, false);
      sceneRef.current.draw();
    }
    setAnnouncement(predictionSummary(generated));
    busy.current = false;
    changePhase('settled');
  }

  function skipAnimation(): void {
    if (phaseRef.current !== 'running') return;
    setInstant(true);
    finishRun();
    focusAfterSettleRef.current = true;
  }

  async function runPrediction(): Promise<void> {
    if (busy.current || !canTrigger(phaseRef.current)) return;
    busy.current = true;
    changePhase('loading');
    setError('');
    try {
      const draws = await loadAllForPrediction();
      const generated = generatePredictions(draws);
      if (!alive.current) return;
      const reduced =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduced) {
        settleImmediately(generated);
        return;
      }
      startAnimation(generated);
    } catch (caught) {
      if (!alive.current) return;
      busy.current = false;
      setError(caught instanceof Error ? caught.message : String(caught));
      changePhase('error');
    }
  }

  useEffect(() => {
    if (phase === 'settled' && focusAfterSettleRef.current) {
      focusAfterSettleRef.current = false;
      buttonRef.current?.focus();
    }
  }, [phase]);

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

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas === null) return;
    const scene = createMachineScene(canvas);
    sceneRef.current = scene;
    scene.resize();
    scene.draw();
    const observer = new ResizeObserver(() => {
      scene.resize();
      scene.draw();
    });
    const host = canvas.parentElement;
    if (host !== null) observer.observe(host);
    return () => {
      observer.disconnect();
      scene.dispose();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    const target = stageRef.current ?? rootRef.current;
    const updatePaused = (): void => {
      pausedRef.current = document.hidden || !inViewRef.current;
    };
    const onVisibility = (): void => {
      updatePaused();
    };
    document.addEventListener('visibilitychange', onVisibility);
    let observer: IntersectionObserver | null = null;
    if (target !== null && typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[entries.length - 1];
          inViewRef.current = entry === undefined ? true : entry.isIntersecting;
          updatePaused();
        },
        { threshold: 0.05 },
      );
      observer.observe(target);
    }
    updatePaused();
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      observer?.disconnect();
    };
  }, []);

  useEffect(
    () => () => {
      if (frameIdRef.current !== null) cancelAnimationFrame(frameIdRef.current);
    },
    [],
  );

  const running = phase === 'running';
  const loading = phase === 'loading';
  let buttonLabel = '开始预测';
  if (notes !== null) buttonLabel = '重新摇卦';
  if (loading) buttonLabel = '正在载入…';
  if (running) buttonLabel = '摇卦中…';
  const disabled = loading || running;

  let activeHexagram: Hexagram | null = null;
  if (notes !== null && revealed >= 5) {
    const fifth = notes[4];
    if (fifth !== undefined && fifth.kind === 'zhouyi') activeHexagram = fifth.hexagram;
  }
  const slotNote = notes !== null && revealed >= 5 ? (notes[4] ?? null) : null;
  const visibleNotes = notes === null ? [] : notes.slice(0, revealed);

  let resultsEmpty = '等待摇卦：点击「开始预测」生成 5 注号码。';
  if (notes !== null && revealed === 0) resultsEmpty = '摇奖机运转中…';

  return (
    <div
      class={instant ? 'prediction prediction--no-motion' : 'prediction'}
      ref={rootRef}
      data-phase={phase}
    >
      <section class="prediction-stage card" ref={stageRef} aria-labelledby="prediction-stage-title">
        <p class="prediction-stage__kicker num">CYBER · SSQ</p>
        <h2 class="prediction-stage__title" id="prediction-stage-title">
          摇卦 · 摇奖
        </h2>
        <p class="prediction-stage__lead">
          生成 5 注号码：4 注时段频率 + 1 注周易卦数。每次点击重新随机生成，仅供娱乐。
        </p>

        <LotteryStage
          stage={displayStage}
          activeHexagram={activeHexagram}
          slotNote={slotNote}
          ringRef={ringRef}
          baguaRef={baguaRef}
          canvasRef={canvasRef}
        />

        <div class="prediction-controls">
          <button
            type="button"
            class="predict-button"
            ref={buttonRef}
            disabled={disabled}
            onClick={() => {
              void runPrediction();
            }}
          >
            {buttonLabel}
          </button>
          {running ? (
            <button
              type="button"
              class="predict-button predict-button--ghost"
              onClick={skipAnimation}
            >
              跳过动画
            </button>
          ) : null}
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
          {announcement}
        </p>
      </section>

      <section class="prediction-results" aria-labelledby="prediction-results-title">
        <h2 id="prediction-results-title">预测结果</h2>
        {visibleNotes.length === 0 ? (
          <p class="prediction-empty card">{resultsEmpty}</p>
        ) : (
          <ol class="prediction-notes">
            {visibleNotes.map((note, index) => (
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
