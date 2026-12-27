"use client";
import { useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useLanguage } from "../../i18n/LanguageProvider";

export function MobileMenu() {
  const [open, setOpen] = useState(false);
  const { t } = useLanguage();

  return (
    <div className="md:hidden">
      <button
        onClick={() => setOpen(!open)}
        className="text-[#325059] focus:outline-none"
        aria-label={open ? t("closeMenu") : t("openMenu")}
        aria-expanded={open}
      >
        {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
      </button>

      {open && (
        <div className="absolute top-14 left-0 w-full bg-white shadow-md border-t border-slate-200 z-50">
          <nav className="flex flex-col gap-2 p-4 text-sm font-medium">
            <Link
              href="/signin"
              className="rounded-md border border-[#31a69c] px-4 py-3 text-center text-[#31a69c] transition hover:bg-[#31a69c] hover:text-white"
              onClick={() => setOpen(false)}
            >
              {t("siteSignIn")}
            </Link>
            <Link
              href="/signup"
              className="rounded-md bg-[#31a69c] px-4 py-3 text-center text-white transition hover:opacity-90"
              onClick={() => setOpen(false)}
            >
              {t("siteSignUp")}
            </Link>
          </nav>
        </div>
      )}
    </div>
  );
}
