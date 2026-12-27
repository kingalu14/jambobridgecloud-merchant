export function Card({
  title,
  children,
}: {
  title: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className="bg-white rounded-lg border border-slate-200 shadow-sm p-6">
      <div className="font-semibold mb-2">{title}</div>
      <div className="text-sm text-slate-500">{children}</div>
    </div>
  );
}
