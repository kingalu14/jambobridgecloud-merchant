import React from "react";

export interface TableColumn {
  key: string;
  header: React.ReactNode;
  render?: (row: any) => React.ReactNode;
  className?: string;
}

export interface TableProps {
  columns: TableColumn[];
  data: any[];
  theadClassName?: string;
  tbodyClassName?: string;
  tableClassName?: string;
}

export function Table({
  columns,
  data,
  theadClassName = "bg-slate-50",
  tbodyClassName = "",
  tableClassName = "min-w-full text-sm",
}: TableProps) {
  return (
    <table className={tableClassName}>
      <thead className={theadClassName}>
        <tr>
          {columns.map((col) => (
            <th
              key={col.key}
              className={
                col.className ||
                "px-4 py-2 text-left font-semibold text-slate-700"
              }
            >
              {col.header}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className={tbodyClassName}>
        {data.length > 0 ? (
          data.map((row, i) => (
            <tr
              key={row.id || i}
              className="hover:bg-slate-50 transition-colors"
            >
              {columns.map((col) => (
                <td key={col.key} className={col.className || "px-4 py-2"}>
                  {col.render ? col.render(row) : row[col.key]}
                </td>
              ))}
            </tr>
          ))
        ) : (
          <tr>
            <td
              colSpan={columns.length}
              className="px-4 py-2 text-center text-slate-400"
            >
              No data available
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
