export interface ChartTableProps {
  caption: string;
  head: string[];
  /** 第一列作为行首 `<th scope="row">`，其余为 `<td>` */
  rows: (string | number)[][];
}

/** 图表的等价数据表：与图形使用同一份窗口数据 */
export default function ChartTable({ caption, head, rows }: ChartTableProps) {
  return (
    <div class="table-scroll">
      <table class="stats-table">
        <caption class="table-caption">{caption}</caption>
        <thead>
          <tr>
            {head.map((label) => (
              <th scope="col">{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr>
              {row.map((cell, index) =>
                index === 0 ? <th scope="row">{cell}</th> : <td>{cell}</td>,
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
