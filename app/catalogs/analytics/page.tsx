"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { apiFetch } from "../../api/client";
import { useLanguage } from "../../i18n/LanguageProvider";

type Catalog = {
  id: string;
  name: string;
  productCount?: number;
  customerCount?: number;
};
type CatalogProduct = {
  productId: string;
  product?: {
    status: string;
    basePrice: number;
    stockQuantity: number;
  };
};
type Row = {
  id: string;
  name: string;
  products: number;
  customers: number;
  active: number;
  outOfStock: number;
  stockValue: number;
};

const money = (n: number) =>
  n.toLocaleString(undefined, { maximumFractionDigits: 2 });
const errMsg = (error: unknown) => {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { message?: string } } }
    ).response;
    if (response?.data?.message) return response.data.message;
  }
  return error instanceof Error ? error.message : "Error";
};

export default function CatalogAnalyticsPage() {
  const { t } = useLanguage();
  const [rows, setRows] = useState<Row[]>([]);
  const [catalogProductCount, setCatalogProductCount] = useState(0);
  const [assignmentCount, setAssignmentCount] = useState(0);
  const [uncatalogued, setUncatalogued] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [c, p] = await Promise.all([
          apiFetch.get("/catalogs?skip=0&take=100", { withCredentials: true }),
          apiFetch.get("/products?skip=0&take=500", { withCredentials: true }),
        ]);
        const catalogs: Catalog[] = Array.isArray(c.data)
          ? c.data
          : (c.data?.data ?? []);
        const products: { id: string }[] = Array.isArray(p.data?.data)
          ? p.data.data
          : [];

        const linkLists = await Promise.all(
          catalogs.map((cat) =>
            apiFetch
              .get(`/catalogs/${cat.id}/products?skip=0&take=500`, {
                withCredentials: true,
              })
              .then((r) =>
                (Array.isArray(r.data) ? r.data : (r.data?.data ?? [])) as CatalogProduct[],
              ),
          ),
        );

        const used = new Set<string>();
        let assignmentCount = 0;
        const built: Row[] = catalogs.map((cat, i) => {
          const links = linkLists[i];
          assignmentCount += links.length;
          let active = 0;
          let outOfStock = 0;
          let stockValue = 0;
          links.forEach((l) => {
            used.add(l.productId);
            const pr = l.product;
            if (!pr) return;
            if (String(pr.status).toLowerCase() === "active") active++;
            if ((pr.stockQuantity ?? 0) <= 0) outOfStock++;
            stockValue += Number(pr.basePrice || 0) * (pr.stockQuantity || 0);
          });
          return {
            id: cat.id,
            name: cat.name,
            products: links.length,
            customers: cat.customerCount ?? 0,
            active,
            outOfStock,
            stockValue,
          };
        });

        setRows(built);
        setUncatalogued(products.filter((x) => !used.has(x.id)).length);
        setCatalogProductCount(
          products.reduce(
            (count, product) => count + Number(used.has(product.id)),
            0,
          ),
        );
        setAssignmentCount(assignmentCount);
      } catch (e) {
        setError(errMsg(e));
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const maxProducts = useMemo(
    () => Math.max(1, ...rows.map((r) => r.products)),
    [rows],
  );
  const totalCustomers = rows.reduce((s, r) => s + r.customers, 0);

  const cards = [
    { label: "Catalogs", value: rows.length },
    { label: "Unique products in catalogs", value: catalogProductCount },
    { label: "Catalog product assignments", value: assignmentCount },
    { label: "Not in any catalog", value: uncatalogued },
    { label: "Customer assignments", value: totalCustomers },
  ];

  return (
    <div className="p-6 max-w-6xl mx-auto">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-slate-800">
            {t("catalogAnalyticsTitle")}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {t("catalogAnalyticsDescription")}
          </p>
        </div>
        <Link
          href="/catalogs"
          className="text-sm text-[#31a69c] hover:underline"
        >
          {t("manageCatalogs")}
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-6">
        {cards.map((c) => (
          <div
            key={c.label}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="text-xs text-slate-500">{c.label}</div>
            {loading ? (
              <div className="h-7 w-16 mt-2 rounded bg-slate-100 animate-pulse" />
            ) : (
              <div className="text-2xl font-semibold text-slate-800 mt-1">
                {c.value}
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="mb-4 text-xs text-slate-500">
        Analytics currently covers up to 100 catalogs and 500 products per
        catalog. The uncatalogued count checks the first 500 company products.
      </p>

      <div className="rounded-xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-100 font-medium text-slate-700">
          Catalog breakdown
        </div>
        {loading ? (
          <div className="p-4 space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-10 rounded bg-slate-100 animate-pulse" />
            ))}
          </div>
        ) : rows.length === 0 ? (
          <div className="p-10 text-center text-slate-500">
            <BarChart3 className="mx-auto mb-2 text-slate-300" size={36} />
            No catalogs yet. Create one from the Catalog List.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500 text-xs uppercase">
                <tr>
                  <th className="text-left px-4 py-2">Catalog</th>
                  <th className="text-left px-4 py-2 w-56">Products</th>
                  <th className="text-right px-4 py-2">Active</th>
                  <th className="text-right px-4 py-2">Out of stock</th>
                  <th className="text-right px-4 py-2">Customers</th>
                  <th className="text-right px-4 py-2">Stock value</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id} className="border-t border-slate-100">
                    <td className="px-4 py-3 font-medium text-slate-700">
                      {r.name}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="h-2 flex-1 rounded-full bg-slate-100">
                          <div
                            className="h-2 rounded-full bg-[#31a69c]"
                            style={{ width: `${(r.products / maxProducts) * 100}%` }}
                          />
                        </div>
                        <span className="w-8 text-right text-slate-700">
                          {r.products}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">{r.active}</td>
                    <td
                      className={`px-4 py-3 text-right ${
                        r.outOfStock ? "text-red-600" : ""
                      }`}
                    >
                      {r.outOfStock}
                    </td>
                    <td className="px-4 py-3 text-right">{r.customers}</td>
                    <td className="px-4 py-3 text-right">
                      {money(r.stockValue)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
