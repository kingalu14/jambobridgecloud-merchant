import { Users } from 'lucide-react';
import { Card } from '../Card';
import { CustomerActivityBar } from '../charts';

export function CustomerActivityCard() {
  return (
    <Card
      title={
        <span className="flex items-center gap-2">
          <Users className="w-4 h-4 text-purple-500" /> Customer Activity
        </span>
      }
    >
      <CustomerActivityBar />
    </Card>
  );
}
