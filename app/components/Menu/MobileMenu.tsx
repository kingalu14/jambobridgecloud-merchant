"use client";
import {
  BarChart,
  CreditCard,
  DollarSign,
  Home,
  Package,
  ShoppingCart,
  Users,
  Store,
  X,
  ChevronDown,
  UserRound,
  Settings,
} from "lucide-react";
import { SignOutButton } from "../SignOutButton";
import BrandMark from "../BrandMark";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { navigationMessageKey, useLanguage } from "../../i18n/LanguageProvider";

type Key =
  | "products"
  | "orders"
  | "customers"
  | "pricing"
  | "reports"
  | "setup"
  | null;

interface MobileSectionProps {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  items: { label: string; href: string }[];
  open: boolean;
  onToggle: () => void;
  activePath: string;
}

function MobileSection({
  label,
  icon: Icon,
  items,
  open,
  onToggle,
  activePath,
}: MobileSectionProps) {
  const { t } = useLanguage();
  const isParentActive = items.some((item) => activePath.startsWith(item.href));

  return (
    <div>
      <button
        onClick={onToggle}
        className={`flex items-center gap-3 w-full text-left px-3 py-2 rounded-md transition-colors
          ${
            isParentActive
              ? "bg-[#3aa498] text-white font-semibold border-l-4 border-[#f3c42e]"
              : "text-slate-800 hover:bg-[#3aa498]/10 hover:text-[#3aa498]"
          }
        `}
      >
        <Icon className="w-5 h-5" /> {t(navigationMessageKey(label))}
        <ChevronDown
          className={`ml-auto w-4 h-4 transition ${open ? "rotate-180" : ""}`}
        />
      </button>

      {(open || isParentActive) && (
        <div className="ml-8 mt-2 space-y-2">
          {items.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`block px-2 py-1 rounded-md transition-colors ${
                activePath === item.href
                  ? "bg-[#3aa498] text-white font-semibold border-l-4 border-[#f3c42e]"
                  : "hover:bg-[#3aa498]/10 text-slate-700"
              }`}
            >
              {t(navigationMessageKey(item.label))}
            </a>
          ))}
        </div>
      )}
    </div>
  );
}

export function MobileMenu({ onClose }: { onClose: () => void }) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const [openKey, setOpenKey] = useState<Key>(null);

  const toggle = (key: Key) =>
    setOpenKey((prev) => (prev === key ? null : key));

  return (
    <div className="fixed inset-0 z-50 bg-black bg-opacity-40 md:hidden">
      <div className="fixed top-0 left-0 h-full w-72 bg-white shadow-xl flex flex-col transform transition-transform duration-300 ease-in-out">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-white shadow-md">
          <BrandMark />
          <button
            onClick={onClose}
            title={t("closeMenu")}
            aria-label={t("closeMenu")}
            className="p-2 rounded-md hover:bg-slate-100"
          >
            <X className="w-6 h-6 text-[#174254]" />
          </button>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-4 text-sm font-medium">
          <a
            href="/dashboard"
            className={`flex items-center gap-3 px-3 py-2 rounded-md ${
              pathname === "/dashboard"
                ? "bg-[#3aa498] text-white font-semibold border-l-4 border-[#f3c42e]"
                : "text-slate-800 hover:bg-[#3aa498]/10 hover:text-[#3aa498]"
            }`}
          >
            <Home className="w-5 h-5" /> {t("overview")}
          </a>
          <a
            href="/profile"
            onClick={onClose}
            className={`flex items-center gap-3 px-3 py-2 rounded-md ${
              pathname === "/profile"
                ? "bg-[#3aa498] text-white font-semibold border-l-4 border-[#f3c42e]"
                : "text-slate-800 hover:bg-[#3aa498]/10 hover:text-[#3aa498]"
            }`}
          >
            <UserRound className="w-5 h-5" /> {t("profile")}
          </a>

          <MobileSection
            label="Products"
            icon={Package}
            open={openKey === "products"}
            onToggle={() => toggle("products")}
            activePath={pathname}
            items={[
              { label: "Catalogs", href: "/catalogs" },
              { label: "Products", href: "/products" },
              { label: "Categories", href: "/categories" },
              { label: "Brands", href: "/brands" },
              { label: "Kits", href: "/products/kits" },
              { label: "Inventory", href: "/products/inventory" },
            ]}
          />

          <MobileSection
            label="Orders"
            icon={ShoppingCart}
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
            onClick={onClose}
            className={`flex items-center gap-3 rounded-md px-3 py-2 ${
              pathname === "/payments"
                ? "bg-[#3aa498] text-white font-semibold border-l-4 border-[#f3c42e]"
                : "text-slate-800 hover:bg-[#3aa498]/10 hover:text-[#3aa498]"
            }`}
          >
            <CreditCard className="h-5 w-5" /> {t("payments")}
          </a>

          <a
            href="/stores"
            onClick={onClose}
            className={`flex items-center gap-3 rounded-md px-3 py-2 ${
              pathname === "/stores"
                ? "bg-[#3aa498] text-white font-semibold border-l-4 border-[#f3c42e]"
                : "text-slate-800 hover:bg-[#3aa498]/10 hover:text-[#3aa498]"
            }`}
          >
            <Store className="h-5 w-5" /> {t("salesChannels")}
          </a>

          <MobileSection
            label="Customers"
            icon={Users}
            open={openKey === "customers"}
            onToggle={() => toggle("customers")}
            activePath={pathname}
            items={[
              { label: "Customers", href: "/customers" },
              { label: "Groups", href: "/customers/groups" },
              { label: "Addresses", href: "/customers/addresses" },
            ]}
          />

          <MobileSection
            label="Pricing"
            icon={DollarSign}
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

          <MobileSection
            label="Reports"
            icon={BarChart}
            open={openKey === "reports"}
            onToggle={() => toggle("reports")}
            activePath={pathname}
            items={[
              { label: "Reports", href: "/reports" },
              { label: "Activities", href: "/reports/activities" },
              { label: "Logs", href: "/reports/logs" },
            ]}
          />
          <MobileSection
            label="Setup"
            icon={Settings}
            open={openKey === "setup"}
            onToggle={() => toggle("setup")}
            activePath={pathname}
            items={[
              { label: "Company profile", href: "/company-profile" },
              { label: "General Settings", href: "/settings" },
              { label: "Team & permissions", href: "/team" },
              { label: "Stores", href: "/stores" },
              { label: "Taxes", href: "/pricing/taxes" },
              { label: "Payment Terms", href: "/pricing/terms" },
              { label: "Price Lists", href: "/pricing/lists" },
            ]}
          />
        </nav>

        {/* Footer */}
        <div className="space-y-3 bg-[#174254] px-6 py-4 text-sm text-white">
          <SignOutButton className="flex w-full items-center gap-3 rounded-md px-3 py-2 text-left text-white transition-colors hover:bg-red-500/20 disabled:opacity-60" />
          <div className="text-center">© 2026 JamboBridge</div>
        </div>
        {/* Gradient accent strip at bottom */}
        <div className="h-1 bg-gradient-to-r from-[#3aa498] via-[#f3c42e] to-[#174254]" />
      </div>
    </div>
  );
}
