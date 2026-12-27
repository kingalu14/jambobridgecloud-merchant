"use client";

import axios from "axios";
import { ReactNode, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { apiFetch } from "../api/client";
import { useLanguage } from "../i18n/LanguageProvider";

type SessionCheck = {
  pathname: string;
  error?: string;
};

export default function AuthSessionRedirect({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useLanguage();
  const [sessionCheck, setSessionCheck] = useState<SessionCheck | null>(null);
  const shouldCheckSession = pathname === "/signin" || pathname === "/signup";

  useEffect(() => {
    if (!shouldCheckSession) return;

    let active = true;
    void apiFetch
      .get<{ id: string }>("/users/me/profile", { withCredentials: true })
      .then((response) => {
        if (!active) return;
        if (!response.data?.id) {
          throw new Error("Could not verify the active session");
        }
        router.replace("/dashboard");
        router.refresh();
      })
      .catch((error: unknown) => {
        if (!active) return;
        if (axios.isAxiosError(error) && error.response?.status === 401) {
          setSessionCheck({ pathname });
          return;
        }
        setSessionCheck({
          pathname,
          error:
            error instanceof Error
              ? error.message
              : "Could not verify the active session",
        });
      });

    return () => {
      active = false;
    };
  }, [pathname, router, shouldCheckSession]);

  if (!shouldCheckSession) return children;

  if (sessionCheck?.pathname !== pathname) {
    return (
      <div
        className="flex min-h-[50vh] items-center justify-center"
        role="status"
        aria-live="polite"
      >
        {t("loading")}
      </div>
    );
  }

  return (
    <>
      {sessionCheck.error && (
        <p className="mb-4 rounded-md border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900" role="alert">
          {t("sessionCheckFailed")}: {sessionCheck.error}
        </p>
      )}
      {children}
    </>
  );
}
