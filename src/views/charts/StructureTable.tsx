import type { StructureGroup } from './model';

export interface StructureTableProps {
  groups: StructureGroup[];
  /** 当前窗口文案，写入 caption */
  scopeLabel: string;
}

/** 结构分布：奇偶比 / 大小比 / 三区比 / 012 路的出现次数与百分比 */
export default function StructureTable({ groups, scopeLabel }: StructureTableProps) {
  const total = groups.reduce((sum, group) => sum + group.rows.reduce((n, row) => n + row.count, 0), 0);
  if (total === 0) {
    return <p class="stats-note">当前窗口暂无结构数据。</p>;
  }

  return (
    <div class="table-scroll">
      <table class="stats-table stats-table--structure">
        <caption class="table-caption">结构分布（{scopeLabel}），按出现次数降序。</caption>
        <thead>
          <tr>
            <th scope="col">结构</th>
            <th scope="col">取值</th>
            <th scope="col">出现次数</th>
            <th scope="col">占比</th>
          </tr>
        </thead>
        <tbody>
          {groups.flatMap((group) =>
            group.rows.map((row, index) => (
              <tr>
                {index === 0 ? (
                  <th scope="rowgroup" rowSpan={group.rows.length}>
                    {group.title}
                  </th>
                ) : null}
                <th scope="row">{row.label}</th>
                <td>{row.count}</td>
                <td>{row.percent.toFixed(1)}%</td>
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  );
}
