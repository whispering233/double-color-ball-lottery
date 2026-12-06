import './LatestDrawCard.css';
import type { Draw } from '../../lib/draws/types';
import DrawBalls from './DrawBalls';
import PrizeTable from './PrizeTable';
import { formatWeekday, moneyFields } from './format';

interface Props {
  draw: Draw;
}

/** 最新一期完整信息：期号、日期、星期、号码、资金与奖级明细 */
export default function LatestDrawCard({ draw }: Props) {
  return (
    <section class="card latest">
      <header class="latest__head">
        <h2>最新一期</h2>
        <p class="latest__issue num">{draw.issue}</p>
      </header>
      <p class="latest__date">
        <span class="num">{draw.date}</span>
        <span>{formatWeekday(draw.date)}</span>
      </p>
      <DrawBalls red={draw.red} blue={draw.blue} size="large" />
      <dl class="latest__money">
        {moneyFields(draw).map((field) => (
          <div key={field.label}>
            <dt>{field.label}</dt>
            <dd class="num">{field.value}</dd>
          </div>
        ))}
      </dl>
      <h3 class="latest__prize-title">奖级明细</h3>
      <PrizeTable draw={draw} />
    </section>
  );
}
