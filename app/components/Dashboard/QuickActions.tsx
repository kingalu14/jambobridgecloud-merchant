import { Plus } from 'lucide-react';

export function QuickActions() {
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
      {/* Add Product */}
      <button className="flex items-center gap-2 px-4 py-2 bg-[#31a69c] text-white rounded hover:bg-[#279086] transition w-full sm:w-auto cursor-pointer">
        <Plus className="w-4 h-4" /> Add Product
      </button>

      {/* New Order */}
      <button className="flex items-center gap-2 px-4 py-2 bg-[#325059] text-white rounded hover:bg-[#253a40] transition w-full sm:w-auto cursor-pointer">
        <Plus className="w-4 h-4" /> New Order
      </button>

      {/* Add Customer */}
      <button className="flex items-center gap-2 px-4 py-2 bg-[#fabb20] text-white rounded hover:bg-[#e0a91c] transition w-full sm:w-auto cursor-pointer">
        <Plus className="w-4 h-4" /> Add Customer
      </button>
    </div>
  );
}
