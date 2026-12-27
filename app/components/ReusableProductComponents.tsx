import React from "react";

export function Card({ children }: { children: React.ReactNode }) {
  return (
    <div className="bg-white border border-slate-200 shadow-md rounded-lg p-6">
      {children}
    </div>
  );
}

export function InfoRow({
  label,
  value,
}: {
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex justify-between">
      <span className="font-semibold text-slate-700">{label}:</span>
      <span className="text-slate-600">{value}</span>
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const styles =
    status === "DRAFT"
      ? "bg-yellow-100 text-yellow-700"
      : status === "PUBLISHED"
        ? "bg-green-100 text-green-700"
        : "bg-gray-100 text-gray-700";
  return (
    <span className={`px-2 py-1 rounded text-xs font-semibold ${styles}`}>
      {status}
    </span>
  );
}

export function Breadcrumbs({ children }: { children?: React.ReactNode }) {
  return (
    <nav className="text-sm mb-6" aria-label="Breadcrumb">
      <ol className="flex items-center space-x-2 text-slate-600">
        <li>
          <a href="/dashboard" className="hover:text-slate-800 font-medium">
            Dashboard
          </a>
        </li>
        <li className="text-slate-400">›</li>
        <li>
          <a href="/products" className="hover:text-slate-800 font-medium">
            Product List
          </a>
        </li>
        {children && <li className="text-slate-400">›</li>}
        {children && <li className="text-slate-400">{children}</li>}
      </ol>
    </nav>
  );
}

export function Muted({ children }: { children: React.ReactNode }) {
  return <span className="text-slate-400">{children}</span>;
}
