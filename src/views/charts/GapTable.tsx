import { pad2 } from './model';
import type { GapRow } from './model';

export interface GapTableProps {
  rows: GapRow[];
  /** 当前窗口文案，写入 caption */
  scopeLabel: string;
}

/** 遗漏排行：33 红 + 16 蓝，按欲出机率降序 */
export default function GapTable({ rows, scopeLabel }: GapTableProps) {
  return (
    <div class="table-scroll">
      <table class="stats-table stats-table--gaps">
        <caption class="table-caption">
          遗漏排行（{scopeLabel}），共 {rows.length} 个号码，按欲出机率降序。
        </caption>
        <thead>
          <tr>
            <th scope="col">号码</th>
            <th scope="col">当前遗漏</th>
            <th scope="col">平均遗漏</th>
            <th scope="col">最大遗漏</th>
            <th scope="col">欲出机率</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr>
              <th scope="row">
                <span class={`ball-tag ball-tag--${row.tone}`}>
                  {row.tone === 'red' ? '红' : '蓝'} {pad2(row.number)}
                </span>
              </th>
              <td>{row.current}</td>
              <td>{row.average.toFixed(2)}</td>
              <td>{row.max}</td>
              <td>{row.expectation.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
