export function Kpi({
  title,
  value,
  icon,
}: {
  title: string;
  value: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-xl p-4 shadow-sm flex items-center gap-3">
      {icon}
      <div>
        <div className="text-sm text-slate-500">{title}</div>
        <div className="text-xl font-semibold mt-1">{value}</div>
      </div>
    </div>
  );
}
