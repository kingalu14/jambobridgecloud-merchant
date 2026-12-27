"use client";

import { languages, useLanguage } from "../i18n/LanguageProvider";
import { languageConfig } from "../i18n/config";

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <label className="inline-flex items-center gap-2">
      <span className="sr-only">{t("language")}</span>
      <select
        value={language}
        onChange={(event) => {
          const nextLanguage = languages.find(
            (code) => code === event.target.value,
          );
          if (nextLanguage) setLanguage(nextLanguage);
        }}
        aria-label={t("language")}
        className="max-w-32 cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium text-slate-700 outline-none transition hover:border-[#31a69c] focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
      >
        {languages.map((code) => (
          <option key={code} value={code}>
            {languageConfig[code].flag} {languageConfig[code].label}
          </option>
        ))}
      </select>
    </label>
  );
}
