// "use client";
// import { useState } from "react";
// import {
//   Home,
//   Package,
//   ShoppingCart,
//   Users,
//   DollarSign,
//   BarChart,
//   ChevronDown,
//   FolderOpen,
// } from "lucide-react";

"use client";
import { useState } from "react";
import {
  Home,
  Package,
  ShoppingCart,
  Users,
  DollarSign,
  BarChart,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  CreditCard,
  Store,
  UserRound,
  Settings,
} from "lucide-react";
import { SignOutButton } from "../SignOutButton";
import BrandMark from "../BrandMark";
import { usePathname } from "next/navigation";
import { navigationMessageKey, useLanguage } from "../../i18n/LanguageProvider";

interface SectionProps {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  items: { label: string; href: string }[];
  open: boolean;
  onToggle: () => void;
  collapsed: boolean;
  onExpand: () => void;
  activePath: string;
}

function Section({
  label,
  icon: Icon,
  items,
  open,
  onToggle,
  collapsed,
  onExpand,
  activePath,
}: SectionProps) {
  const { t } = useLanguage();
  // Check if any submenu item is active
  const isParentActive = items.some((item) => activePath.startsWith(item.href));
  const handleToggle = () => {
    if (collapsed) {
      onExpand();
      if (!open) onToggle();
      return;
    }
    onToggle();
  };

  return (
    <div>
      <button
        onClick={handleToggle}
        aria-expanded={!collapsed && open}
        title={collapsed ? t(navigationMessageKey(label)) : undefined}
        className={`flex items-center gap-3 w-full px-3 py-2 rounded-md transition-colors
          ${
            isParentActive
              ? "bg-[#3aa498] text-white font-semibold border-l-4 border-[#f3c42e]"
              : "text-white hover:bg-[#3aa498]/20"
          }
          ${collapsed ? "justify-center !px-2" : ""}
        `}
      >
        <Icon className="w-5 h-5" />
        <span className={collapsed ? "sr-only" : ""}>
          {t(navigationMessageKey(label))}
        </span>
        <ChevronDown
          className={`ml-auto w-4 h-4 transition ${open ? "rotate-180" : ""} ${collapsed ? "hidden" : ""}`}
        />
      </button>

      {open && !collapsed && (
        <div className="ml-8 mt-2 space-y-2">
          {items.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className={`block px-2 py-1 rounded-md transition-colors ${
                activePath === item.href
                  ? "bg-[#3aa498] text-white font-semibold border-l-4 border-[#f3c42e]"
                  : "hover:bg-[#3aa498]/20 text-slate-100"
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

export function Sidebar({
  collapsed,
  onToggleCollapsed,
}: {
  collapsed: boolean;
  onToggleCollapsed: () => void;
}) {
  const { t } = useLanguage();
  const pathname = usePathname();
  const [openKey, setOpenKey] = useState<string | null>(null);
  const toggle = (key: string) =>
    setOpenKey((prev) => (prev === key ? null : key));

  return (
    <aside
      className={`hidden md:flex flex-col ${
        collapsed ? "w-20 merchant-sidebar-collapsed" : "w-64"
      } bg-[#174254] h-screen fixed left-0 top-0 shadow-lg transition-[width] duration-200`}
    >
      {/* Logo area with white background for contrast */}
      <div
        className={`bg-white shadow-md flex items-center ${
          collapsed
            ? "flex-col gap-3 px-2 py-4"
            : "justify-between p-6"
        }`}
      >
        <BrandMark compact />
        <button
          type="button"
          aria-label={t(collapsed ? "expandSidebar" : "collapseSidebar")}
          title={t(collapsed ? "expandSidebar" : "collapseSidebar")}
          onClick={onToggleCollapsed}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-md text-slate-700 transition-colors hover:bg-slate-100"
        >
          {collapsed ? (
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          ) : (
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>
      {/* Accent strip under logo */}
      <div className="h-1 bg-[#f3c42e]" />

      <nav
        className={`flex-1 space-y-4 text-sm font-medium ${
          collapsed ? "p-2" : "p-4"
        }`}
      >
        <a
          title={collapsed ? t("overview") : undefined}
          href="/dashboard"
          className={`flex items-center gap-3 rounded-md py-2 ${
            collapsed ? "justify-center px-2" : "px-3"
          } ${
            pathname === "/dashboard"
              ? "bg-[#3aa498] text-white font-semibold border-l-4 border-[#f3c42e]"
              : "text-white hover:bg-[#3aa498]/20"
          }`}
        >
          <Home className="w-5 h-5" />
          <span className={collapsed ? "sr-only" : ""}>{t("overview")}</span>
        </a>

        <Section
          label="Products"
          icon={Package}
          open={openKey === "products"}
          onToggle={() => toggle("products")}
          collapsed={collapsed}
          onExpand={onToggleCollapsed}
          activePath={pathname}
          items={[
            { label: "Products", href: "/products" },
            { label: "Categories", href: "/categories" },
            { label: "Brands", href: "/brands" },
            { label: "Kits", href: "/products/kits" },
            { label: "Inventory", href: "/products/inventory" },
          ]}
        />

        <Section
          label="Catalogs"
          icon={FolderOpen}
          open={openKey === "catalogs"}
          onToggle={() => toggle("catalogs")}
          collapsed={collapsed}
          onExpand={onToggleCollapsed}
          activePath={pathname}
          items={[
            { label: "Catalog List", href: "/catalogs" },
            { label: "Catalog Analytics", href: "/catalogs/analytics" },
          ]}
        />

        <Section
          label="Orders"
          icon={ShoppingCart}
          open={openKey === "orders"}
          onToggle={() => toggle("orders")}
          collapsed={collapsed}
          onExpand={onToggleCollapsed}
          activePath={pathname}
          items={[
            { label: "Orders", href: "/orders" },
            { label: "Quotes", href: "/orders/quotes" },
            { label: "Approvals", href: "/orders/approvals" },
          ]}
        />

        <a
          title={collapsed ? t("payments") : undefined}
          href="/payments"
          className={`flex items-center gap-3 rounded-md py-2 ${
            collapsed ? "justify-center px-2" : "px-3"
          } ${
            pathname === "/payments"
              ? "bg-[#3aa498] text-white font-semibold border-l-4 border-[#f3c42e]"
              : "text-white hover:bg-[#3aa498]/20"
          }`}
        >
          <CreditCard className="w-5 h-5" />
          <span className={collapsed ? "sr-only" : ""}>{t("payments")}</span>
        </a>

        <a
          title={collapsed ? t("salesChannels") : undefined}
          href="/stores"
          className={`flex items-center gap-3 rounded-md py-2 ${
            collapsed ? "justify-center px-2" : "px-3"
          } ${
            pathname === "/stores"
              ? "bg-[#3aa498] text-white font-semibold border-l-4 border-[#f3c42e]"
              : "text-white hover:bg-[#3aa498]/20"
          }`}
        >
          <Store className="w-5 h-5" />
          <span className={collapsed ? "sr-only" : ""}>
            {t("salesChannels")}
          </span>
        </a>

        <Section
          label="Customers"
          icon={Users}
          open={openKey === "customers"}
          onToggle={() => toggle("customers")}
          collapsed={collapsed}
          onExpand={onToggleCollapsed}
          activePath={pathname}
          items={[
            { label: "Customers", href: "/customers" },
            { label: "Groups", href: "/customers/groups" },
            { label: "Addresses", href: "/customers/addresses" },
          ]}
        />

        <Section
          label="Pricing"
          icon={DollarSign}
          open={openKey === "pricing"}
          onToggle={() => toggle("pricing")}
          collapsed={collapsed}
          onExpand={onToggleCollapsed}
          activePath={pathname}
          items={[
            { label: "Price Lists", href: "/pricing/lists" },
            { label: "Payment Terms", href: "/pricing/terms" },
            { label: "Discounts", href: "/pricing/discounts" },
            { label: "Taxes", href: "/pricing/taxes" },
          ]}
        />

        <Section
          label="Reports"
          icon={BarChart}
          open={openKey === "reports"}
          onToggle={() => toggle("reports")}
          collapsed={collapsed}
          onExpand={onToggleCollapsed}
          activePath={pathname}
          items={[
            { label: "Reports", href: "/reports" },
            { label: "Activities", href: "/reports/activities" },
            { label: "Logs", href: "/reports/logs" },
          ]}
        />
        <Section
          label="Setup"
          icon={Settings}
          open={openKey === "setup"}
          onToggle={() => toggle("setup")}
          collapsed={collapsed}
          onExpand={onToggleCollapsed}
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
        <a
          title={collapsed ? t("profile") : undefined}
          href="/profile"
          className={`flex items-center gap-3 rounded-md py-2 ${
            collapsed ? "justify-center px-2" : "px-3"
          } ${
            pathname === "/profile"
              ? "bg-[#3aa498] text-white font-semibold border-l-4 border-[#f3c42e]"
              : "text-white hover:bg-[#3aa498]/20"
          }`}
        >
          <UserRound className="w-5 h-5" />
          <span className={collapsed ? "sr-only" : ""}>{t("profile")}</span>
        </a>
        <SignOutButton
          collapsed={collapsed}
          className={`flex w-full items-center gap-3 rounded-md py-2 text-white transition-colors hover:bg-red-500/20 disabled:opacity-60 ${
            collapsed ? "justify-center px-2" : "px-3"
          }`}
        />
      </nav>

      {/* Optional accent strip at bottom for balance */}
      <div className="h-1 bg-[#3aa498]" />
    </aside>
  );
}

// import { usePathname } from "next/navigation";

// interface SectionProps {
//   label: string;
//   icon: React.ComponentType<{ className?: string }>;
//   items: { label: string; href: string }[];
//   open: boolean;
//   onToggle: () => void;
//   activePath: string;
// }

// function Section({
//   label,
//   icon: Icon,
//   items,
//   open,
//   onToggle,
//   activePath,
// }: SectionProps) {
//   return (
//     <div>
//       <button
//         onClick={onToggle}
//         className="flex items-center gap-3 w-full px-3 py-2 rounded-md hover:bg-slate-100 text-slate-700"
//       >
//         <Icon className="w-5 h-5" />
//         {label}
//         <ChevronDown
//           className={`ml-auto w-4 h-4 transition ${open ? "rotate-180" : ""}`}
//         />
//       </button>
//       {open && (
//         <div className="ml-8 mt-2 space-y-2">
//           {items.map((item) => (
//             <a
//               key={item.href}
//               href={item.href}
//               className={`block px-2 py-1 rounded-md transition-colors ${
//                 activePath === item.href
//                   ? "bg-[#31a69c] text-white font-semibold"
//                   : "hover:bg-slate-50"
//               }`}
//             >
//               {item.label}
//             </a>
//           ))}
//         </div>
//       )}
//     </div>
//   );
// }

// export function Sidebar() {
//   const pathname = usePathname();
//   const [openKey, setOpenKey] = useState<string | null>(null);

//   const toggle = (key: string) =>
//     setOpenKey((prev) => (prev === key ? null : key));

//   return (
//     <aside className="hidden md:flex flex-col w-64 bg-white border-r h-screen fixed left-0 top-0">
//       <div className="p-4 border-b">
//         <img src="/logo.png" alt="Logo" width={140} />
//       </div>
//       <nav className="flex-1 p-4 space-y-4 text-sm font-medium">
//         <a
//           href="/dashboard"
//           className={`flex items-center gap-3 px-3 py-2 rounded-md ${
//             pathname === "/dashboard"
//               ? "bg-[#31a69c] text-white font-semibold"
//               : "hover:bg-slate-100 text-slate-700"
//           }`}
//         >
//           <Home className="w-5 h-5" /> Overview
//         </a>

//         <Section
//           label="Products"
//           icon={Package}
//           open={openKey === "products"}
//           onToggle={() => toggle("products")}
//           activePath={pathname}
//           items={[
//             { label: "Products", href: "/products" },
//             { label: "Kits", href: "/products/kits" },
//             { label: "Inventory", href: "/products/inventory" },
//           ]}
//         />

//         <Section
//           label="Catalogs"
//           icon={FolderOpen}
//           open={openKey === "catalogs"}
//           onToggle={() => toggle("catalogs")}
//           activePath={pathname}
//           items={[
//             { label: "Catalog List", href: "/catalogs" },
//             { label: "Create Catalog", href: "/catalogs/create" },
//             { label: "Catalog Analytics", href: "/catalogs/analytics" },
//           ]}
//         />

//         <Section
//           label="Orders"
//           icon={ShoppingCart}
//           open={openKey === "orders"}
//           onToggle={() => toggle("orders")}
//           activePath={pathname}
//           items={[
//             { label: "Orders", href: "/orders" },
//             { label: "Quotes", href: "/orders/quotes" },
//             { label: "Approvals", href: "/orders/approvals" },
//             { label: "Payments", href: "/orders/payments" },
//           ]}
//         />

//         <Section
//           label="Customers"
//           icon={Users}
//           open={openKey === "customers"}
//           onToggle={() => toggle("customers")}
//           activePath={pathname}
//           items={[
//             { label: "Customers", href: "/customers" },
//             { label: "Groups", href: "/customers/groups" },
//             { label: "Addresses", href: "/customers/addresses" },
//           ]}
//         />

//         <Section
//           label="Pricing"
//           icon={DollarSign}
//           open={openKey === "pricing"}
//           onToggle={() => toggle("pricing")}
//           activePath={pathname}
//           items={[
//             { label: "Price Lists", href: "/pricing/lists" },
//             { label: "Payment Terms", href: "/pricing/terms" },
//             { label: "Discounts", href: "/pricing/discounts" },
//             { label: "Taxes", href: "/pricing/taxes" },
//           ]}
//         />

//         <Section
//           label="Reports"
//           icon={BarChart}
//           open={openKey === "reports"}
//           onToggle={() => toggle("reports")}
//           activePath={pathname}
//           items={[
//             { label: "Reports", href: "/reports" },
//             { label: "Activities", href: "/reports/activities" },
//             { label: "Logs", href: "/reports/logs" },
//           ]}
//         />
//       </nav>
//     </aside>
//   );
// }
