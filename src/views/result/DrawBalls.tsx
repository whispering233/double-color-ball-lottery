import './DrawBalls.css';
import { formatBall } from './format';

interface Props {
  red: number[];
  blue: number;
  size: 'large' | 'compact';
}

const SIZE_CLASS = {
  large: 'balls balls--large',
  compact: 'balls balls--compact',
} as const;

/** 6 红 1 蓝；红/蓝用文字标签标注，不单靠颜色区分 */
export default function DrawBalls({ red, blue, size }: Props) {
  return (
    <span class={SIZE_CLASS[size]}>
      <span class="balls__group">
        <span class="balls__label">红球</span>
        {red.map((value) => (
          <span class="ball ball--red" key={value}>
            {formatBall(value)}
          </span>
        ))}
      </span>
      <span class="balls__group">
        <span class="balls__label">蓝球</span>
        <span class="ball ball--blue">{formatBall(blue)}</span>
      </span>
    </span>
  );
}
