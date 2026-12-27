import { useLanguage } from "../i18n/LanguageProvider";

export function AppFooter() {
  const { t } = useLanguage();

  return (
    <footer className="h-12 bg-white border-t border-slate-200 text-sm text-slate-500 flex items-center justify-center">
      <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col sm:flex-row justify-between items-center gap-4 ">
        {/* Left: Branding */}
        <div className="text-sm font-semibold">
          © {new Date().getFullYear()} JamboBridge ·{" "}
          {t("all rights reserved")}
        </div>

        {/* Center: Navigation */}
        <nav className="flex gap-6 text-sm">
          <a href="/privacy" className="hover:text-[#fabb20] transition">
            {t("privacyPolicy")}
          </a>
          <a href="/terms" className="hover:text-[#fabb20] transition">
            {t("termsOfService")}
          </a>
        </nav>
        {/* Right: Social / Actions */}
        <div className="flex gap-4">
          <a
            href="https://twitter.com"
            className="hover:text-[#fabb20] transition"
            title="Twitter"
          >
            {/* Lucide Twitter icon */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M23 3a10.9 10.9 0 01-3.14 1.53A4.48 4.48 0 0022.4.36a9.1 9.1 0 01-2.88 1.1A4.52 4.52 0 0016.11 0c-2.5 0-4.52 2.02-4.52 4.52 0 .35.04.7.12 1.03A12.82 12.82 0 013 1.1a4.52 4.52 0 001.4 6.03A4.48 4.48 0 012 6.6v.06c0 2.2 1.56 4.04 3.64 4.46a4.52 4.52 0 01-2.04.08c.58 1.8 2.26 3.11 4.25 3.15A9.05 9.05 0 012 19.54a12.8 12.8 0 006.92 2.03c8.3 0 12.84-6.87 12.84-12.84 0-.2 0-.39-.01-.58A9.22 9.22 0 0023 3z" />
            </svg>
          </a>
          <a
            href="https://linkedin.com"
            className="hover:text-[#fabb20] transition"
            title="LinkedIn"
          >
            {/* Lucide LinkedIn icon */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-4 0v7h-4v-7a6 6 0 016-6zM2 9h4v12H2zM4 4a2 2 0 110 4 2 2 0 010-4z" />
            </svg>
          </a>
        </div>
      </div>
    </footer>
  );
}
