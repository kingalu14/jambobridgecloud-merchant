import { ShoppingCart, DollarSign, AlertTriangle } from 'lucide-react';
import { Kpi } from './Kpi';

export function KpiRow() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      <Kpi
        title="Orders Today"
        value="12"
        icon={
          <span className="flex items-center justify-center w-10 h-10 rounded-full bg-blue-100">
            <ShoppingCart className="w-5 h-5 text-blue-600" />
          </span>
        }
      />
      <Kpi
        title="Revenue"
        value="$4,500"
        icon={
          <span className="flex items-center justify-center w-10 h-10 rounded-full bg-green-100">
            <DollarSign className="w-5 h-5 text-green-600" />
          </span>
        }
      />
      <Kpi
        title="Inventory Alerts"
        value="Expiring Soon"
        icon={
          <span className="flex items-center justify-center w-10 h-10 rounded-full bg-yellow-100">
            <AlertTriangle className="w-5 h-5 text-yellow-600" />
          </span>
        }
      />
      <Kpi
        title="Inventory Alerts"
        value="2 Issues"
        icon={
          <span className="flex items-center justify-center w-10 h-10 rounded-full bg-red-100">
            <AlertTriangle className="w-5 h-5 text-red-600" />
          </span>
        }
      />
    </div>
  );
}
