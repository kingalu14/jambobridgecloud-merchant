"use client";
import { usePathname } from "next/navigation";
import Header from "@/app/components/Header";

export function LayoutMenu() {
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
  return <Header />;
}
