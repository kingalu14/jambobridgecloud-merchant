"use client";
import type { ReactNode } from "react";
import AuthSessionRedirect from "./AuthSessionRedirect";
import { LanguageSwitcher } from "../components/LanguageSwitcher";
import { useLanguage } from "../i18n/LanguageProvider";

export default function AuthLayout({ children }: { children: ReactNode }) {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen w-full min-w-0 flex flex-col overflow-x-clip bg-slate-50">
      <header className="flex justify-end px-4 py-4 sm:px-6">
        <LanguageSwitcher />
      </header>

      {/* Main content */}
      <main className="auth-layout flex w-full min-w-0 flex-1 items-center justify-center px-4 text-slate-900">
        <div className="w-full min-w-0 max-w-6xl bg-white shadow-lg rounded-xl p-4 sm:p-8">
          <AuthSessionRedirect>{children}</AuthSessionRedirect>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center py-4 text-sm text-slate-500">
        © {new Date().getFullYear()} JamboBridge.{" "}
        {t("all rights reserved")}
      </footer>
    </div>
  );
}
