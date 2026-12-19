/**
 * 预测入口视图：待机摇奖机 → 点击街机按钮 → 加载/计算 5 注 → 预测动画 → 5×7 矩阵逐个填满。
 * 预测口径见 docs/design/30-predictor.md；分镜见 docs/ui/prototype/README.md。
 */

import { useEffect, useRef, useState } from 'preact/hooks';
import type { Hexagram } from '../../lib/hexagram';
import { generatePredictions } from '../../lib/predictor';
import type { PredictionNote } from '../../lib/predictor';
import DrawBalls from '../result/DrawBalls';
import { formatBall } from '../result/format';
import LotteryStage from './LotteryStage';
import { createMachineScene } from './machineScene';
import type { MachineScene } from './machineScene';
import { loadAllForPrediction } from './loadDraws';
import { predictionSummary } from './summary';
import {
  CELL_COUNT,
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

interface MatrixCell {
  value: number;
  tone: 'red' | 'blue';
}

const ROWS = 5;
const COLS = 7;
const MIXING_START = 400;
const MIXING_END = 2200;

function matrixRows(notes: PredictionNote[] | null): (MatrixCell | null)[][] {
  return Array.from({ length: ROWS }, (_, rowIndex) => {
    const note = notes?.[rowIndex];
    if (note === undefined) return Array.from({ length: COLS }, () => null);
    return [
      ...note.red.map((value) => ({ value, tone: 'red' as const })),
      { value: note.blue, tone: 'blue' as const },
    ];
  });
}

export default function PredictionApp({ latest, historyHref }: Props) {
  const [phase, setPhase] = useState<UiPhase>('idle');
  const [displayStage, setDisplayStage] = useState<UiStage>('idle');
  const [notes, setNotes] = useState<PredictionNote[] | null>(null);
  const [filled, setFilled] = useState(0);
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
  const runFilledRef = useRef(0);
  const finalizedRef = useRef(false);
  const ringRef = useRef<SVGGElement | null>(null);
  const baguaRef = useRef<SVGGElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sceneRef = useRef<MachineScene | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement | null>(null);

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
    runFilledRef.current = CELL_COUNT;
    setFilled(CELL_COUNT);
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
      if (state.filled !== runFilledRef.current) {
        runFilledRef.current = state.filled;
        setFilled(state.filled);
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
    runFilledRef.current = 0;
    elapsedRef.current = 0;
    lastTsRef.current = 0;
    setInstant(false);
    setError('');
    setAnnouncement('');
    setNotes(generated);
    setFilled(0);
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
    runFilledRef.current = CELL_COUNT;
    setFilled(CELL_COUNT);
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

  const loading = phase === 'loading';
  const running = phase === 'running';
  let actionLabel = '摇奖';
  if (notes !== null) actionLabel = '重新摇奖';
  if (loading) actionLabel = '正在载入…';
  if (running) actionLabel = '摇奖中…';
  const disabled = loading || running;

  const hexagramVisible =
    displayStage === 'hexagram' || displayStage === 'settling' || displayStage === 'done';
  let activeHexagram: Hexagram | null = null;
  if (notes !== null && hexagramVisible) {
    const fifth = notes[4];
    if (fifth !== undefined && fifth.kind === 'zhouyi') activeHexagram = fifth.hexagram;
  }

  const rows = matrixRows(notes);
  let srHexagram = '';
  if (notes !== null && filled >= CELL_COUNT) {
    const fifth = notes[4];
    if (fifth !== undefined && fifth.kind === 'zhouyi') {
      srHexagram = `第 ${fifth.hexagram.number} 卦 ${fifth.hexagram.name}`;
    }
  }

  return (
    <div
      class={instant ? 'prediction prediction--no-motion' : 'prediction'}
      ref={rootRef}
      data-phase={phase}
    >
      <section class="prediction-stage card" ref={stageRef}>
        <LotteryStage
          stage={displayStage}
          activeHexagram={activeHexagram}
          ringRef={ringRef}
          baguaRef={baguaRef}
          canvasRef={canvasRef}
        />

        <div class="prediction-controls">
          <button
            type="button"
            class="arcade-button"
            ref={buttonRef}
            disabled={disabled}
            aria-label={actionLabel}
            onClick={() => {
              void runPrediction();
            }}
          >
            <svg class="arcade-button__icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
              <rect class="arcade-button__base" x="20" y="50" width="24" height="5" />
              <rect class="arcade-button__plate" x="13" y="56" width="38" height="4" />
              <rect class="arcade-button__shaft" x="30" y="21" width="4" height="30" />
              <circle class="arcade-button__knob" cx="32" cy="15" r="9" />
              <circle class="arcade-button__shine" cx="29" cy="12" r="2.5" />
            </svg>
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
              class="retry-button"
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

      <section class="prediction-matrix card" aria-label="预测号码矩阵">
        <ol class="matrix-list">
          {rows.map((cells, rowIndex) => (
            <li class="matrix-row" key={rowIndex}>
              <span class="sr-only">第 {rowIndex + 1} 注 红球</span>
              {cells.map((cell, colIndex) => {
                const isFilled = rowIndex * COLS + colIndex < filled && cell !== null;
                const tone = cell?.tone ?? (colIndex === COLS - 1 ? 'blue' : 'red');
                const classes = ['matrix-cell', `matrix-cell--${tone}`];
                if (isFilled) classes.push('matrix-cell--filled');
                return (
                  <span class={classes.join(' ')} key={colIndex}>
                    {isFilled && cell !== null ? formatBall(cell.value) : ''}
                  </span>
                );
              })}
              <span class="sr-only">蓝球</span>
            </li>
          ))}
        </ol>
        <p class="sr-only">{srHexagram}</p>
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
