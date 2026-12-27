export function SalesTrendsGraph() {
  // Area graph placeholder
  return (
    <svg viewBox="0 0 120 60" className="w-full h-28">
      <defs>
        <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.4" />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity="0.05" />
        </linearGradient>
      </defs>
      <polyline
        fill="url(#areaGradient)"
        stroke="#3b82f6"
        strokeWidth="2"
        points="0,35 10,30 20,25 30,28 40,18 50,20 60,10 70,15 80,12 90,18 100,10 110,12 120,8 120,40 0,40"
      />
    </svg>
  );
}

export function TopProductsGraph() {
  // Bar chart placeholder
  return (
    <div className="flex items-end h-28 gap-3 w-full">
      <div className="bg-green-400 w-8 h-20 rounded" />
      <div className="bg-green-300 w-8 h-12 rounded" />
      <div className="bg-green-500 w-8 h-24 rounded" />
      <div className="bg-green-200 w-8 h-16 rounded" />
      <div className="bg-green-600 w-8 h-20 rounded" />
    </div>
  );
}

export function CustomerActivityBar() {
  // Horizontal progress bars for customer activities
  const activities = [
    { label: 'Signups', value: 80, color: 'bg-blue-400' },
    { label: 'Purchases', value: 60, color: 'bg-green-400' },
    { label: 'Support', value: 30, color: 'bg-yellow-400' },
    { label: 'Churn', value: 10, color: 'bg-red-400' },
  ];
  return (
    <div className="space-y-4 w-full">
      {activities.map((a) => (
        <div key={a.label} className="flex items-center gap-3">
          <span className="w-24 text-sm text-slate-500">{a.label}</span>
          <div className="flex-1 bg-slate-100 rounded h-5 overflow-hidden">
            <div className={`${a.color} h-5 rounded`} style={{ width: `${a.value}%` }} />
          </div>
          <span className="w-10 text-sm text-slate-500 text-right">{a.value}%</span>
        </div>
      ))}
    </div>
  );
}
