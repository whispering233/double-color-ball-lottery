import './PrizeTable.css';
import type { Draw } from '../../lib/draws/types';
import { MISSING_TEXT, prizeRows } from './format';

interface Props {
  draw: Pick<Draw, 'prizes' | 'sixthBonusExtra'>;
}

/** 奖级明细：一至六等奖的注数与单注金额；整组缺失时只显示「—」 */
export default function PrizeTable({ draw }: Props) {
  const rows = prizeRows(draw);

  if (rows === null) {
    return (
      <p class="prize-missing">
        该期未提供奖级明细 <span class="num">{MISSING_TEXT}</span>
      </p>
    );
  }

  return (
    <table class="prize-table">
      <thead>
        <tr>
          <th scope="col">奖级</th>
          <th scope="col">注数</th>
          <th scope="col">单注金额</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.level}>
            <th scope="row">{row.level}</th>
            <td class="num">{row.count}</td>
            <td class="num">{row.amount}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
