"use client";
import { ProductsTable } from "../components/Products/ProductsTable";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useLanguage } from "../i18n/LanguageProvider";

export default function ProductPage() {
  const { t } = useLanguage();
  return (
    <main className="p-4 sm:p-8 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{t("products")}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {t("productsDescription")}
          </p>
        </div>
        <Link href="/products/add">
          <button
            className="flex items-center gap-2 bg-[#31a69c] text-white rounded-lg hover:bg-[#279086] transition cursor-pointer font-semibold px-4 py-2.5 shadow-sm"
            type="button"
          >
            <Plus className="w-4 h-4" /> {t("addProduct")}
          </button>
        </Link>
      </div>
      <ProductsTable />
    </main>
  );
}
