// OrderRow.tsx
import { Eye } from 'lucide-react';

interface OrderRowProps {
  id: string;
  customer: string;
  status: 'Pending' | 'Approved' | 'Rejected' | string;
  total: string;
}

export function OrderRow({ id, customer, status, total }: OrderRowProps) {
  // Status badge colors
  const statusColors: Record<string, string> = {
    Pending: 'bg-[#fabb20] text-white',
    Approved: 'bg-[#31a69c] text-white',
    Rejected: 'bg-red-500 text-white',
  };

  return (
    <tr className="hover:bg-slate-50 transition">
      <td className="p-3 text-left font-medium">{id}</td>
      <td className="p-3 text-left">{customer}</td>
      <td className="p-3 text-center">
        <span
          className={`px-2 py-1 rounded-full text-xs font-semibold ${
            statusColors[status] || 'bg-slate-300 text-slate-700'
          }`}
        >
          {status}
        </span>
      </td>
      <td className="p-3 text-right font-medium">{total}</td>
      <td className="p-3 text-center">
        <button
          className="text-[#31a69c]  cursor-pointer hover:text-[#fabb20] transition"
          title="View Order"
        >
          <Eye className="w-5 h-5" />
        </button>
      </td>
    </tr>
  );
}
