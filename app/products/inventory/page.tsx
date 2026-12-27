"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Minus, Plus, Search } from "lucide-react";
import Swal from "sweetalert2";
import axios from "axios";
import { apiFetch } from "../../api/client";
import { useLanguage } from "../../i18n/LanguageProvider";

type Row = {
  id: string;
  productId: string;
  variantId?: string;
  name: string;
  sku: string;
  status: string;
  stockQuantity: number;
  lowStock: number;
  media?: { path: string }[];
};

type InventoryProduct = Omit<Row, "id" | "productId" | "variantId"> & {
  id: string;
  variants?: Array<{
    id: string;
    sku: string;
    stock: number;
    attributes?: Array<{ name: string; value: string }>;
    media?: { path: string }[];
  }>;
};

const BASE_API_URL = process.env.NEXT_PUBLIC_BASE_API_URL;
const imgUrl = (p?: string) =>
  p
    ? `${BASE_API_URL}/uploads/${p.replace(/\\/g, "/").replace(/^\/+/, "")}`
    : "";

const errorMessage = (error: unknown, fallback: string) => {
  if (axios.isAxiosError<{ message?: string | string[] }>(error)) {
    const message = error.response?.data?.message;
    if (Array.isArray(message)) return message.join(", ");
    if (message) return message;
    return error.message || fallback;
  }
  return error instanceof Error ? error.message : fallback;
};

const inputCls =
  "border border-slate-200 bg-white px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#31a69c]/40 focus:border-[#31a69c]";

const levelOf = (r: Row) =>
  r.stockQuantity <= 0
    ? "out"
    : r.stockQuantity <= (r.lowStock || 5)
      ? "low"
      : "in";

const badge: Record<string, string> = {
  in: "bg-emerald-50 text-emerald-600",
  low: "bg-amber-50 text-amber-600",
  out: "bg-red-50 text-red-600",
};
const badgeLabel: Record<string, string> = {
  in: "In stock",
  low: "Low stock",
  out: "Out of stock",
};

export default function InventoryPage() {
  const { t } = useLanguage();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [level, setLevel] = useState("all");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch.get("/products?skip=0&take=500", {
        withCredentials: true,
      });
      const products: InventoryProduct[] = Array.isArray(res.data?.data)
        ? res.data.data
        : [];
      setRows(
        products.flatMap((product) => {
          if (product.variants?.length) {
            return product.variants.map((variant) => {
              const attributes = variant.attributes
                ?.map(({ name, value }) => `${name}: ${value}`)
                .join(", ");
              return {
                id: `variant:${variant.id}`,
                productId: product.id,
                variantId: variant.id,
                name: attributes
                  ? `${product.name} (${attributes})`
                  : product.name,
                sku: variant.sku,
                status: product.status,
                stockQuantity: variant.stock,
                lowStock: product.lowStock,
                media: variant.media?.length ? variant.media : product.media,
              };
            });
          }

          return [
            {
              id: `product:${product.id}`,
              productId: product.id,
              name: product.name,
              sku: product.sku,
              status: product.status,
              stockQuantity: product.stockQuantity,
              lowStock: product.lowStock,
              media: product.media,
            },
          ];
        }),
      );
    } catch (e: unknown) {
      setError(errorMessage(e, "Failed to load"));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const c = { total: rows.length, in: 0, low: 0, out: 0, units: 0 };
    rows.forEach((r) => {
      c[levelOf(r)]++;
      c.units += r.stockQuantity || 0;
    });
    return c;
  }, [rows]);

  const filtered = useMemo(
    () =>
      rows.filter(
        (r) =>
          `${r.name} ${r.sku}`.toLowerCase().includes(search.toLowerCase()) &&
          (level === "all" || levelOf(r) === level),
      ),
    [rows, search, level],
  );

  const patch = async (
    row: Row,
    body: { stockQuantity?: number; adjustment?: number },
  ) => {
    setBusy(row.id);
    try {
      const endpoint = row.variantId
        ? `/products/${row.productId}/variants/${row.variantId}/stock`
        : `/products/${row.productId}/stock`;
      const res = await apiFetch.patch<{
        stock?: number;
        stockQuantity?: number;
      }>(endpoint, body, { withCredentials: true });
      const stockQuantity = row.variantId
        ? res.data.stock
        : res.data.stockQuantity;
      if (typeof stockQuantity !== "number") {
        throw new Error("Stock update response was invalid");
      }
      setRows((prev) =>
        prev.map((r) => (r.id === row.id ? { ...r, stockQuantity } : r)),
      );
      setDrafts((d) => {
        const updated = { ...d };
        delete updated[row.id];
        return updated;
      });
    } catch (e: unknown) {
      Swal.fire(
        "Could not update stock",
        errorMessage(e, "Could not update stock"),
        "error",
      );
    } finally {
      setBusy(null);
    }
  };

  const commit = (row: Row) => {
    const raw = drafts[row.id];
    if (raw === undefined || raw === "") return;
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 0) {
      Swal.fire(
        "Invalid quantity",
        "Enter a whole number, 0 or more.",
        "warning",
      );
      return;
    }
    patch(row, { stockQuantity: n });
  };

  const cards = [
    {
      key: "all",
      label: t("inventoryItems"),
      value: counts.total,
      tone: "text-slate-800",
    },
    {
      key: "in",
      label: t("inStock"),
      value: counts.in,
      tone: "text-emerald-600",
    },
    {
      key: "low",
      label: t("lowStock"),
      value: counts.low,
      tone: "text-amber-600",
    },
    {
      key: "out",
      label: t("outOfStock"),
      value: counts.out,
      tone: "text-red-600",
    },
  ];

  return (
    <main className="p-4 sm:p-8 max-w-6xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">{t("inventory")}</h1>
        <p className="text-sm text-slate-500 mt-1">
          {t("inventoryDescription")} {counts.units.toLocaleString()} units on
          hand.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {cards.map((c) => (
          <button
            key={c.key}
            type="button"
            onClick={() => setLevel(c.key)}
            className={`text-left bg-white rounded-xl border shadow-sm p-4 transition ${
              level === c.key
                ? "border-[#31a69c] ring-2 ring-[#31a69c]/20"
                : "border-slate-100 hover:border-slate-200"
            }`}
          >
            <div className="text-xs font-medium text-slate-500">{c.label}</div>
            <div className={`text-2xl font-bold mt-1 ${c.tone}`}>{c.value}</div>
          </button>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              className={`${inputCls} w-full pl-9`}
              placeholder={t("searchNameOrSku")}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <select
            className={inputCls}
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            title="Stock level"
            aria-label="Stock level"
          >
            <option value="all">All stock levels</option>
            <option value="in">In stock</option>
            <option value="low">Low stock</option>
            <option value="out">Out of stock</option>
          </select>
        </div>

        {error && (
          <div className="m-4 p-3 rounded-lg bg-red-50 text-red-600 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="h-14 bg-slate-100 rounded-lg animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 && !error ? (
          <div className="py-16 text-center text-slate-500">
            No products match your filters.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                  <th className="px-4 py-3 text-left font-semibold">Product</th>
                  <th className="px-4 py-3 text-left font-semibold">SKU</th>
                  <th className="px-4 py-3 text-center font-semibold">Level</th>
                  <th className="px-4 py-3 text-center font-semibold">
                    Quantity
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((r) => {
                  const lv = levelOf(r);
                  const draft = drafts[r.id];
                  const disabled = busy === r.id;
                  return (
                    <tr key={r.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {r.media?.[0] ? (
                            <img
                              src={imgUrl(r.media[0].path)}
                              alt={r.name}
                              className="w-10 h-10 rounded-lg object-cover border border-slate-100"
                            />
                          ) : (
                            <div className="w-10 h-10 rounded-lg bg-slate-100" />
                          )}
                          <span className="font-medium text-slate-800">
                            {r.name}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-sm text-slate-500">
                        {r.sku}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${badge[lv]}`}
                        >
                          {badgeLabel[lv]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-center gap-1">
                          <button
                            title="Decrease by 1"
                            disabled={disabled || r.stockQuantity <= 0}
                            onClick={() => patch(r, { adjustment: -1 })}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <input
                            type="number"
                            min={0}
                            aria-label={`Stock for ${r.name}`}
                            value={draft ?? r.stockQuantity}
                            disabled={disabled}
                            onChange={(e) =>
                              setDrafts((d) => ({
                                ...d,
                                [r.id]: e.target.value,
                              }))
                            }
                            onKeyDown={(e) => e.key === "Enter" && commit(r)}
                            className="w-20 border border-slate-200 rounded-lg px-2 py-1.5 text-sm text-center"
                          />
                          <button
                            title="Increase by 1"
                            disabled={disabled}
                            onClick={() => patch(r, { adjustment: 1 })}
                            className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                          <button
                            title="Save quantity"
                            disabled={disabled || draft === undefined}
                            onClick={() => commit(r)}
                            className="p-1.5 rounded-lg bg-[#31a69c] text-white disabled:opacity-30"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
