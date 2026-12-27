"use client";
import { useState, useEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";
import { usePathname } from "next/navigation";

type Key = "products" | "orders" | "customers" | "pricing" | "reports" | null;

function useOutsideClose(
  ref: React.RefObject<HTMLDivElement | null>,
  onClose: () => void,
) {
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [ref, onClose]);
}

interface DropdownProps {
  label: string;
  open: boolean;
  onToggle: () => void;
  items: { label: string; href: string }[];
  activePath: string;
}

function Dropdown({ label, open, onToggle, items, activePath }: DropdownProps) {
  const ref = useRef<HTMLDivElement>(null);
  useOutsideClose(ref, () => open && onToggle());

  return (
    <div ref={ref} className="relative">
      <button
        onClick={onToggle}
        className="flex items-center gap-1 hover:text-[#31a69c] transition-colors cursor-pointer"
      >
        {label}
        <ChevronDown
          className={`w-4 h-4 transition ${open ? "rotate-180" : ""}`}
        />
      </button>
      {open && (
        <div className="absolute mt-2 bg-white shadow-lg rounded-md py-2 w-48 border border-slate-200 z-50">
          {items.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`block px-4 py-2 transition-colors ${
                activePath === item.href
                  ? "bg-[#31a69c] text-white font-medium"
                  : "hover:bg-slate-50"
              }`}
            >
              {item.label}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export function DesktopMenu() {
  const [openKey, setOpenKey] = useState<Key>(null);
  const pathname = usePathname();

  const toggle = (key: Key) =>
    setOpenKey((prev) => (prev === key ? null : key));

  return (
    <nav className="hidden md:flex gap-6 text-sm text-[#325059] font-medium">
      <a
        href="/dashboard"
        className={`cursor-pointer transition-colors ${
          pathname === "/dashboard"
            ? "text-[#31a69c] font-semibold"
            : "hover:text-[#31a69c]"
        }`}
      >
        Overview
      </a>

      <Dropdown
        label="Products"
        open={openKey === "products"}
        onToggle={() => toggle("products")}
        activePath={pathname}
        items={[
          { label: "Catalogs", href: "/catalogs" },
          { label: "Products", href: "/products" },
          { label: "Kits", href: "/products/kits" },
          { label: "Inventory", href: "/products/inventory" },
        ]}
      />

      <Dropdown
        label="Orders"
        open={openKey === "orders"}
        onToggle={() => toggle("orders")}
        activePath={pathname}
        items={[
          { label: "Orders", href: "/orders" },
          { label: "Quotes", href: "/orders/quotes" },
          { label: "Approvals", href: "/orders/approvals" },
        ]}
      />

      <a
        href="/payments"
        className={`transition-colors ${
          pathname === "/payments"
            ? "text-[#31a69c] font-semibold"
            : "hover:text-[#31a69c]"
        }`}
      >
        Payments
      </a>

      <a
        href="/stores"
        className={`transition-colors ${
          pathname === "/stores"
            ? "text-[#31a69c] font-semibold"
            : "hover:text-[#31a69c]"
        }`}
      >
        Sales Channels
      </a>

      <Dropdown
        label="Customers"
        open={openKey === "customers"}
        onToggle={() => toggle("customers")}
        activePath={pathname}
        items={[
          { label: "Customers", href: "/customers" },
          { label: "Groups", href: "/customers/groups" },
          { label: "Addresses", href: "/customers/addresses" },
        ]}
      />

      <Dropdown
        label="Pricing"
        open={openKey === "pricing"}
        onToggle={() => toggle("pricing")}
        activePath={pathname}
        items={[
          { label: "Price Lists", href: "/pricing/lists" },
          { label: "Payment Terms", href: "/pricing/terms" },
          { label: "Discounts", href: "/pricing/discounts" },
          { label: "Taxes", href: "/pricing/taxes" },
        ]}
      />

      <Dropdown
        label="Reports"
        open={openKey === "reports"}
        onToggle={() => toggle("reports")}
        activePath={pathname}
        items={[
          { label: "Reports", href: "/reports" },
          { label: "Activities", href: "/reports/activities" },
          { label: "Logs", href: "/reports/logs" },
        ]}
      />
    </nav>
  );
}
