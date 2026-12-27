// Table.tsx
interface Column {
  key: string;
  label: string;
  align?: 'left' | 'right' | 'center';
}

interface TableProps<T> {
  title: string;
  columns: Column[];
  rows: T[];
  renderRow: (row: T) => React.ReactNode;
  footer?: React.ReactNode;
}

export function Table<T>({ title, columns, rows, renderRow, footer }: TableProps<T>) {
  return (
    <div className="bg-white rounded-xl shadow-md overflow-x-auto">
      {/* Title */}
      <div className="p-4 text-lg font-semibold text-[#325059] border-b">{title}</div>

      {/* Table */}
      <table className="w-full min-w-[600px] text-sm">
        <thead className="bg-[#31a69c] text-white uppercase text-xs tracking-wide">
          <tr>
            {columns.map((col) => (
              <th key={col.key} className={`p-3 text-${col.align ?? 'left'}`}>
                {col.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-200 text-[#325059]">
          {rows.map((row, i) => renderRow(row))}
        </tbody>
      </table>

      {/* Footer */}
      {footer && <div className="p-4 border-t text-sm text-[#31a69c]">{footer}</div>}
    </div>
  );
}
