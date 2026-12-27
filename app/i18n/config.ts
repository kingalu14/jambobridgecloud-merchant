export const languages = ["en", "tr", "zh", "sw"] as const;
export type Language = (typeof languages)[number];

export const languageConfig: Record<
  Language,
  { tag: string; label: string; flag: string }
> = {
  en: { tag: "en-GB", label: "English", flag: "🇬🇧" },
  tr: { tag: "tr-TR", label: "Türkçe", flag: "🇹🇷" },
  zh: { tag: "zh-CN", label: "简体中文", flag: "🇨🇳" },
  sw: { tag: "sw-TZ", label: "Kiswahili", flag: "🇹🇿" },
};

const languageBySubtag: Record<string, Language> = {
  en: "en",
  tr: "tr",
  zh: "zh",
  sw: "sw",
};

export function languageFromPreference(value: string | null | undefined) {
  if (!value) return null;
  return languageBySubtag[value.trim().toLowerCase().split("-")[0]] ?? null;
}

export function preferredLanguage(
  preference: string | null | undefined,
  acceptLanguage: string | null,
): Language {
  const savedLanguage = languageFromPreference(preference);
  if (savedLanguage) return savedLanguage;

  const candidates = (acceptLanguage ?? "")
    .split(",")
    .map((part, index) => {
      const [tag, quality] = part.trim().split(";q=");
      const parsedQuality = quality ? Number(quality) : 1;
      return {
        tag,
        quality: Number.isFinite(parsedQuality) ? parsedQuality : 0,
        index,
      };
    })
    .filter((candidate) => candidate.quality > 0)
    .sort((left, right) => right.quality - left.quality || left.index - right.index);

  for (const candidate of candidates) {
    const language = languageFromPreference(candidate.tag);
    if (language) return language;
  }
  return "en";
}
