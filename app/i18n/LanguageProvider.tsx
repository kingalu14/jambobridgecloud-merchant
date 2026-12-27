"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import {
  languageConfig,
  languageFromPreference,
  languages,
} from "./config";
import type { Language } from "./config";

export { languages };
export type { Language };

interface LanguageContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: string) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);
const STORAGE_KEY = "JamboBridge-language";
const LANGUAGE_EVENT = "JamboBridge-language-change";
const navigationKeys = {
  Products: "products",
  Kits: "kits",
  Inventory: "inventory",
  Catalogs: "catalogs",
  "Catalog List": "catalogList",
  "Catalog Analytics": "catalogAnalytics",
  Orders: "orders",
  Quotes: "quotes",
  Approvals: "approvals",
  "Company profile": "companyProfile",
  "General Settings": "generalSettings",
  "Team & permissions": "teamPermissions",
  Stores: "stores",
  Customers: "customers",
  Groups: "groups",
  Addresses: "addresses",
  Pricing: "pricing",
  "Price Lists": "priceLists",
  "Payment Terms": "paymentTerms",
  Setup: "setup",
  Categories: "categories",
  Brands: "brands",
  Discounts: "discounts",
  Taxes: "taxes",
  Reports: "reports",
  Activities: "activities",
  Logs: "logs",
} as const;

function isLanguage(value: string | null): value is Language {
  return value !== null && languages.some((language) => language === value);
}

function translationKey(key: string) {
  if (!key.includes(".")) return key;
  let hash = 2166136261;
  for (let index = 0; index < key.length; index += 1) {
    hash ^= key.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  const slug = key
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "")
    .slice(0, 32);
  return `key_${slug}_${(hash >>> 0).toString(16)}`;
}

function getLanguageCookie() {
  const cookie = document.cookie
    .split("; ")
    .find((item) => item.startsWith(`${STORAGE_KEY}=`));
  return languageFromPreference(cookie?.split("=")[1]);
}

function getBrowserLanguage() {
  for (const candidate of navigator.languages) {
    const language = languageFromPreference(candidate);
    if (language) return language;
  }
  return languageFromPreference(navigator.language) ?? "en";
}

function persistLanguage(language: Language) {
  const domain =
    window.location.hostname === "jambobridge.cloud" ||
    window.location.hostname.endsWith(".jambobridge.cloud")
      ? "; Domain=.jambobridge.cloud"
      : "";
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${STORAGE_KEY}=${language}; Path=/; Max-Age=31536000; SameSite=Lax${domain}${secure}`;
}

function subscribeToLanguage(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(LANGUAGE_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(LANGUAGE_EVENT, onStoreChange);
  };
}

function getLanguageSnapshot(): Language {
  const cookieLanguage = getLanguageCookie();
  if (cookieLanguage) return cookieLanguage;
  const saved = window.localStorage.getItem(STORAGE_KEY);
  return isLanguage(saved) ? saved : getBrowserLanguage();
}

export function LanguageProvider({
  children,
  initialLanguage = "en",
}: {
  children: ReactNode;
  initialLanguage?: Language;
}) {
  const language = useSyncExternalStore(
    subscribeToLanguage,
    getLanguageSnapshot,
    () => initialLanguage,
  );
  const router = useRouter();
  const translate = useTranslations("legacy");
  const previousLanguage = useRef(language);

  useEffect(() => {
    document.documentElement.lang = languageConfig[language].tag;
    window.localStorage.setItem(STORAGE_KEY, language);
    persistLanguage(language);

    if (previousLanguage.current !== language) {
      previousLanguage.current = language;
      router.refresh();
    }
  }, [language, router]);

  const setLanguage = useCallback((nextLanguage: Language) => {
    window.localStorage.setItem(STORAGE_KEY, nextLanguage);
    persistLanguage(nextLanguage);
    window.dispatchEvent(new Event(LANGUAGE_EVENT));
  }, []);

  const t = useCallback(
    (key: string) => translate(translationKey(key)),
    [translate],
  );

  const value = useMemo(
    () => ({ language, setLanguage, t }),
    [language, setLanguage, t],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used inside LanguageProvider");
  }
  return context;
}

export function navigationMessageKey(label: string) {
  const entry = Object.entries(navigationKeys).find(
    ([navigationLabel]) => navigationLabel === label,
  );
  return entry?.[1] ?? label;
}
