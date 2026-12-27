import type { Language } from "./config";

declare module "next-intl" {
  interface AppConfig {
    Locale: Language;
  }
}
