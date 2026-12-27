"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { BookOpen, Pencil, Plus, Trash2 } from "lucide-react";
import Swal from "sweetalert2";
import { apiFetch } from "../api/client";
import { useLanguage } from "../i18n/LanguageProvider";

type Catalog = {
  id: string;
  name: string;
  productCount?: number;
  customerCount?: number;
};
type Customer = { id: string; name: string; email: string };
type CustomerAssignment = { id: string; customerId: string };
type CatalogProduct = { id: string; name: string; sku: string };
type Link = {
  id: string;
  productId: string;
  product?: {
    id: string;
    name: string;
    sku: string;
    status: string;
    basePrice: number;
    stockQuantity: number;
    media?: { path: string }[];
  };
};

const BASE_API_URL = process.env.NEXT_PUBLIC_BASE_API_URL;
const imgUrl = (p?: string) =>
  p ? `${BASE_API_URL}/uploads/${p.replace(/\\/g, "/").replace(/^\/+/, "")}` : "";
function errMsg(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { message?: string | string[] } } }
    ).response;
    const message = response?.data?.message;
    if (message) return Array.isArray(message) ? message.join(", ") : message;
  }
  return error instanceof Error ? error.message : "Error";
}

const inputCls =
  "border border-slate-200 bg-white px-3 py-2 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[#31a69c]/40 focus:border-[#31a69c]";

export default function CatalogsPage() {
  const { t } = useLanguage();
  const [catalogs, setCatalogs] = useState<Catalog[]>([]);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [links, setLinks] = useState<Link[]>([]);
  const [assignments, setAssignments] = useState<CustomerAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [linksLoading, setLinksLoading] = useState(false);
  const [assignmentsLoading, setAssignmentsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [assignmentError, setAssignmentError] = useState<string | null>(null);

  const [form, setForm] = useState<{ id?: string; name: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [pickerSearch, setPickerSearch] = useState("");
  const [busyProduct, setBusyProduct] = useState<string | null>(null);
  const [newCustomer, setNewCustomer] = useState("");
  const [linkingCustomer, setLinkingCustomer] = useState(false);
  const [unlinkingCustomer, setUnlinkingCustomer] = useState<string | null>(null);

  const selected = catalogs.find((c) => c.id === selectedId) || null;

  const loadCatalogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [c, p, customerResponse] = await Promise.all([
        apiFetch.get("/catalogs?skip=0&take=100", { withCredentials: true }),
        apiFetch.get("/products?skip=0&take=500", { withCredentials: true }),
        apiFetch.get("/customers?skip=0&take=500", { withCredentials: true }),
      ]);
      const data: Catalog[] = Array.isArray(c.data) ? c.data : c.data?.data ?? [];
      setCatalogs(data);
      setProducts(
        Array.isArray(p.data) ? p.data : Array.isArray(p.data?.data) ? p.data.data : [],
      );
      setCustomers(
        Array.isArray(customerResponse.data)
          ? customerResponse.data
          : customerResponse.data?.data ?? [],
      );
      setSelectedId((cur) =>
        cur && data.some((d) => d.id === cur) ? cur : (data[0]?.id ?? null),
      );
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadLinks = useCallback(async (id: string) => {
    setLinksLoading(true);
    try {
      const res = await apiFetch.get(`/catalogs/${id}/products?skip=0&take=500`, {
        withCredentials: true,
      });
      setLinks(Array.isArray(res.data) ? res.data : res.data?.data ?? []);
    } catch (e) {
      setLinks([]);
      setError(errMsg(e));
    } finally {
      setLinksLoading(false);
    }
  }, []);

  const loadAssignments = useCallback(async (id: string) => {
    setAssignmentsLoading(true);
    setAssignmentError(null);
    try {
      const response = await apiFetch.get(`/catalogs/${id}/customers?skip=0&take=500`, {
        withCredentials: true,
      });
      setAssignments(
        Array.isArray(response.data)
          ? response.data
          : response.data?.data ?? [],
      );
    } catch (loadError) {
      setAssignments([]);
      setAssignmentError(errMsg(loadError));
    } finally {
      setAssignmentsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCatalogs();
  }, [loadCatalogs]);

  useEffect(() => {
    if (selectedId) loadLinks(selectedId);
    else setLinks([]);
  }, [selectedId, loadLinks]);

  useEffect(() => {
    if (selectedId) loadAssignments(selectedId);
    else setAssignments([]);
  }, [selectedId, loadAssignments]);

  const refreshCounts = async () => {
    const c = await apiFetch.get("/catalogs?skip=0&take=100", {
      withCredentials: true,
    });
    setCatalogs(Array.isArray(c.data) ? c.data : c.data?.data ?? []);
  };

  const inCatalog = useMemo(() => new Set(links.map((l) => l.productId)), [links]);
  const assignedCustomerIds = useMemo(
    () => new Set(assignments.map((assignment) => assignment.customerId)),
    [assignments],
  );
  const availableCustomers = customers.filter(
    (customer) => !assignedCustomerIds.has(customer.id),
  );
  const pickerResults = useMemo(
    () =>
      products
        .filter(
          (p) =>
            !inCatalog.has(p.id) &&
            `${p.name} ${p.sku}`.toLowerCase().includes(pickerSearch.toLowerCase()),
        )
        .slice(0, 8),
    [products, inCatalog, pickerSearch],
  );

  const saveCatalog = async () => {
    if (!form) return;
    if (!form.name.trim()) {
      Swal.fire("Name required", "Give the catalog a name.", "warning");
      return;
    }
    setSaving(true);
    try {
      if (form.id) {
        await apiFetch.patch(
          `/catalogs/${form.id}`,
          { name: form.name },
          { withCredentials: true },
        );
      } else {
        const res = await apiFetch.post(
          "/catalogs",
          { name: form.name },
          { withCredentials: true },
        );
        setSelectedId(res.data.id);
      }
      setForm(null);
      await loadCatalogs();
    } catch (e) {
      Swal.fire("Could not save", errMsg(e), "error");
    } finally {
      setSaving(false);
    }
  };

  const deleteCatalog = async (c: Catalog) => {
    const ok = await Swal.fire({
      title: `Delete "${c.name}"?`,
      text: "Products stay, but they are removed from this catalog.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
    });
    if (!ok.isConfirmed) return;
    try {
      await apiFetch.delete(`/catalogs/${c.id}`, { withCredentials: true });
      await loadCatalogs();
    } catch (e) {
      Swal.fire("Could not delete", errMsg(e), "error");
    }
  };

  const addProduct = async (productId: string) => {
    if (!selected) return;
    setBusyProduct(productId);
    try {
      await apiFetch.post(
        `/catalogs/${selected.id}/products`,
        { productId },
        { withCredentials: true },
      );
      await Promise.all([loadLinks(selected.id), refreshCounts()]);
    } catch (e) {
      Swal.fire("Could not add product", errMsg(e), "error");
    } finally {
      setBusyProduct(null);
    }
  };

  const removeProduct = async (link: Link) => {
    if (!selected) return;
    try {
      await apiFetch.delete(`/catalogs/${selected.id}/products/${link.id}`, {
        withCredentials: true,
      });
      await Promise.all([loadLinks(selected.id), refreshCounts()]);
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
        `/catalogs/${selected.id}/customers`,
        { customerId: newCustomer },
        { withCredentials: true },
      );
      setNewCustomer("");
      await Promise.all([loadAssignments(selected.id), refreshCounts()]);
    } catch (assignError) {
      setAssignmentError(errMsg(assignError));
    } finally {
      setLinkingCustomer(false);
    }
  };

  const unassignCustomer = async (assignmentId: string) => {
    if (!selected) return;
    setUnlinkingCustomer(assignmentId);
    setAssignmentError(null);
    try {
      await apiFetch.delete(
        `/catalogs/${selected.id}/customers/${assignmentId}`,
        { withCredentials: true },
      );
      await Promise.all([loadAssignments(selected.id), refreshCounts()]);
    } catch (unassignError) {
      setAssignmentError(errMsg(unassignError));
    } finally {
      setUnlinkingCustomer(null);
    }
  };

  return (
    <main className="p-4 sm:p-8 max-w-6xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">{t("catalogs")}</h1>
          <p className="text-sm text-slate-500 mt-1">
            {t("catalogsDescription")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setForm({ name: "" })}
          className="flex items-center gap-2 bg-[#31a69c] text-white rounded-lg hover:bg-[#279086] transition font-semibold px-4 py-2.5 shadow-sm"
        >
          <Plus className="w-4 h-4" /> {t("newCatalog")}
        </button>
      </div>

      {error && (
        <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-600 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="h-64 bg-slate-100 rounded-xl animate-pulse" />
      ) : catalogs.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-100 shadow-sm py-16 text-center">
          <BookOpen className="w-10 h-10 mx-auto text-slate-300" />
          <p className="text-slate-700 font-medium mt-3">{t("noCatalogs")}</p>
          <p className="text-sm text-slate-400 mt-1">
            {t("createCatalogHelp")}
          </p>
        </div>
      ) : (
        <div className="grid lg:grid-cols-[260px_1fr] gap-6 items-start">
          <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
            <ul className="divide-y divide-slate-100">
              {catalogs.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(c.id)}
                    className={`w-full text-left px-4 py-3 flex items-center justify-between ${
                      c.id === selectedId
                        ? "bg-[#31a69c]/10 border-l-4 border-[#31a69c]"
                        : "hover:bg-slate-50 border-l-4 border-transparent"
                    }`}
                  >
                    <span className="font-medium text-slate-800 truncate">
                      {c.name}
                    </span>
                    <span className="text-xs text-slate-500 bg-slate-100 rounded-full px-2 py-0.5 ml-2">
                      {c.productCount ?? 0}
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
                    {links.length} product{links.length === 1 ? "" : "s"} ·{" "}
                    {selected.customerCount ?? 0} customer
                    {(selected.customerCount ?? 0) === 1 ? "" : "s"}
                  </p>
                </div>
                <div className="flex gap-1">
                  <button
                    title="Rename"
                    onClick={() => setForm({ id: selected.id, name: selected.name })}
                    className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#31a69c]"
                  >
                    <Pencil className="w-4 h-4" />
                  </button>
                  <button
                    title="Delete catalog"
                    onClick={() => deleteCatalog(selected)}
                    className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-500"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="p-4 border-b border-slate-100 bg-slate-50/60">
                <label className="block text-xs font-medium mb-1 text-slate-500">
                  Add products
                </label>
                <input
                  className={`${inputCls} w-full`}
                  placeholder="Search products by name or SKU"
                  value={pickerSearch}
                  onChange={(e) => setPickerSearch(e.target.value)}
                />
                <div className="mt-2 border border-slate-100 bg-white rounded-lg divide-y divide-slate-100 max-h-44 overflow-y-auto">
                  {pickerResults.length === 0 ? (
                    <div className="p-3 text-sm text-slate-400">
                      No products to add
                    </div>
                  ) : (
                    pickerResults.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        disabled={busyProduct === p.id}
                        onClick={() => addProduct(p.id)}
                        className="w-full flex justify-between items-center px-3 py-2 text-sm hover:bg-slate-50 text-left disabled:opacity-50"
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

              {linksLoading ? (
                <div className="p-4 space-y-2">
                  {Array.from({ length: 3 }).map((_, i) => (
                    <div key={i} className="h-12 bg-slate-100 rounded animate-pulse" />
                  ))}
                </div>
              ) : links.length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-400">
                  No products in this catalog yet.
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {links.map((l) => (
                    <li key={l.id} className="px-4 py-3 flex items-center gap-3">
                      {l.product?.media?.[0] ? (
                        <img
                          src={imgUrl(l.product.media[0].path)}
                          alt={l.product.name}
                          className="w-10 h-10 rounded-lg object-cover border border-slate-100"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-slate-100" />
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-slate-800 truncate">
                          {l.product?.name ?? l.productId}
                        </div>
                        <div className="text-xs text-slate-400">
                          {l.product?.sku} · {l.product?.stockQuantity ?? 0} in stock
                        </div>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          l.product?.status === "PUBLISHED"
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-amber-50 text-amber-600"
                        }`}
                      >
                        {l.product?.status}
                      </span>
                      <span className="w-20 text-right font-semibold text-sm text-slate-800">
                        {l.product?.basePrice}
                      </span>
                      <button
                        title="Remove from catalog"
                        onClick={() => removeProduct(l)}
                        className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-500"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}

              <section className="border-t border-slate-100 p-4">
                <h3 className="font-semibold text-slate-800">Buyer access</h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Assigned buyers must have a marketplace account with the same
                  email as the merchant customer. For this merchant, they will
                  see products in their assigned catalogs only.
                </p>
                {assignmentError && (
                  <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
                    {assignmentError}
                  </p>
                )}
                <div className="mt-3 flex flex-wrap gap-2">
                  <select
                    className={`${inputCls} min-w-0 flex-1`}
                    aria-label="Select a customer to assign to this catalog"
                    value={newCustomer}
                    onChange={(event) => setNewCustomer(event.target.value)}
                    disabled={availableCustomers.length === 0 || linkingCustomer}
                  >
                    <option value="">Select a merchant customer</option>
                    {availableCustomers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name} ({customer.email})
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void assignCustomer()}
                    disabled={!newCustomer || linkingCustomer}
                    className="rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    {linkingCustomer ? "Assigning..." : "Assign"}
                  </button>
                </div>
                {availableCustomers.length === 0 && customers.length === 0 && (
                  <p className="mt-2 text-sm text-slate-500">
                    Add customers in Customers before assigning catalog access.
                  </p>
                )}
                {assignmentsLoading ? (
                  <p className="mt-4 text-sm text-slate-500">Loading assigned buyers...</p>
                ) : assignments.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">
                    No customers are assigned to this catalog.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-slate-100 rounded-lg border border-slate-100">
                    {assignments.map((assignment) => {
                      const customer = customers.find(
                        (item) => item.id === assignment.customerId,
                      );
                      return (
                        <li
                          key={assignment.id}
                          className="flex items-center justify-between gap-3 px-3 py-2"
                        >
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium text-slate-700">
                              {customer?.name ?? "Merchant customer"}
                            </span>
                            <span className="block truncate text-xs text-slate-500">
                              {customer?.email ?? "Customer record unavailable"}
                            </span>
                          </span>
                          <button
                            type="button"
                            title="Remove buyer access"
                            aria-label={`Remove ${
                              customer?.name ?? "customer"
                            } from this catalog`}
                            disabled={unlinkingCustomer === assignment.id}
                            onClick={() => void unassignCustomer(assignment.id)}
                            className="shrink-0 rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          )}
        </div>
      )}

      {form && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
            <div className="p-5 border-b border-slate-100 font-semibold text-slate-800">
              {form.id ? "Rename catalog" : "New catalog"}
            </div>
            <div className="p-5">
              <label className="block text-xs font-medium mb-1 text-slate-500">
                Name
              </label>
              <input
                className={`${inputCls} w-full`}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                onKeyDown={(e) => e.key === "Enter" && saveCatalog()}
                placeholder="e.g. Summer Collection"
                autoFocus
              />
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
                onClick={saveCatalog}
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
