"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "../api/client";
import { useLanguage } from "../i18n/LanguageProvider";

export function SignOutButton({
  className,
  collapsed = false,
}: {
  className: string;
  collapsed?: boolean;
}) {
  const { t } = useLanguage();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await apiFetch.post("/auth/logout");
    } catch (error) {
      console.error("Could not complete server-side logout:", error);
    } finally {
      router.replace("/signin");
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={signingOut}
      className={className}
      aria-label={collapsed ? t("signOut") : undefined}
      title={collapsed ? t("signOut") : undefined}
    >
      <LogOut className="h-5 w-5" />
      <span className={collapsed ? "sr-only" : ""}>
        {signingOut ? t("signingOut") : t("signOut")}
      </span>
    </button>
  );
}
