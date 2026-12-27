import { cookies, headers } from "next/headers";
import { getRequestConfig } from "next-intl/server";
import { preferredLanguage, type Language } from "../app/i18n/config";

type Catalog = {
  metadata: { title: string; description: string };
  legacy: Record<string, string>;
};

const messageLoaders: Record<Language, () => Promise<{ default: Catalog }>> = {
  en: () => import("../messages/en.json"),
  tr: () => import("../messages/tr.json"),
  zh: () => import("../messages/zh.json"),
  sw: () => import("../messages/sw.json"),
};

export default getRequestConfig(async () => {
  const [cookieStore, requestHeaders] = await Promise.all([cookies(), headers()]);
  const language = preferredLanguage(
    cookieStore.get("JamboBridge-language")?.value,
    requestHeaders.get("accept-language"),
  );
  const [english, localized] = await Promise.all([
    messageLoaders.en(),
    messageLoaders[language](),
  ]);

  return {
    locale: language,
    messages: {
      metadata: { ...english.default.metadata, ...localized.default.metadata },
      legacy: { ...english.default.legacy, ...localized.default.legacy },
    },
  };
});
