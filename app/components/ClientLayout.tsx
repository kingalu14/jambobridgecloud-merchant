"use client";

import { LayoutFooter } from "@/app/components/LayoutFooter";
import { LayoutSideMenu } from "@/app/components/LayoutSideMenu";
import { LayoutHeader } from "./LayoutHeader";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { LanguageProvider } from "../i18n/LanguageProvider";
import type { Language } from "../i18n/config";

const SIDEBAR_COLLAPSED_KEY = "jambobridge-merchant-sidebar-collapsed";

export default function ClientLayout({
  children,
  initialLanguage,
}: {
  children: React.ReactNode;
  initialLanguage: Language;
}) {
  const pathname = usePathname();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  useEffect(() => {
    const savedPreference = window.localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    if (savedPreference === null) return;
    const preferenceTimeout = window.setTimeout(
      () => setSidebarCollapsed(savedPreference === "true"),
      0,
    );
    return () => window.clearTimeout(preferenceTimeout);
  }, []);

  function toggleSidebarCollapsed() {
    setSidebarCollapsed((current) => {
      const next = !current;
      window.localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(next));
      return next;
    });
  }

  const isAuthPage =
    pathname.startsWith("/signup") ||
    pathname.startsWith("/signin") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password") ||
    pathname === "/home" ||
    pathname === "/about" ||
    pathname === "/contact";

  if (isAuthPage) {
    return (
      <LanguageProvider initialLanguage={initialLanguage}>
        <div className="flex flex-col min-h-screen m-0-auto w-full ">
          {pathname === "/home" ? (
            children
          ) : (
            <main className="flex-1">{children}</main>
          )}
          <LayoutFooter />
        </div>
      </LanguageProvider>
    );
  }

  return (
    <LanguageProvider initialLanguage={initialLanguage}>
      <>
        <LayoutSideMenu
          collapsed={sidebarCollapsed}
          onToggleCollapsed={toggleSidebarCollapsed}
        />
        <div
          className={`flex min-w-0 flex-1 flex-col transition-[margin] duration-200 ${
            sidebarCollapsed ? "md:ml-20" : "md:ml-64"
          }`}
        >
          <LayoutHeader />
          <main className="min-w-0 flex-1 p-3 sm:p-4 md:p-6">
            <div className="min-w-0 rounded-lg border border-slate-200 bg-white p-3 shadow-sm sm:p-4 md:p-6">
              {children}
            </div>
          </main>
          <LayoutFooter />
        </div>
      </>
    </LanguageProvider>
  );
}
