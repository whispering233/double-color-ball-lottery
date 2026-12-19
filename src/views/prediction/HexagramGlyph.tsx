import type { Hexagram } from '../../lib/hexagram';

interface Props {
  hexagram: Hexagram;
}

const LINE_HEIGHT = 8;
const LINE_GAP = 6;
const WIDTH = 120;
const HEIGHT = 6 * LINE_HEIGHT + 5 * LINE_GAP;
const YIN_SEGMENT = 51;

/** 六爻卦象：自下而上（初爻在底），阳爻整条、阴爻两段留缺口 */
export default function HexagramGlyph({ hexagram }: Props) {
  return (
    <svg
      class="hexagram"
      viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
      role="img"
      aria-label={`第 ${hexagram.number} 卦 ${hexagram.name} 卦象`}
    >
      {hexagram.lines.map((line, index) => {
        const y = (5 - index) * (LINE_HEIGHT + LINE_GAP);
        if (line === 1) {
          return (
            <rect
              key={index}
              class="hexagram__line"
              data-line={index}
              x="0"
              y={y}
              width={WIDTH}
              height={LINE_HEIGHT}
            />
          );
        }
        return (
          <g key={index} class="hexagram__line" data-line={index}>
            <rect x="0" y={y} width={YIN_SEGMENT} height={LINE_HEIGHT} />
            <rect x={WIDTH - YIN_SEGMENT} y={y} width={YIN_SEGMENT} height={LINE_HEIGHT} />
          </g>
        );
      })}
    </svg>
  );
}
