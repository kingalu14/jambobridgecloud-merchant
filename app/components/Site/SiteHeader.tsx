"use client";

import Link from "next/link";
import BrandMark from "../BrandMark";
import { LanguageSwitcher } from "../LanguageSwitcher";
import { useLanguage } from "../../i18n/LanguageProvider";
import { MobileMenu } from "./MobileMenu";

export function SiteHeader() {
  const { t } = useLanguage();

  return (
    <header className="bg-white shadow">
      <nav className="flex items-center justify-between gap-3 px-4 py-4 sm:px-6">
        <BrandMark />
        <div className="ml-auto flex items-center gap-3">
          <LanguageSwitcher />
          <div className="hidden items-center gap-4 md:flex">
            <Link
              href="/signin"
              className="rounded-md border border-[#31a69c] px-4 py-2 text-[#31a69c] transition hover:bg-[#31a69c] hover:text-white"
            >
              {t("siteSignIn")}
            </Link>
            <Link
              href="/signup"
              className="rounded-md bg-[#31a69c] px-4 py-2 text-white transition hover:opacity-90"
            >
              {t("siteSignUp")}
            </Link>
          </div>
          <MobileMenu />
        </div>
      </nav>
    </header>
  );
}
