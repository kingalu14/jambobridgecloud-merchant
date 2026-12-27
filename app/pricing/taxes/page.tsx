"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  CircleDollarSign,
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

type TaxRate = {
  id: string;
  name: string;
  rate: number;
  code: string | null;
  isInclusive: boolean;
  isActive: boolean;
  _count?: { products: number };
};
type TaxRateForm = {
  id?: string;
  name: string;
  rate: string;
  code: string;
  isInclusive: boolean;
  isActive: boolean;
};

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

export default function TaxesPage() {
  const { t } = useLanguage();
  const [taxRates, setTaxRates] = useState<TaxRate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [form, setForm] = useState<TaxRateForm | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadTaxRates = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch.get("/tax-rates", {
        withCredentials: true,
      });
      const data = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : [];
      setTaxRates(data);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTaxRates();
  }, [loadTaxRates]);

  const filteredTaxRates = useMemo(() => {
    const query = search.trim().toLowerCase();
    return taxRates.filter(
      (taxRate) =>
        taxRate.name.toLowerCase().includes(query) ||
        (taxRate.code ?? "").toLowerCase().includes(query),
    );
  }, [taxRates, search]);

  const activeCount = taxRates.filter((taxRate) => taxRate.isActive).length;
  const assignedProductCount = taxRates.reduce(
    (total, taxRate) => total + (taxRate._count?.products ?? 0),
    0,
  );

  const openCreate = () => {
    setFormError(null);
    setForm({
      name: "",
      rate: "",
      code: "",
      isInclusive: false,
      isActive: true,
    });
  };

  const openEdit = (taxRate: TaxRate) => {
    setFormError(null);
    setForm({
      id: taxRate.id,
      name: taxRate.name,
      rate: String(taxRate.rate),
      code: taxRate.code ?? "",
      isInclusive: taxRate.isInclusive,
      isActive: taxRate.isActive,
    });
  };

  const saveTaxRate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form) return;
    setFormError(null);
    const name = form.name.trim();
    const rate = Number(form.rate);
    if (!name) {
      setFormError("Enter a name for this tax rate.");
      return;
    }
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      setFormError("Tax rate must be between 0 and 100.");
      return;
    }

    const payload = {
      name,
      rate,
      code: form.code.trim() || null,
      isInclusive: form.isInclusive,
      isActive: form.isActive,
    };
    setSaving(true);
    try {
      if (form.id) {
        await apiFetch.patch(`/tax-rates/${form.id}`, payload, {
          withCredentials: true,
        });
      } else {
        await apiFetch.post("/tax-rates", payload, {
          withCredentials: true,
        });
      }
      setForm(null);
      await loadTaxRates();
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const deleteTaxRate = async (taxRate: TaxRate) => {
    const assignedProducts = taxRate._count?.products ?? 0;
    if (assignedProducts > 0) {
      await Swal.fire({
        title: "Tax rate is assigned",
        text: `This tax rate is assigned to ${assignedProducts} product(s). Remove those assignments before deleting it.`,
        icon: "info",
      });
      return;
    }
    const confirmation = await Swal.fire({
      title: `Delete "${taxRate.name}"?`,
      text: "This tax rate will be permanently removed.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete tax rate",
      confirmButtonColor: "#dc2626",
    });
    if (!confirmation.isConfirmed) return;

    setDeletingId(taxRate.id);
    try {
      await apiFetch.delete(`/tax-rates/${taxRate.id}`, {
        withCredentials: true,
      });
      await loadTaxRates();
    } catch (deleteError) {
      await Swal.fire(
        "Could not delete tax rate",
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
          <h1 className="text-2xl font-semibold text-slate-800">{t("taxesTitle")}</h1>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            {t("taxesDescription")}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void loadTaxRates()}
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
            {t("addTaxRate")}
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
            onClick={() => void loadTaxRates()}
            className="shrink-0 font-medium underline"
          >
            Try again
          </button>
        </div>
      )}

      <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: t("taxRates"), value: taxRates.length, icon: Tag },
          { label: t("activeRates"), value: activeCount, icon: CheckCircle2 },
          { label: t("productsUsingTax"), value: assignedProductCount, icon: CircleDollarSign },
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
            <h2 className="font-medium text-slate-800">{t("taxRateDirectory")}</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Rates are percentages. Assign a rate from a product&apos;s pricing
              section. Codes are optional and unique within your company.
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
              placeholder="Search name or tax code..."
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
        ) : filteredTaxRates.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <CircleDollarSign className="mx-auto mb-3 text-slate-300" size={38} />
            <h3 className="font-medium text-slate-700">
              {search ? "No matching tax rates" : "No tax rates yet"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {search
                ? "Try another name or code."
                : "Create a tax rate to define how tax should be represented in pricing."}
            </p>
            {!search && (
              <button
                type="button"
                onClick={openCreate}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278c83]"
              >
                <Plus size={16} />
                Create first tax rate
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-160 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Tax name</th>
                  <th className="px-4 py-3 text-right font-medium">Rate</th>
                  <th className="px-4 py-3 font-medium">Tax code</th>
                  <th className="px-4 py-3 font-medium">Price treatment</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTaxRates.map((taxRate) => (
                  <tr key={taxRate.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {taxRate.name}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-800">
                      {taxRate.rate}%
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {taxRate.code ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {taxRate.isInclusive ? "Included in price" : "Added to price"}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-medium ${
                          taxRate.isActive
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {taxRate.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(taxRate)}
                          aria-label={`Edit ${taxRate.name}`}
                          className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                        >
                          <Pencil size={16} />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteTaxRate(taxRate)}
                          disabled={deletingId === taxRate.id}
                          aria-label={`Delete ${taxRate.name}`}
                          className="rounded-md p-2 text-red-500 hover:bg-red-50 disabled:opacity-50"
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
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setForm(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="tax-rate-form-title"
            className="my-8 w-full max-w-xl rounded-2xl bg-white shadow-xl"
          >
            <header className="flex items-start justify-between border-b border-slate-100 px-6 py-5">
              <div>
                <h2 id="tax-rate-form-title" className="text-lg font-semibold text-slate-800">
                  {form.id ? "Edit tax rate" : "Create tax rate"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Set the percentage and how prices should treat this tax.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setForm(null)}
                aria-label="Close tax rate form"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </header>

            <form onSubmit={saveTaxRate} className="space-y-5 px-6 py-5">
              {formError && (
                <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
                  {formError}
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Tax name
                  <input
                    required
                    maxLength={120}
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    placeholder="e.g. Standard VAT"
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700">
                  Rate (%)
                  <input
                    required
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={form.rate}
                    onChange={(event) => setForm({ ...form, rate: event.target.value })}
                    placeholder="16"
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-slate-700 sm:col-span-2">
                  Tax code <span className="font-normal text-slate-400">Optional</span>
                  <input
                    maxLength={64}
                    value={form.code}
                    onChange={(event) => setForm({ ...form, code: event.target.value })}
                    placeholder="e.g. VAT16"
                    className={inputClass}
                  />
                </label>
              </div>
              <div className="space-y-3">
                <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3">
                  <input
                    type="checkbox"
                    checked={form.isInclusive}
                    onChange={(event) => setForm({ ...form, isInclusive: event.target.checked })}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#31a69c]"
                  />
                  <span>
                    <span className="block text-sm font-medium text-slate-800">Tax is included in prices</span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      Clear this to treat tax as an amount added to the listed price.
                    </span>
                  </span>
                </label>
                <label className="flex items-start gap-3 rounded-lg border border-slate-200 p-3">
                  <input
                    type="checkbox"
                    checked={form.isActive}
                    onChange={(event) => setForm({ ...form, isActive: event.target.checked })}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-[#31a69c]"
                  />
                  <span>
                    <span className="block text-sm font-medium text-slate-800">Tax rate is active</span>
                    <span className="mt-0.5 block text-xs text-slate-500">
                      Turn off to keep this rate in the directory without using it.
                    </span>
                  </span>
                </label>
              </div>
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
                  {saving ? "Saving..." : form.id ? "Save changes" : "Create tax rate"}
                </button>
              </footer>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
