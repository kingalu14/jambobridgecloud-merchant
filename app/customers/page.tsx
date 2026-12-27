"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Building2, Plus, RefreshCw, Search, UserRound, Users, X } from "lucide-react";
import { apiFetch } from "../api/client";
import { useLanguage } from "../i18n/LanguageProvider";

type CustomerType = "ORGANIZATION" | "PERSON";
type PaymentTerm = { id: string; name: string; netDays: number };
type Customer = {
  id: string;
  customer_uuid: string;
  name: string;
  email: string;
  type: CustomerType;
  paymentTermId?: string | null;
  paymentTerm?: PaymentTerm | null;
  _count?: { orders: number; addresses: number; groups: number };
};
type TypeFilter = "ALL" | CustomerType;

const PAGE_SIZE = 100;

function errorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: string } } })
      .response;
    if (response?.data?.message) return response.data.message;
  }
  return error instanceof Error ? error.message : "Unable to complete the request.";
}

export default function CustomersPage() {
  const { t } = useLanguage();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [paymentTerms, setPaymentTerms] = useState<PaymentTerm[]>([]);
  const customersRef = useRef<Customer[]>([]);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("ALL");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [updatingTermCustomerId, setUpdatingTermCustomerId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState({
    name: "",
    email: "",
    taxId: "",
    vatNumber: "",
    type: "ORGANIZATION" as CustomerType,
  });

  const loadCustomers = useCallback(async (append = false) => {
    const skip = append ? customersRef.current.length : 0;
    if (append) setLoadingMore(true);
    else {
      setLoading(true);
      setError(null);
    }
    try {
      const response = await apiFetch.get(
        `/customers?skip=${skip}&take=${PAGE_SIZE}`,
        { withCredentials: true },
      );
      const batch: Customer[] = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : [];
      setCustomers((current) => {
        const next = append ? [...current, ...batch] : batch;
        customersRef.current = next;
        return next;
      });
      setHasMore(batch.length === PAGE_SIZE);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  useEffect(() => {
    void apiFetch
      .get("/payment-terms?skip=0&take=100", { withCredentials: true })
      .then((response) => {
        const data: PaymentTerm[] = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.data)
            ? response.data.data
            : [];
        setPaymentTerms(data);
      })
      .catch((loadError: unknown) => setError(errorMessage(loadError)));
  }, []);

  const updateCustomerPaymentTerm = async (
    customerId: string,
    paymentTermId: string | null,
  ) => {
    setUpdatingTermCustomerId(customerId);
    setError(null);
    try {
      const response = await apiFetch.patch(
        `/customers/${encodeURIComponent(customerId)}/payment-term`,
        { paymentTermId },
        { withCredentials: true },
      );
      const updated = response.data as Customer;
      setCustomers((current) =>
        current.map((customer) => customer.id === customerId ? updated : customer),
      );
      customersRef.current = customersRef.current.map((customer) =>
        customer.id === customerId ? updated : customer,
      );
    } catch (updateError) {
      setError(errorMessage(updateError));
    } finally {
      setUpdatingTermCustomerId(null);
    }
  };

  const visibleCustomers = useMemo(() => {
    const term = search.trim().toLowerCase();
    return customers.filter((customer) => {
      if (typeFilter !== "ALL" && customer.type !== typeFilter) return false;
      if (!term) return true;
      return [customer.name, customer.email, customer.customer_uuid]
        .some((value) => value.toLowerCase().includes(term));
    });
  }, [customers, search, typeFilter]);

  const organizations = customers.filter(
    (customer) => customer.type === "ORGANIZATION",
  ).length;
  const people = customers.length - organizations;
  const orderCount = customers.reduce(
    (sum, customer) => sum + (customer._count?.orders ?? 0),
    0,
  );

  const createCustomer = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const name = form.name.trim();
    const email = form.email.trim();
    if (!name || !email) {
      setFormError("Enter both a customer name and email address.");
      return;
    }
    setSaving(true);
    try {
      await apiFetch.post(
        "/customers",
        {
          name,
          email,
          type: form.type,
          taxId: form.taxId.trim() || undefined,
          vatNumber: form.vatNumber.trim() || undefined,
        },
        { withCredentials: true },
      );
      setForm({
        name: "",
        email: "",
        taxId: "",
        vatNumber: "",
        type: "ORGANIZATION",
      });
      setShowCreate(false);
      await loadCustomers();
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl p-5 md:p-8">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 text-sm font-medium text-[#31a69c]">{t("relationships")}</p>
          <h1 className="text-2xl font-semibold text-slate-800">{t("customers")}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("customersDescription")}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void loadCustomers()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            {t("refresh")}
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setShowCreate(true);
            }}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#278c83]"
          >
            <Plus size={16} />
            {t("addCustomer")}
          </button>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-center justify-between gap-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            className="shrink-0 font-medium underline"
            onClick={() => void loadCustomers()}
          >
            Try again
          </button>
        </div>
      )}

      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Customers loaded", value: customers.length, icon: Users },
          { label: "Organizations", value: organizations, icon: Building2 },
          { label: "People", value: people, icon: UserRound },
          { label: "Orders across customers", value: orderCount, icon: RefreshCw },
        ].map(({ label, value, icon: Icon }) => (
          <div
            key={label}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">{label}</p>
              <Icon size={17} className="text-slate-400" />
            </div>
            {loading ? (
              <div className="mt-2 h-7 w-16 animate-pulse rounded bg-slate-100" />
            ) : (
              <p className="mt-1 text-2xl font-semibold text-slate-800">
                {value.toLocaleString()}
              </p>
            )}
          </div>
        ))}
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-medium text-slate-800">Customer directory</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Summary figures reflect the customers currently loaded.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="flex rounded-lg border border-slate-200 p-1">
              {(["ALL", "ORGANIZATION", "PERSON"] as TypeFilter[]).map((filter) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setTypeFilter(filter)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                    typeFilter === filter
                      ? "bg-[#31a69c]/10 text-[#247d76]"
                      : "text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  {filter === "ALL" ? "All" : filter === "PERSON" ? "People" : "Organizations"}
                </button>
              ))}
            </div>
            <label className="relative block w-full sm:w-64">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search name or email..."
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
              />
            </label>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3, 4].map((item) => (
              <div key={item} className="h-14 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : visibleCustomers.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Users className="mx-auto mb-3 text-slate-300" size={38} />
            <h3 className="font-medium text-slate-700">
              {search || typeFilter !== "ALL" ? "No matching customers" : "No customers yet"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {search || typeFilter !== "ALL"
                ? "Try changing your search or customer type filter."
                : "Add your first customer to start building your directory."}
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-190 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Customer</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">Payment terms</th>
                    <th className="px-4 py-3 text-right font-medium">Orders</th>
                    <th className="px-4 py-3 text-right font-medium">Addresses</th>
                    <th className="px-4 py-3 text-right font-medium">Groups</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleCustomers.map((customer) => (
                    <tr key={customer.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-4">
                        <div className="font-medium text-slate-800">{customer.name}</div>
                        <div className="mt-0.5 text-xs text-slate-500">{customer.email}</div>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          customer.type === "ORGANIZATION"
                            ? "bg-indigo-50 text-indigo-700"
                            : "bg-violet-50 text-violet-700"
                        }`}>
                          {customer.type === "ORGANIZATION" ? "Organization" : "Person"}
                        </span>
                      </td>
                      <td className="px-4 py-4 text-slate-600">
                        <select
                          aria-label={`Payment term for ${customer.name}`}
                          value={customer.paymentTermId ?? ""}
                          disabled={updatingTermCustomerId === customer.id}
                          onChange={(event) =>
                            void updateCustomerPaymentTerm(
                              customer.id,
                              event.target.value || null,
                            )
                          }
                          className="max-w-56 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 disabled:opacity-60"
                        >
                          <option value="">Use group default / no term</option>
                          {paymentTerms.map((term) => (
                            <option key={term.id} value={term.id}>
                              {term.name} · Net {term.netDays}
                            </option>
                          ))}
                        </select>
                        <p className="mt-1 text-[11px] text-slate-400">
                          {customer.paymentTerm
                            ? "Customer-specific override"
                            : "Inherits a group term when assigned"}
                        </p>
                      </td>
                      <td className="px-4 py-4 text-right text-slate-700">
                        {customer._count?.orders ?? 0}
                      </td>
                      <td className="px-4 py-4 text-right text-slate-700">
                        {customer._count?.addresses ?? 0}
                      </td>
                      <td className="px-4 py-4 text-right text-slate-700">
                        {customer._count?.groups ?? 0}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {hasMore && (
              <div className="border-t border-slate-100 p-4 text-center">
                <button
                  type="button"
                  onClick={() => void loadCustomers(true)}
                  disabled={loadingMore}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  {loadingMore ? "Loading..." : "Load more customers"}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setShowCreate(false);
          }}
        >
          <form
            onSubmit={createCustomer}
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-customer-title"
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
          >
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 id="create-customer-title" className="text-lg font-semibold text-slate-800">
                  Add customer
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Create a customer account for your company.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                disabled={saving}
                aria-label="Close"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>
            {formError && (
              <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
                {formError}
              </div>
            )}
            <label className="mb-4 block text-sm font-medium text-slate-700">
              Customer name
              <input
                required
                value={form.name}
                onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                placeholder="Company or person name"
              />
            </label>
            <label className="mb-4 block text-sm font-medium text-slate-700">
              Email address
              <input
                required
                type="email"
                value={form.email}
                onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                placeholder="name@example.com"
              />
            </label>
            <div className="mb-4 grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                TIN <span className="font-normal text-slate-400">(optional)</span>
                <input
                  value={form.taxId}
                  onChange={(event) =>
                    setForm((current) => ({ ...current, taxId: event.target.value }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                VAT registration number{" "}
                <span className="font-normal text-slate-400">(optional)</span>
                <input
                  value={form.vatNumber}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      vatNumber: event.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                />
              </label>
            </div>
            <label className="block text-sm font-medium text-slate-700">
              Customer type
              <select
                value={form.type}
                onChange={(event) => setForm((current) => ({ ...current, type: event.target.value as CustomerType }))}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
              >
                <option value="ORGANIZATION">Organization</option>
                <option value="PERSON">Person</option>
              </select>
            </label>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                disabled={saving}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278c83] disabled:opacity-60"
              >
                {saving ? "Creating..." : "Create customer"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
