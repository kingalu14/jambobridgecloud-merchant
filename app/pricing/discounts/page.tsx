"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CirclePercent,
  Clock3,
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

type DiscountType = "PERCENTAGE" | "FIXED";
type Discount = {
  id: string;
  name: string;
  type: DiscountType;
  value: number;
  currency: string | null;
  code: string | null;
  startsAt: string | null;
  endsAt: string | null;
  minimumOrder: number | null;
  isActive: boolean;
};
type DiscountForm = {
  id?: string;
  name: string;
  type: DiscountType;
  value: string;
  currency: string;
  code: string;
  startsAt: string;
  endsAt: string;
  minimumOrder: string;
  isActive: boolean;
};

const currencies = ["KES", "USD", "EUR", "GBP", "UGX", "TZS", "NGN", "ZAR"];
const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20";

function errorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { message?: string | string[] } } }
    ).response;
    const message = response?.data?.message;
    if (message) return Array.isArray(message) ? message.join(", ") : message;
  }
  return error instanceof Error ? error.message : "Unable to complete the request.";
}

function dateInputValue(value: string | null) {
  return value ? new Date(value).toISOString().slice(0, 10) : "";
}

function datePayload(value: string, endOfDay = false) {
  if (!value) return null;
  return new Date(`${value}T${endOfDay ? "23:59:59.999" : "00:00:00.000"}Z`).toISOString();
}

function discountStatus(discount: Discount) {
  if (!discount.isActive) return "Inactive";
  const now = Date.now();
  if (discount.startsAt && new Date(discount.startsAt).getTime() > now) {
    return "Scheduled";
  }
  if (discount.endsAt && new Date(discount.endsAt).getTime() < now) {
    return "Expired";
  }
  return "Active";
}

function formatDate(value: string | null) {
  return value
    ? new Date(value).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "No end date";
}

export default function DiscountsPage() {
  const { t } = useLanguage();
  const [discounts, setDiscounts] = useState<Discount[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<DiscountForm | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadDiscounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch.get("/discounts", {
        withCredentials: true,
      });
      const data = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : [];
      setDiscounts(data);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadDiscounts();
  }, [loadDiscounts]);

  const filteredDiscounts = useMemo(() => {
    const query = search.trim().toLowerCase();
    return discounts.filter(
      (discount) =>
        discount.name.toLowerCase().includes(query) ||
        (discount.code ?? "").toLowerCase().includes(query),
    );
  }, [discounts, search]);

  const totals = useMemo(() => {
    return discounts.reduce(
      (result, discount) => {
        const status = discountStatus(discount);
        if (status === "Active") result.active += 1;
        if (status === "Scheduled") result.scheduled += 1;
        return result;
      },
      { active: 0, scheduled: 0 },
    );
  }, [discounts]);

  const openCreate = () => {
    setFormError(null);
    setForm({
      name: "",
      type: "PERCENTAGE",
      value: "",
      currency: "KES",
      code: "",
      startsAt: "",
      endsAt: "",
      minimumOrder: "",
      isActive: true,
    });
  };

  const openEdit = (discount: Discount) => {
    setFormError(null);
    setForm({
      id: discount.id,
      name: discount.name,
      type: discount.type,
      value: String(discount.value),
      currency: discount.currency ?? "KES",
      code: discount.code ?? "",
      startsAt: dateInputValue(discount.startsAt),
      endsAt: dateInputValue(discount.endsAt),
      minimumOrder:
        discount.minimumOrder === null ? "" : String(discount.minimumOrder),
      isActive: discount.isActive,
    });
  };

  const saveDiscount = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form) return;
    setFormError(null);

    const name = form.name.trim();
    const value = Number(form.value);
    const minimumOrder =
      form.minimumOrder.trim() === "" ? null : Number(form.minimumOrder);
    if (!name) {
      setFormError("Enter a name for this discount.");
      return;
    }
    if (
      !Number.isFinite(value) ||
      value <= 0 ||
      (form.type === "PERCENTAGE" && value > 100)
    ) {
      setFormError(
        form.type === "PERCENTAGE"
          ? "Percentage must be greater than 0 and no more than 100."
          : "Enter a fixed discount amount greater than 0.",
      );
      return;
    }
    if (
      minimumOrder !== null &&
      (!Number.isFinite(minimumOrder) || minimumOrder < 0)
    ) {
      setFormError("Minimum order must be 0 or greater.");
      return;
    }
    if (form.startsAt && form.endsAt && form.endsAt < form.startsAt) {
      setFormError("End date must be on or after the start date.");
      return;
    }

    const payload = {
      name,
      type: form.type,
      value,
      currency: form.type === "FIXED" ? form.currency : null,
      code: form.code.trim() || null,
      startsAt: datePayload(form.startsAt),
      endsAt: datePayload(form.endsAt, true),
      minimumOrder,
      isActive: form.isActive,
    };

    setSaving(true);
    try {
      if (form.id) {
        await apiFetch.patch(`/discounts/${form.id}`, payload, {
          withCredentials: true,
        });
      } else {
        await apiFetch.post("/discounts", payload, {
          withCredentials: true,
        });
      }
      setForm(null);
      await loadDiscounts();
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const deleteDiscount = async (discount: Discount) => {
    const confirmation = await Swal.fire({
      title: `Delete "${discount.name}"?`,
      text: "This discount will be permanently removed.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete discount",
      confirmButtonColor: "#dc2626",
    });
    if (!confirmation.isConfirmed) return;

    setDeletingId(discount.id);
    try {
      await apiFetch.delete(`/discounts/${discount.id}`, {
        withCredentials: true,
      });
      await loadDiscounts();
    } catch (deleteError) {
      await Swal.fire(
        "Could not delete discount",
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
          <h1 className="text-2xl font-semibold text-slate-800">{t("discountsTitle")}</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            {t("discountsDescription")}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void loadDiscounts()}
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
            {t("addDiscount")}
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
            onClick={() => void loadDiscounts()}
            className="shrink-0 font-medium underline"
          >
            Try again
          </button>
        </div>
      )}

      <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: t("totalDiscounts"), value: discounts.length, icon: Tag },
          { label: t("currentlyActive"), value: totals.active, icon: CirclePercent },
          { label: t("scheduled"), value: totals.scheduled, icon: Clock3 },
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
            <h2 className="font-medium text-slate-800">{t("discountDirectory")}</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Fixed discounts require a currency. Minimum order values use the
              order currency, and promo codes are unique within your company.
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
              placeholder="Search name or promo code..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
            />
          </label>
        </div>

        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="h-16 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : filteredDiscounts.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <CirclePercent className="mx-auto mb-3 text-slate-300" size={38} />
            <h3 className="font-medium text-slate-700">
              {search ? "No matching discounts" : "No discounts yet"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {search
                ? "Try another name or promo code."
                : "Create a discount to set up an offer for your customers."}
            </p>
            {!search && (
              <button
                type="button"
                onClick={openCreate}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278c83]"
              >
                <Plus size={16} />
                Create first discount
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-240 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Discount</th>
                  <th className="px-4 py-3 text-right font-medium">Offer</th>
                  <th className="px-4 py-3 font-medium">Schedule</th>
                  <th className="px-4 py-3 text-right font-medium">Min. order*</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredDiscounts.map((discount) => {
                  const status = discountStatus(discount);
                  return (
                    <tr key={discount.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-800">{discount.name}</p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          {discount.code ? `Code: ${discount.code}` : "No promo code"}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right font-semibold text-slate-800">
                        {discount.type === "PERCENTAGE"
                          ? `${discount.value}%`
                          : `${discount.currency} ${discount.value.toLocaleString()}`}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <p>{discount.startsAt ? formatDate(discount.startsAt) : "Starts now"}</p>
                        <p className="mt-0.5 text-xs text-slate-400">
                          through {formatDate(discount.endsAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-right text-slate-600">
                        {discount.minimumOrder === null
                          ? "—"
                          : discount.minimumOrder.toLocaleString()}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                            status === "Active"
                              ? "bg-emerald-50 text-emerald-700"
                              : status === "Scheduled"
                                ? "bg-blue-50 text-blue-700"
                                : status === "Expired"
                                  ? "bg-slate-100 text-slate-600"
                                  : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(discount)}
                            aria-label={`Edit ${discount.name}`}
                            className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                          >
                            <Pencil size={16} />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteDiscount(discount)}
                            disabled={deletingId === discount.id}
                            aria-label={`Delete ${discount.name}`}
                            className="rounded-md p-2 text-red-500 hover:bg-red-50 disabled:opacity-50"
                          >
                            <Trash2 size={16} />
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
      </section>

      {form && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setForm(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="discount-form-title"
            className="my-8 w-full max-w-2xl rounded-2xl bg-white shadow-xl"
          >
            <header className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 id="discount-form-title" className="text-lg font-semibold text-slate-800">
                  {form.id ? "Edit discount" : "Create discount"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Configure the offer value and when it should be available.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setForm(null)}
                aria-label="Close discount form"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </header>

            <form onSubmit={saveDiscount} className="space-y-5 px-6 py-5">
              {formError && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                  {formError}
                </div>
              )}

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Discount name
                  <input
                    required
                    maxLength={120}
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    placeholder="e.g. Summer promotion"
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Discount type
                  <select
                    value={form.type}
                    onChange={(event) =>
                      setForm({ ...form, type: event.target.value as DiscountType })
                    }
                    className={inputClass}
                  >
                    <option value="PERCENTAGE">Percentage off</option>
                    <option value="FIXED">Fixed amount off</option>
                  </select>
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  {form.type === "PERCENTAGE" ? "Percentage" : "Amount"}
                  <input
                    required
                    type="number"
                    min="0.01"
                    max={form.type === "PERCENTAGE" ? "100" : undefined}
                    step="0.01"
                    value={form.value}
                    onChange={(event) => setForm({ ...form, value: event.target.value })}
                    placeholder={form.type === "PERCENTAGE" ? "10" : "500"}
                    className={inputClass}
                  />
                </label>
                {form.type === "FIXED" && (
                  <label className="space-y-1.5 text-sm font-medium text-slate-700">
                    Currency
                    <select
                      required
                      value={form.currency}
                      onChange={(event) => setForm({ ...form, currency: event.target.value })}
                      className={inputClass}
                    >
                      {currencies.map((currency) => (
                        <option key={currency} value={currency}>{currency}</option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Promo code <span className="font-normal text-slate-400">Optional</span>
                  <input
                    maxLength={64}
                    value={form.code}
                    onChange={(event) => setForm({ ...form, code: event.target.value })}
                    placeholder="e.g. SAVE10"
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Minimum order value <span className="font-normal text-slate-400">Optional</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={form.minimumOrder}
                    onChange={(event) => setForm({ ...form, minimumOrder: event.target.value })}
                    placeholder="No minimum"
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Starts on <span className="font-normal text-slate-400">Optional</span>
                  <input
                    type="date"
                    value={form.startsAt}
                    onChange={(event) => setForm({ ...form, startsAt: event.target.value })}
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Ends on <span className="font-normal text-slate-400">Optional</span>
                  <input
                    type="date"
                    value={form.endsAt}
                    onChange={(event) => setForm({ ...form, endsAt: event.target.value })}
                    className={inputClass}
                  />
                </label>
              </div>

              <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#31a69c]"
                />
                <span>
                  <span className="block text-sm font-medium text-slate-800">Discount is active</span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    Turn off to pause this offer without deleting it.
                  </span>
                </span>
              </label>

              <footer className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  type="button"
                  onClick={() => setForm(null)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278c83] disabled:opacity-60"
                >
                  {saving ? "Saving..." : form.id ? "Save changes" : "Create discount"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
