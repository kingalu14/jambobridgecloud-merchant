"use client";
import { usePathname } from "next/navigation";
import { Sidebar } from "./Menu/Sidebar";

export function LayoutSideMenu({
  collapsed,
  onToggleCollapsed,
}: {
  collapsed: boolean;
  onToggleCollapsed: () => void;
}) {
  const pathname = usePathname();
  // Hide menu for /auth/* routes
  if (
    pathname.startsWith("/signup") ||
    pathname.startsWith("/signin") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password") ||
    pathname === "/home" ||
    pathname === "/about" ||
    pathname === "/contact"
  )
    return null;
  return (
    <Sidebar
      collapsed={collapsed}
      onToggleCollapsed={onToggleCollapsed}
    />
  );
}
