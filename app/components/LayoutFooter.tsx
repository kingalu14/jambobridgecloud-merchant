"use client";
import { usePathname } from "next/navigation";
import { AppFooter } from "./AppFooter";

export function LayoutFooter() {
  const pathname = usePathname();
  // Hide footer for /auth/* routes
  if (
    pathname.startsWith("/signup") ||
    pathname.startsWith("/signin") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password") ||
    pathname === "/home"
  )
    return null;
  return <AppFooter />;
}
