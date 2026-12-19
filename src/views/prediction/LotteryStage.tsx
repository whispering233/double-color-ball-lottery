import type { RefObject } from 'preact';
import type { Hexagram } from '../../lib/hexagram';
import { LATER_HEAVEN_RING } from '../../lib/hexagram';
import type { PredictionNote } from '../../lib/predictor';
import { formatBall } from '../result/format';
import { HEXAGRAM_COUNT } from './timeline';
import type { UiStage } from './timeline';

interface Props {
  stage: UiStage;
  activeHexagram: Hexagram | null;
  slotNote: PredictionNote | null;
  ringRef: RefObject<SVGGElement | null>;
  baguaRef: RefObject<SVGGElement | null>;
  canvasRef: RefObject<HTMLCanvasElement | null>;
}

const CENTER = 200;
const DIRECTION_RADIUS = 190;

function polar(angleDeg: number, radius: number): { x: number; y: number } {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return { x: CENTER + Math.cos(rad) * radius, y: CENTER + Math.sin(rad) * radius };
}

function TrigramGlyph({ lines }: { lines: readonly number[] }) {
  return (
    <>
      {lines.map((line, lineIndex) => {
        const y = (2 - lineIndex) * 5 - 6;
        if (line === 1) {
          return <rect key={lineIndex} x="-11" y={y} width="22" height="3" />;
        }
        return (
          <g key={lineIndex}>
            <rect x="-11" y={y} width="9" height="3" />
            <rect x="2" y={y} width="9" height="3" />
          </g>
        );
      })}
    </>
  );
}

/** 舞台：后天八卦盘 + 文王卦序 64 卦环 + 摇奖机穹顶（Canvas）与出球槽。纯装饰，aria-hidden */
export default function LotteryStage({
  stage,
  activeHexagram,
  slotNote,
  ringRef,
  baguaRef,
  canvasRef,
}: Props) {
  const activeNumber = activeHexagram?.number ?? null;

  return (
    <div class="machine-stage" data-stage={stage} aria-hidden="true">
      <svg class="machine-stage__dial" viewBox="0 0 400 400" focusable="false">
        <circle class="dial__ring" cx={CENTER} cy={CENTER} r="196" />
        <g class="dial__directions">
          {LATER_HEAVEN_RING.map((trigram, index) => {
            const point = polar(index * 45, DIRECTION_RADIUS);
            return (
              <text
                key={trigram.name}
                class="dial__direction"
                x={point.x}
                y={point.y}
                text-anchor="middle"
                dominant-baseline="central"
              >
                {trigram.direction}·{trigram.name}
              </text>
            );
          })}
        </g>
        <g ref={baguaRef} class="dial__bagua">
          {LATER_HEAVEN_RING.map((trigram, index) => (
            <g key={trigram.name} transform={`rotate(${index * 45} ${CENTER} ${CENTER})`}>
              <g transform={`translate(${CENTER} 27)`}>
                <TrigramGlyph lines={trigram.lines} />
              </g>
            </g>
          ))}
        </g>
        <g ref={ringRef} class="dial__hexagrams">
          {Array.from({ length: HEXAGRAM_COUNT }, (_, index) => {
            const number = index + 1;
            const angle = (index * 360) / HEXAGRAM_COUNT;
            const major = index % 8 === 0;
            const active = activeNumber === number;
            const className = active
              ? 'dial__tick dial__tick--active'
              : major
                ? 'dial__tick dial__tick--major'
                : 'dial__tick';
            return (
              <g key={number} transform={`rotate(${angle} ${CENTER} ${CENTER})`}>
                <line
                  class={className}
                  x1={CENTER}
                  y1={major ? 62 : 64}
                  x2={CENTER}
                  y2={major ? 74 : 72}
                />
                {active ? <circle class="dial__hex-marker" cx={CENTER} cy="68" r="3.5" /> : null}
              </g>
            );
          })}
        </g>
        <circle class="dial__hub" cx={CENTER} cy={CENTER} r="120" />
      </svg>

      <div class="machine">
        <div class="machine__dome">
          <canvas ref={canvasRef} class="machine__canvas" />
          {activeHexagram === null ? null : (
            <p class="machine__hex num">
              第 {activeHexagram.number} 卦 · {activeHexagram.name}
            </p>
          )}
        </div>
        <div class="machine__base">
          <div class="machine__slots">
            {slotNote === null
              ? Array.from({ length: 7 }, (_, index) => (
                  <span class="slot-ball slot-ball--empty" key={index} />
                ))
              : (
                  <>
                    {slotNote.red.map((value) => (
                      <span class="slot-ball slot-ball--red" key={`red-${value}`}>
                        {formatBall(value)}
                      </span>
                    ))}
                    <span class="slot-ball slot-ball--blue">{formatBall(slotNote.blue)}</span>
                  </>
                )}
          </div>
        </div>
      </div>

    </div>
  );
}
