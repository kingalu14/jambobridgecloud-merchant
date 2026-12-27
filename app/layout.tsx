import type { Metadata } from "next";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getMessages, getTranslations } from "next-intl/server";
import "./globals.css";
import ClientLayout from "./components/ClientLayout";
import { languageConfig } from "./i18n/config";
import { AuthProvider } from "./api/AuthContext";

export async function generateMetadata(): Promise<Metadata> {
  const language = await getLocale();
  const t = await getTranslations({ locale: language, namespace: "metadata" });
  return {
    title: t("title"),
    description: t("description"),
    icons: { icon: "/favicon.png" },
  };
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [language, messages] = await Promise.all([getLocale(), getMessages()]);

  return (
    <html lang={languageConfig[language].tag}>
      <body className="antialiased min-h-screen flex bg-slate-100">
        <NextIntlClientProvider locale={language} messages={messages}>
          <AuthProvider>
            <ClientLayout initialLanguage={language}>{children}</ClientLayout>
          </AuthProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
