"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Boxes, Pencil, Plus, Search, Trash2, X } from "lucide-react";
import Swal from "sweetalert2";
import { apiFetch } from "../../api/client";
import { useLanguage } from "../../i18n/LanguageProvider";

type Component = {
  productId: string;
  quantity: number;
  name: string;
  sku: string;
  stock: number;
};

type Kit = {
  id: string;
  name: string;
  sku: string;
  status: string;
  basePrice: number;
  discountPrice?: number | null;
  currency?: string;
  media?: { path: string }[];
  kitItems: {
    productId: string;
    quantity: number;
    product: { name: string; sku: string; stockQuantity: number };
  }[];
};

const BASE_API_URL = process.env.NEXT_PUBLIC_BASE_API_URL;
const imgUrl = (p?: string) =>
  p ? `${BASE_API_URL}/uploads/${p.replace(/\\/g, "/").replace(/^\/+/, "")}` : "";

const inputCls =
  "border border-slate-200 bg-white px-3 py-2 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-[#31a69c]/40 focus:border-[#31a69c]";

export default function KitsPage() {
  const { t } = useLanguage();
  const [kits, setKits] = useState<Kit[]>([]);
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const [editorOpen, setEditorOpen] = useState(false);
  const [parentId, setParentId] = useState("");
  const [parentLocked, setParentLocked] = useState(false);
  const [components, setComponents] = useState<Component[]>([]);
  const [pickerSearch, setPickerSearch] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [k, p] = await Promise.all([
        apiFetch.get("/products/kits", { withCredentials: true }),
        apiFetch.get("/products?skip=0&take=500", { withCredentials: true }),
      ]);
      setKits(Array.isArray(k.data?.data) ? k.data.data : []);
      setProducts(Array.isArray(p.data?.data) ? p.data.data : []);
    } catch (e: any) {
      setError(e?.response?.data?.message || e.message || "Failed to load kits");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () =>
      kits.filter((k) =>
        `${k.name} ${k.sku}`.toLowerCase().includes(search.toLowerCase()),
      ),
    [kits, search],
  );

  const openNew = () => {
    setParentId("");
    setParentLocked(false);
    setComponents([]);
    setPickerSearch("");
    setEditorOpen(true);
  };

  const openEdit = (kit: Kit) => {
    setParentId(kit.id);
    setParentLocked(true);
    setComponents(
      kit.kitItems.map((i) => ({
        productId: i.productId,
        quantity: i.quantity,
        name: i.product.name,
        sku: i.product.sku,
        stock: i.product.stockQuantity,
      })),
    );
    setPickerSearch("");
    setEditorOpen(true);
  };

  const addComponent = (p: any) => {
    if (components.some((c) => c.productId === p.id)) return;
    setComponents((prev) => [
      ...prev,
      {
        productId: p.id,
        quantity: 1,
        name: p.name,
        sku: p.sku,
        stock: p.stockQuantity ?? 0,
      },
    ]);
  };

  const save = async () => {
    if (!parentId) {
      Swal.fire("Select a product", "Choose the product that is the kit.", "warning");
      return;
    }
    if (components.length === 0) {
      Swal.fire("No components", "Add at least one component.", "warning");
      return;
    }
    setSaving(true);
    try {
      await apiFetch.put(
        `/products/${parentId}/kits`,
        {
          items: components.map((c) => ({
            productId: c.productId,
            quantity: Number(c.quantity),
          })),
        },
        { withCredentials: true },
      );
      setEditorOpen(false);
      await load();
    } catch (e: any) {
      Swal.fire(
        "Could not save kit",
        e?.response?.data?.message || e.message,
        "error",
      );
    } finally {
      setSaving(false);
    }
  };

  const removeKit = async (kit: Kit) => {
    const ok = await Swal.fire({
      title: `Remove kit "${kit.name}"?`,
      text: "The product stays, only its components are removed.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Remove",
    });
    if (!ok.isConfirmed) return;
    try {
      await apiFetch.put(
        `/products/${kit.id}/kits`,
        { items: [] },
        { withCredentials: true },
      );
      await load();
    } catch (e: any) {
      Swal.fire("Error", e?.response?.data?.message || e.message, "error");
    }
  };

  const kitIds = new Set(kits.map((k) => k.id));
  const parentOptions = products.filter(
    (p) => !kitIds.has(p.id) && !components.some((c) => c.productId === p.id),
  );
  const pickerResults = products
    .filter(
      (p) =>
        p.id !== parentId &&
        !components.some((c) => c.productId === p.id) &&
        `${p.name} ${p.sku}`.toLowerCase().includes(pickerSearch.toLowerCase()),
    )
    .slice(0, 8);

  return (
    <main className="p-4 sm:p-8 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{t("kitsTitle")}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {t("kitsDescription")}
          </p>
        </div>
        <button
          type="button"
          onClick={openNew}
          className="flex items-center gap-2 bg-[#31a69c] text-white rounded-lg hover:bg-[#279086] transition font-semibold px-4 py-2.5 shadow-sm"
        >
          <Plus className="w-4 h-4" /> {t("newKit")}
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 relative">
          <Search className="w-4 h-4 absolute left-7 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            className={`${inputCls} pl-9`}
            placeholder={t("searchKits")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {error && (
          <div className="m-4 p-3 rounded-lg bg-red-50 text-red-600 text-sm">
            {error}
          </div>
        )}
        {loading ? (
          <div className="p-4 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-20 bg-slate-100 rounded-lg animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 && !error ? (
          <div className="py-16 text-center">
            <Boxes className="w-10 h-10 mx-auto text-slate-300" />
            <p className="text-slate-700 font-medium mt-3">No kits yet</p>
            <p className="text-sm text-slate-400 mt-1">
              Create a kit by choosing a product and its components.
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filtered.map((kit) => {
              const buildable = kit.kitItems.length
                ? Math.min(
                    ...kit.kitItems.map((i) =>
                      Math.floor(i.product.stockQuantity / i.quantity),
                    ),
                  )
                : 0;
              return (
                <li key={kit.id} className="p-4 flex gap-4 items-center">
                  {kit.media?.[0] ? (
                    <img
                      src={imgUrl(kit.media[0].path)}
                      alt={kit.name}
                      className="w-16 h-16 rounded-lg object-cover border border-slate-100"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-lg bg-slate-100 flex items-center justify-center">
                      <Boxes className="w-6 h-6 text-slate-300" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-slate-800">
                        {kit.name}
                      </span>
                      <span className="text-xs text-slate-400">{kit.sku}</span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          kit.status === "PUBLISHED"
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-amber-50 text-amber-600"
                        }`}
                      >
                        {kit.status}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {kit.kitItems.map((i) => (
                        <span
                          key={i.productId}
                          className="text-xs bg-slate-50 border border-slate-100 rounded-full px-2.5 py-1 text-slate-600"
                        >
                          {i.quantity} × {i.product.name}
                        </span>
                      ))}
                    </div>
                    <div className="text-xs text-slate-400 mt-2">
                      {kit.kitItems.length} components · {buildable} kits
                      available from current stock
                    </div>
                  </div>
                  <div className="w-24 text-right font-semibold text-slate-800 text-sm whitespace-nowrap shrink-0">
                    {kit.currency || "KES"} {kit.discountPrice ?? kit.basePrice}
                  </div>
                  <div className="flex gap-1 shrink-0 items-center">
                    <button
                      title="Edit"
                      onClick={() => openEdit(kit)}
                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#31a69c]"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      title="Remove kit"
                      onClick={() => removeKit(kit)}
                      className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-500"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {editorOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-5 border-b border-slate-100">
              <h2 className="text-lg font-semibold text-slate-800">
                {parentLocked ? "Edit kit" : "New kit"}
              </h2>
              <button
                onClick={() => setEditorOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-5 space-y-5">
              <div>
                <label className="block text-xs font-medium mb-1 text-slate-500">
                  Kit product
                </label>
                <select
                  className={inputCls}
                  value={parentId}
                  disabled={parentLocked}
                  onChange={(e) => setParentId(e.target.value)}
                  title="Kit product"
                >
                  <option value="">Select the product that is the kit</option>
                  {(parentLocked
                    ? products.filter((p) => p.id === parentId)
                    : parentOptions
                  ).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.sku})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium mb-1 text-slate-500">
                  Add components
                </label>
                <input
                  className={inputCls}
                  placeholder="Search products to add"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                />
                <div className="mt-2 border border-slate-100 rounded-lg divide-y divide-slate-100 max-h-44 overflow-y-auto">
                  {pickerResults.length === 0 ? (
                    <div className="p-3 text-sm text-slate-400">
                      No matching products
                    </div>
                  ) : (
                    pickerResults.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => addComponent(p)}
                        className="w-full flex justify-between items-center px-3 py-2 text-sm hover:bg-slate-50 text-left"
                      >
                        <span>
                          {p.name}{" "}
                          <span className="text-slate-400">({p.sku})</span>
                        </span>
                        <Plus className="w-4 h-4 text-[#31a69c]" />
                      </button>
                    ))
                  )}
                </div>
              </div>

              <div>
                <div className="text-xs font-medium mb-2 text-slate-500">
                  Components ({components.length})
                </div>
                {components.length === 0 ? (
                  <div className="text-sm text-slate-400 border border-dashed border-slate-200 rounded-lg p-4 text-center">
                    No components added yet
                  </div>
                ) : (
                  <ul className="space-y-2">
                    {components.map((c) => (
                      <li
                        key={c.productId}
                        className="flex items-center gap-3 border border-slate-100 rounded-lg px-3 py-2"
                      >
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-slate-800 truncate">
                            {c.name}
                          </div>
                          <div className="text-xs text-slate-400">
                            {c.sku} · {c.stock} in stock
                          </div>
                        </div>
                        <input
                          type="number"
                          min={1}
                          aria-label="Quantity"
                          title="Quantity"
                          value={c.quantity}
                          onChange={(e) =>
                            setComponents((prev) =>
                              prev.map((x) =>
                                x.productId === c.productId
                                  ? {
                                      ...x,
                                      quantity: Math.max(
                                        1,
                                        Math.floor(Number(e.target.value) || 1),
                                      ),
                                    }
                                  : x,
                              ),
                            )
                          }
                          className="w-20 border border-slate-200 rounded-lg px-2 py-1 text-sm text-center"
                        />
                        <button
                          title="Remove"
                          onClick={() =>
                            setComponents((prev) =>
                              prev.filter((x) => x.productId !== c.productId),
                            )
                          }
                          className="p-1.5 text-slate-400 hover:text-red-500"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <div className="p-5 border-t border-slate-100 flex justify-end gap-3">
              <button
                onClick={() => setEditorOpen(false)}
                className="px-4 py-2 border rounded-lg"
                disabled={saving}
              >
                Cancel
              </button>
              <button
                onClick={save}
                disabled={saving}
                className="px-5 py-2 bg-[#31a69c] text-white rounded-lg disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Kit"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
