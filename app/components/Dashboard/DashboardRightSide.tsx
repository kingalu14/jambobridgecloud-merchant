import { CustomerActivityCard } from './CustomerActivityCard';
import { ReportsCard } from './ReportsCard';
import { TopProductsCard } from './TopProductsCard';

export function DashboardRightSide() {
  return (
    <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-3 gap-4 w-full">
      <ReportsCard />
      <TopProductsCard />
      <CustomerActivityCard />
    </div>
  );
}
