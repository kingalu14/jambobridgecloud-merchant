"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Pencil, Plus, Tag, Trash2 } from "lucide-react";
import Swal from "sweetalert2";
import { apiFetch } from "../../api/client";
import { useLanguage } from "../../i18n/LanguageProvider";

type PriceList = {
  id: string;
  name: string;
  currency: string;
  _count?: { items: number; customerLinks: number };
};
type Customer = { id: string; name: string; email: string };
type CustomerAssignment = { id: string; customerId: string; customer?: Customer };
type Item = {
  id: string;
  productId: string;
  price: number;
  minQty: number;
  product?: {
    id: string;
    name: string;
    sku: string;
    stockQuantity: number;
    basePrice: number;
    discountPrice?: number | null;
    currency?: string;
  };
};

const CURRENCIES = ["KES", "USD", "EUR", "GBP", "UGX", "TZS", "NGN", "ZAR"];

const inputCls =
  "border border-slate-200 bg-white px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#31a69c]/40 focus:border-[#31a69c]";

const errMsg = (error: unknown) => {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { message?: string | string[] } } }
    ).response;
    const message = response?.data?.message;
    if (message) return Array.isArray(message) ? message.join(", ") : message;
  }
  return error instanceof Error ? error.message : "Unable to complete the request.";
};

export default function PricingPage() {
  const { t } = useLanguage();
  const [lists, setLists] = useState<PriceList[]>([]);
  const [products, setProducts] = useState<
    Array<{
      id: string;
      name: string;
      sku: string;
      stockQuantity: number;
      basePrice: number;
      discountPrice?: number | null;
      currency?: string;
    }>
  >([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [assignments, setAssignments] = useState<CustomerAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [itemsLoading, setItemsLoading] = useState(false);
  const [assignmentsLoading, setAssignmentsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [assignmentError, setAssignmentError] = useState<string | null>(null);

  const [form, setForm] = useState<{
    id?: string;
    name: string;
    currency: string;
  } | null>(null);
  const [saving, setSaving] = useState(false);

  const [newProduct, setNewProduct] = useState("");
  const [newPrice, setNewPrice] = useState("");
  const [newMinQty, setNewMinQty] = useState("1");
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<{
    id: string;
    price: string;
    minQty: string;
  } | null>(null);
  const [newCustomer, setNewCustomer] = useState("");
  const [linkingCustomer, setLinkingCustomer] = useState(false);
  const [unlinkingCustomer, setUnlinkingCustomer] = useState<string | null>(null);

  const selected = lists.find((l) => l.id === selectedId) || null;
  const selectedProduct = products.find((product) => product.id === newProduct);

  const loadLists = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [l, p, c] = await Promise.all([
        apiFetch.get("/price-lists?skip=0&take=100", { withCredentials: true }),
        apiFetch.get("/products?skip=0&take=500", { withCredentials: true }),
        apiFetch.get("/customers?skip=0&take=500", { withCredentials: true }),
      ]);
      const data: PriceList[] = Array.isArray(l.data) ? l.data : l.data?.data ?? [];
      setLists(data);
      setProducts(
        Array.isArray(p.data)
          ? p.data
          : Array.isArray(p.data?.data)
            ? p.data.data
            : [],
      );
      setCustomers(Array.isArray(c.data) ? c.data : c.data?.data ?? []);
      setSelectedId((cur) =>
        cur && data.some((d) => d.id === cur) ? cur : (data[0]?.id ?? null),
      );
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadAssignments = useCallback(async (id: string) => {
    setAssignmentsLoading(true);
    setAssignmentError(null);
    try {
      const response = await apiFetch.get(`/price-lists/${id}/customers`, {
        withCredentials: true,
      });
      setAssignments(
        Array.isArray(response.data)
          ? response.data
          : response.data?.data ?? [],
      );
    } catch (e) {
      setAssignments([]);
      setAssignmentError(errMsg(e));
    } finally {
      setAssignmentsLoading(false);
    }
  }, []);

  const loadItems = useCallback(async (id: string) => {
    setItemsLoading(true);
    try {
      const res = await apiFetch.get(`/price-lists/${id}/items?skip=0&take=500`, {
        withCredentials: true,
      });
      setItems(Array.isArray(res.data) ? res.data : res.data?.data ?? []);
    } catch (e) {
      setItems([]);
      setError(errMsg(e));
    } finally {
      setItemsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadLists();
  }, [loadLists]);

  useEffect(() => {
    if (selectedId) loadItems(selectedId);
    else setItems([]);
  }, [selectedId, loadItems]);

  useEffect(() => {
    if (selectedId) loadAssignments(selectedId);
    else setAssignments([]);
  }, [selectedId, loadAssignments]);

  const assignedCustomerIds = useMemo(
    () => new Set(assignments.map((assignment) => assignment.customerId)),
    [assignments],
  );
  const availableCustomers = customers.filter(
    (customer) => !assignedCustomerIds.has(customer.id),
  );

  const availableProducts = useMemo(() => {
    const used = new Set(
      items.filter((i) => i.minQty === Number(newMinQty || 1)).map((i) => i.productId),
    );
    return products.filter((p) => !used.has(p.id));
  }, [products, items, newMinQty]);

  const saveList = async () => {
    if (!form) return;
    if (!form.name.trim()) {
      Swal.fire("Name required", "Give the price list a name.", "warning");
      return;
    }
    setSaving(true);
    try {
      if (form.id) {
        await apiFetch.patch(
          `/price-lists/${form.id}`,
          { name: form.name, currency: form.currency },
          { withCredentials: true },
        );
      } else {
        const res = await apiFetch.post(
          "/price-lists",
          { name: form.name, currency: form.currency },
          { withCredentials: true },
        );
        setSelectedId(res.data.id);
      }
      setForm(null);
      await loadLists();
    } catch (e) {
      Swal.fire("Could not save", errMsg(e), "error");
    } finally {
      setSaving(false);
    }
  };

  const deleteList = async (l: PriceList) => {
    const ok = await Swal.fire({
      title: `Delete "${l.name}"?`,
      text: "Its prices and customer assignments will be removed.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
    });
    if (!ok.isConfirmed) return;
    try {
      await apiFetch.delete(`/price-lists/${l.id}`, { withCredentials: true });
      await loadLists();
    } catch (e) {
      Swal.fire("Could not delete", errMsg(e), "error");
    }
  };

  const addItem = async () => {
    if (!selected) return;
    const price = Number(newPrice);
    const minQty = Number(newMinQty || 1);
    if (!newProduct || newPrice === "" || !Number.isFinite(price) || price < 0) {
      Swal.fire("Missing details", "Choose a product and enter a valid price.", "warning");
      return;
    }
    if (!Number.isInteger(minQty) || minQty < 1) {
      Swal.fire("Invalid quantity", "Minimum quantity must be 1 or more.", "warning");
      return;
    }
    setAdding(true);
    try {
      await apiFetch.post(
        `/price-lists/${selected.id}/items`,
        { productId: newProduct, price, minQty },
        { withCredentials: true },
      );
      setNewProduct("");
      setNewPrice("");
      setNewMinQty("1");
      await loadItems(selected.id);
    } catch (e) {
      Swal.fire("Could not add price", errMsg(e), "error");
    } finally {
      setAdding(false);
    }
  };

  const saveItem = async () => {
    if (!selected || !editing) return;
    const price = Number(editing.price);
    const minQty = Number(editing.minQty);
    if (!Number.isFinite(price) || price < 0 || !Number.isInteger(minQty) || minQty < 1) {
      Swal.fire("Invalid values", "Enter a valid price and quantity.", "warning");
      return;
    }
    try {
      await apiFetch.patch(
        `/price-lists/${selected.id}/items/${editing.id}`,
        { price, minQty },
        { withCredentials: true },
      );
      setEditing(null);
      await loadItems(selected.id);
    } catch (e) {
      Swal.fire("Could not update", errMsg(e), "error");
    }
  };

  const removeItem = async (item: Item) => {
    if (!selected) return;
    try {
      await apiFetch.delete(`/price-lists/${selected.id}/items/${item.id}`, {
        withCredentials: true,
      });
      await loadItems(selected.id);
    } catch (e) {
      Swal.fire("Could not remove", errMsg(e), "error");
    }
  };

  const assignCustomer = async () => {
    if (!selected || !newCustomer) return;
    setLinkingCustomer(true);
    setAssignmentError(null);
    try {
      await apiFetch.post(
        `/price-lists/${selected.id}/customers`,
        { customerId: newCustomer },
        { withCredentials: true },
      );
      setNewCustomer("");
      await Promise.all([loadAssignments(selected.id), loadLists()]);
    } catch (e) {
      setAssignmentError(errMsg(e));
    } finally {
      setLinkingCustomer(false);
    }
  };

  const unassignCustomer = async (customerId: string) => {
    if (!selected) return;
    setUnlinkingCustomer(customerId);
    setAssignmentError(null);
    try {
      await apiFetch.delete(
        `/price-lists/${selected.id}/customers/${customerId}`,
        { withCredentials: true },
      );
      await Promise.all([loadAssignments(selected.id), loadLists()]);
    } catch (e) {
      setAssignmentError(errMsg(e));
    } finally {
      setUnlinkingCustomer(null);
    }
  };

  const discount = (item: Item) => {
    const base = item.product?.basePrice;
    if (!base || base <= 0) return "—";
    const pct = Math.round(((base - item.price) / base) * 100);
    return pct === 0 ? "0%" : pct > 0 ? `-${pct}%` : `+${Math.abs(pct)}%`;
  };

  return (
    <main className="p-4 sm:p-8 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{t("priceLists")}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {t("priceListsDescription")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setForm({ name: "", currency: "KES" })}
          className="flex items-center gap-2 bg-[#31a69c] text-white rounded-lg hover:bg-[#279086] transition font-semibold px-4 py-2.5 shadow-sm"
        >
          <Plus className="w-4 h-4" /> {t("newPriceList")}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-600 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-64 bg-slate-100 rounded-xl animate-pulse" />
      ) : lists.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm py-16 text-center">
          <Tag className="w-10 h-10 mx-auto text-slate-300" />
          <p className="text-slate-700 font-medium mt-3">{t("noPriceLists")}</p>
          <p className="text-sm text-slate-400 mt-1">
            {t("createCustomPrices")}
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[260px_1fr] gap-6 items-start">
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
            <ul className="divide-y divide-slate-100">
              {lists.map((l) => (
                <li key={l.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(l.id)}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between ${
                      l.id === selectedId
                        ? "bg-[#31a69c]/10 border-l-4 border-[#31a69c]"
                        : "hover:bg-slate-50 border-l-4 border-transparent"
                    }`}
                  >
                    <span className="font-medium text-slate-800 truncate">
                      {l.name}
                    </span>
                    <span className="ml-2 flex shrink-0 flex-col items-end gap-1">
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
                        {l.currency}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {l._count?.items ?? 0} prices
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {selected && (
            <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-3">
                <div>
                  <h2 className="font-semibold text-slate-800">{selected.name}</h2>
                  <p className="text-xs text-slate-400">
                    {items.length} product price{items.length === 1 ? "" : "s"} ·{" "}
                    {selected.currency}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button
                    title="Rename"
                    onClick={() =>
                      setForm({
                        id: selected.id,
                        name: selected.name,
                        currency: selected.currency,
                      })
                    }
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#31a69c]"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    title="Delete price list"
                    onClick={() => deleteList(selected)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-4 border-b border-slate-100 bg-slate-50/60 flex flex-wrap gap-2 items-start">
                <div className="min-w-45 flex-1">
                  <label className="block text-xs font-medium mb-1 text-slate-500">
                    Product
                  </label>
                  <select
                    className={`${inputCls} w-full`}
                    value={newProduct}
                    onChange={(e) => setNewProduct(e.target.value)}
                    title="Product"
                  >
                    <option value="">Select product</option>
                    {availableProducts.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.sku})
                      </option>
                    ))}
                  </select>
                  {selectedProduct && (
                    <div className="mt-1 space-y-0.5 text-xs text-slate-600" aria-live="polite">
                      <p>
                        Current product price:{" "}
                        <strong className="text-slate-800">
                          {selectedProduct.currency || selected?.currency}{" "}
                          {selectedProduct.discountPrice ?? selectedProduct.basePrice}
                        </strong>
                        {selectedProduct.discountPrice != null && (
                          <span className="text-slate-500">
                            {" "}· regular price {selectedProduct.currency || selected?.currency}{" "}
                            {selectedProduct.basePrice}
                          </span>
                        )}
                      </p>
                      <p>
                        Current stock quantity:{" "}
                        <strong className="text-slate-800">
                          {selectedProduct.stockQuantity.toLocaleString()}
                        </strong>
                      </p>
                    </div>
                  )}
                </div>
                <div className="w-28">
                  <label className="block text-xs font-medium mb-1 text-slate-500">
                    Price
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.01"
                    className={`${inputCls} w-full`}
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                  />
                </div>
                <div className="w-24">
                  <label className="block text-xs font-medium mb-1 text-slate-500">
                    Min qty
                  </label>
                  <input
                    type="number"
                    min={1}
                    className={`${inputCls} w-full`}
                    value={newMinQty}
                    onChange={(e) => setNewMinQty(e.target.value)}
                  />
                </div>
                <button
                  onClick={addItem}
                  disabled={adding}
                  className="mt-5 px-4 py-2 bg-[#31a69c] text-white rounded-lg text-sm font-medium disabled:opacity-50"
                >
                  {adding ? "Adding..." : "Add price"}
                </button>
              </div>

              {itemsLoading ? (
                <div className="p-4 space-y-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-10 bg-slate-100 rounded animate-pulse" />
                  ))}
                </div>
              ) : items.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-400">
                  No prices in this list yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                        <th className="px-4 py-3 text-left font-semibold">Product</th>
                        <th className="px-4 py-3 text-right font-semibold">Base</th>
                        <th className="px-4 py-3 text-right font-semibold">List price</th>
                        <th className="px-4 py-3 text-right font-semibold">Diff</th>
                        <th className="px-4 py-3 text-right font-semibold">Min qty</th>
                        <th className="px-4 py-3 text-right font-semibold w-24">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {items.map((i) => {
                        const isEditing = editing?.id === i.id;
                        return (
                          <tr key={i.id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3">
                              <div className="font-medium text-slate-800">
                                {i.product?.name ?? i.productId}
                              </div>
                              <div className="text-xs text-slate-400">
                                {i.product?.sku}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-right text-sm text-slate-500">
                              {i.product?.basePrice ?? "—"}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {isEditing ? (
                                <input
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  aria-label="Price"
                                  className={`${inputCls} w-24 text-right`}
                                  value={editing.price}
                                  onChange={(e) =>
                                    setEditing({ ...editing, price: e.target.value })
                                  }
                                />
                              ) : (
                                <span className="font-semibold text-slate-800">
                                  {i.price}
                                </span>
                              )}
                            </td>
                            <td className="px-4 py-3 text-right text-sm text-slate-500">
                              {discount(i)}
                            </td>
                            <td className="px-4 py-3 text-right">
                              {isEditing ? (
                                <input
                                  type="number"
                                  min={1}
                                  aria-label="Minimum quantity"
                                  className={`${inputCls} w-20 text-right`}
                                  value={editing.minQty}
                                  onChange={(e) =>
                                    setEditing({ ...editing, minQty: e.target.value })
                                  }
                                />
                              ) : (
                                <span className="text-sm text-slate-600">{i.minQty}+</span>
                              )}
                            </td>
                            <td className="px-4 py-3">
                              <div className="flex justify-end gap-1">
                                {isEditing ? (
                                  <>
                                    <button
                                      onClick={saveItem}
                                      className="px-2.5 py-1 text-xs rounded-lg bg-[#31a69c] text-white"
                                    >
                                      Save
                                    </button>
                                    <button
                                      onClick={() => setEditing(null)}
                                      className="px-2.5 py-1 text-xs rounded-lg border border-slate-200"
                                    >
                                      Cancel
                                    </button>
                                  </>
                                ) : (
                                  <>
                                    <button
                                      title="Edit"
                                      onClick={() =>
                                        setEditing({
                                          id: i.id,
                                          price: String(i.price),
                                          minQty: String(i.minQty),
                                        })
                                      }
                                      className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#31a69c]"
                                    >
                                      <Pencil className="w-4 h-4" />
                                    </button>
                                    <button
                                      title="Remove"
                                      onClick={() => removeItem(i)}
                                      className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-500"
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </>
                                )}

                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="border-t border-slate-100 p-4">
                <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h3 className="font-semibold text-slate-800">
                      Assigned customers
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Customers assigned to this list receive its prices.
                    </p>
                  </div>
                  <div className="flex w-full gap-2 sm:w-auto">
                    <select
                      value={newCustomer}
                      onChange={(event) => setNewCustomer(event.target.value)}
                      className={`${inputCls} min-w-0 flex-1 sm:w-64`}
                      aria-label="Select customer to assign"
                    >
                      <option value="">Select customer</option>
                      {availableCustomers.map((customer) => (
                        <option key={customer.id} value={customer.id}>
                          {customer.name} · {customer.email}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => void assignCustomer()}
                      disabled={!newCustomer || linkingCustomer}
                      className="shrink-0 rounded-lg bg-[#31a69c] px-3 py-2 text-sm font-medium text-white disabled:opacity-50"
                    >
                      {linkingCustomer ? "Adding..." : "Assign"}
                    </button>
                  </div>
                </div>
                {assignmentError && (
                  <div
                    role="alert"
                    className="mb-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
                  >
                    {assignmentError}
                  </div>
                )}
                {assignmentsLoading ? (
                  <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
                ) : assignments.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center text-sm text-slate-500">
                    No customers are assigned to this price list.
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-100 rounded-lg border border-slate-100">
                    {assignments.map((assignment) => (
                      <li
                        key={assignment.id}
                        className="flex items-center justify-between gap-3 px-3 py-2.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-medium text-slate-800">
                            {assignment.customer?.name ?? "Customer"}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {assignment.customer?.email ?? ""}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void unassignCustomer(assignment.customerId)
                          }
                          disabled={unlinkingCustomer === assignment.customerId}
                          className="shrink-0 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                        >
                          {unlinkingCustomer === assignment.customerId
                            ? "Removing..."
                            : "Remove"}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {form && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="p-5 border-b border-slate-100 font-semibold text-slate-800">
              {form.id ? "Edit price list" : "New price list"}
            </div>
            <div className="p-5 space-y-4">
              <div>
                <label className="block text-xs font-medium mb-1 text-slate-500">
                  Name
                </label>
                <input
                  className={`${inputCls} w-full`}
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Wholesale"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs font-medium mb-1 text-slate-500">
                  Currency
                </label>
                <select
                  className={`${inputCls} w-full`}
                  value={form.currency}
                  onChange={(e) => setForm({ ...form, currency: e.target.value })}
                  title="Currency"
                >
                  {CURRENCIES.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="p-5 border-t border-slate-100 flex justify-end gap-3">
              <button
                onClick={() => setForm(null)}
                disabled={saving}
                className="px-4 py-2 border rounded-lg"
              >
                Cancel
              </button>
              <button
                onClick={saveList}
                disabled={saving}
                className="px-5 py-2 bg-[#31a69c] text-white rounded-lg disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
