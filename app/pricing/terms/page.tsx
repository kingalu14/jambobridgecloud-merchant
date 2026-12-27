"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Pencil,
  Plus,
  RefreshCw,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import Swal from "sweetalert2";
import { apiFetch } from "../../api/client";
import { useLanguage } from "../../i18n/LanguageProvider";

type PaymentTerm = {
  id: string;
  name: string;
  netDays: number;
  discountPercent: number | null;
  discountDays: number | null;
  _count?: { customers: number; orders: number };
};

type TermForm = {
  id?: string;
  name: string;
  netDays: string;
  discountPercent: string;
  discountDays: string;
};

function errorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { message?: string | string[] } } }
    ).response;
    const message = response?.data?.message;
    if (message) return Array.isArray(message) ? message.join(", ") : message;
  }
  return error instanceof Error
    ? error.message
    : "Unable to complete the request.";
}

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20";

export default function PaymentTermsPage() {
  const { t } = useLanguage();
  const [terms, setTerms] = useState<PaymentTerm[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<TermForm | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadTerms = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch.get("/payment-terms?skip=0&take=100", {
        withCredentials: true,
      });
      const data: PaymentTerm[] = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : [];
      setTerms(data);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTerms();
  }, [loadTerms]);

  const visibleTerms = useMemo(() => {
    const term = search.trim().toLowerCase();
    return terms.filter((paymentTerm) =>
      paymentTerm.name.toLowerCase().includes(term),
    );
  }, [terms, search]);

  const totals = useMemo(
    () =>
      terms.reduce(
        (sum, term) => ({
          customers: sum.customers + (term._count?.customers ?? 0),
          orders: sum.orders + (term._count?.orders ?? 0),
        }),
        { customers: 0, orders: 0 },
      ),
    [terms],
  );

  const openCreate = () => {
    setFormError(null);
    setForm({
      name: "",
      netDays: "30",
      discountPercent: "",
      discountDays: "",
    });
  };

  const openEdit = (term: PaymentTerm) => {
    setFormError(null);
    setForm({
      id: term.id,
      name: term.name,
      netDays: String(term.netDays),
      discountPercent:
        term.discountPercent === null ? "" : String(term.discountPercent),
      discountDays: term.discountDays === null ? "" : String(term.discountDays),
    });
  };

  const saveTerm = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form) return;
    setFormError(null);
    const name = form.name.trim();
    const netDays = Number(form.netDays);
    const discountPercent =
      form.discountPercent.trim() === "" ? null : Number(form.discountPercent);
    const discountDays =
      form.discountDays.trim() === "" ? null : Number(form.discountDays);

    if (!name) {
      setFormError("Enter a name for this payment term.");
      return;
    }
    if (!Number.isInteger(netDays) || netDays < 1) {
      setFormError("Net days must be a whole number of at least 1.");
      return;
    }
    if (
      (discountPercent === null) !== (discountDays === null) ||
      (discountPercent !== null &&
        (!Number.isFinite(discountPercent) ||
          discountPercent <= 0 ||
          discountPercent > 100))
    ) {
      setFormError(
        "To offer an early payment discount, enter both a percentage (up to 100) and the number of days.",
      );
      return;
    }
    if (
      discountDays !== null &&
      (!Number.isInteger(discountDays) ||
        discountDays < 1 ||
        discountDays >= netDays)
    ) {
      setFormError(
        "Discount days must be a whole number below the net due days.",
      );
      return;
    }

    setSaving(true);
    const payload = { name, netDays, discountPercent, discountDays };
    try {
      if (form.id) {
        await apiFetch.patch(`/payment-terms/${form.id}`, payload, {
          withCredentials: true,
        });
      } else {
        await apiFetch.post("/payment-terms", payload, {
          withCredentials: true,
        });
      }
      setForm(null);
      await loadTerms();
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const deleteTerm = async (term: PaymentTerm) => {
    const customerCount = term._count?.customers ?? 0;
    const orderCount = term._count?.orders ?? 0;
    if (customerCount || orderCount) {
      await Swal.fire({
        title: "Payment term is in use",
        text: `It is assigned to ${customerCount} customer(s) and ${orderCount} order(s). Remove those assignments before deleting this term.`,
        icon: "info",
      });
      return;
    }

    const confirmation = await Swal.fire({
      title: `Delete "${term.name}"?`,
      text: "This payment term will be permanently deleted.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete term",
      confirmButtonColor: "#dc2626",
    });
    if (!confirmation.isConfirmed) return;

    setDeletingId(term.id);
    try {
      await apiFetch.delete(`/payment-terms/${term.id}`, {
        withCredentials: true,
      });
      await loadTerms();
    } catch (deleteError) {
      await Swal.fire(
        "Could not delete payment term",
        errorMessage(deleteError),
        "error",
      );
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="mx-auto max-w-7xl p-5 md:p-8">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 text-sm font-medium text-[#31a69c]">Pricing</p>
          <h1 className="text-2xl font-semibold text-slate-800">
            {t("paymentTerms")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("paymentTermsDescription")}
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href="/pricing/schedules"
            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50"
          >
            Payment schedules
          </Link>
          <button
            type="button"
            onClick={() => void loadTerms()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#278c83]"
          >
            <Plus size={16} />
            {t("addPaymentTerm")}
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
            onClick={() => void loadTerms()}
            className="shrink-0 font-medium underline"
          >
            Try again
          </button>
        </div>
      )}

      <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: t("paymentTerms"), value: terms.length, icon: Tag },
          {
            label: t("customerAssignments"),
            value: totals.customers,
            icon: CalendarDays,
          },
          {
            label: t("ordersUsingTerms"),
            value: totals.orders,
            icon: CalendarDays,
          },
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
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-medium text-slate-800">
              {t("termsDirectory")}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Deletion is disabled for terms currently assigned to customers or
              orders.
            </p>
          </div>
          <label className="relative block w-full sm:w-72">
            <Tag
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search payment terms..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
            />
          </label>
        </div>

        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-16 animate-pulse rounded-lg bg-slate-100"
              />
            ))}
          </div>
        ) : visibleTerms.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <CalendarDays className="mx-auto mb-3 text-slate-300" size={38} />
            <h3 className="font-medium text-slate-700">
              {search ? "No matching payment terms" : "No payment terms yet"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {search
                ? "Try another search."
                : "Create payment terms such as Net 30 or an early payment discount."}
            </p>
            {!search && (
              <button
                type="button"
                onClick={openCreate}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278c83]"
              >
                <Plus size={16} />
                Create first term
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-180 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Term</th>
                  <th className="px-4 py-3 text-right font-medium">Due</th>
                  <th className="px-4 py-3 text-right font-medium">
                    Early discount
                  </th>
                  <th className="px-4 py-3 text-right font-medium">
                    Customers
                  </th>
                  <th className="px-4 py-3 text-right font-medium">Orders</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleTerms.map((term) => (
                  <tr key={term.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{term.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {term.discountPercent && term.discountDays
                          ? `${term.discountPercent}% discount if paid within ${term.discountDays} days`
                          : "Standard payment schedule"}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-slate-700">
                      Net {term.netDays}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {term.discountPercent && term.discountDays
                        ? `${term.discountPercent}% / ${term.discountDays} days`
                        : "—"}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {term._count?.customers ?? 0}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {term._count?.orders ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(term)}
                          aria-label={`Edit ${term.name}`}
                          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-[#31a69c]"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteTerm(term)}
                          disabled={
                            deletingId === term.id ||
                            (term._count?.customers ?? 0) > 0 ||
                            (term._count?.orders ?? 0) > 0
                          }
                          aria-label={`Delete ${term.name}`}
                          title={
                            (term._count?.customers ?? 0) ||
                            (term._count?.orders ?? 0)
                              ? "Remove customer/order assignments before deleting"
                              : "Delete payment term"
                          }
                          className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {form && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) setForm(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="payment-term-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 shadow-xl"
          >
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2
                  id="payment-term-title"
                  className="text-lg font-semibold text-slate-800"
                >
                  {form.id ? "Edit payment term" : "Create payment term"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Configure when invoices are due and optional early payment
                  incentives.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setForm(null)}
                disabled={saving}
                aria-label="Close dialog"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </div>
            <form
              onSubmit={(event) => void saveTerm(event)}
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="payment-term-name"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Name
                </label>
                <input
                  id="payment-term-name"
                  autoFocus
                  maxLength={120}
                  value={form.name}
                  onChange={(event) =>
                    setForm({ ...form, name: event.target.value })
                  }
                  placeholder="e.g. Net 30"
                  className={inputClass}
                />
              </div>
              <div>
                <label
                  htmlFor="payment-term-net-days"
                  className="mb-1.5 block text-sm font-medium text-slate-700"
                >
                  Invoice due after
                </label>
                <div className="flex items-center gap-3">
                  <input
                    id="payment-term-net-days"
                    type="number"
                    min={1}
                    step={1}
                    value={form.netDays}
                    onChange={(event) =>
                      setForm({ ...form, netDays: event.target.value })
                    }
                    className={`${inputClass} max-w-36`}
                  />
                  <span className="text-sm text-slate-500">
                    days (Net days)
                  </span>
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 p-4">
                <h3 className="text-sm font-medium text-slate-800">
                  Early payment discount
                </h3>
                <p className="mt-1 text-xs text-slate-500">
                  Optional. Leave both fields blank if no discount applies.
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="payment-term-discount"
                      className="mb-1.5 block text-xs font-medium text-slate-600"
                    >
                      Discount percent
                    </label>
                    <div className="relative">
                      <input
                        id="payment-term-discount"
                        type="number"
                        min={0.01}
                        max={100}
                        step="0.01"
                        value={form.discountPercent}
                        onChange={(event) =>
                          setForm({
                            ...form,
                            discountPercent: event.target.value,
                          })
                        }
                        placeholder="e.g. 2"
                        className={`${inputClass} pr-9`}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-slate-400">
                        %
                      </span>
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor="payment-term-discount-days"
                      className="mb-1.5 block text-xs font-medium text-slate-600"
                    >
                      Pay within
                    </label>
                    <div className="relative">
                      <input
                        id="payment-term-discount-days"
                        type="number"
                        min={1}
                        step={1}
                        value={form.discountDays}
                        onChange={(event) =>
                          setForm({ ...form, discountDays: event.target.value })
                        }
                        placeholder="e.g. 10"
                        className={`${inputClass} pr-14`}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">
                        days
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              {formError && (
                <p role="alert" className="text-sm text-red-600">
                  {formError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setForm(null)}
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
                  {saving
                    ? "Saving..."
                    : form.id
                      ? "Save changes"
                      : "Create term"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
