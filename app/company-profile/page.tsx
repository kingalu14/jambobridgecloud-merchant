"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { Building2, ImagePlus, Save } from "lucide-react";
import Swal from "sweetalert2";
import { apiFetch } from "../api/client";
import { getMediaUrl } from "../api/proxy/media";
import {
  RichTextEditor,
  sanitizeRichTextHtml,
} from "../components/Ui/RichTextEditor";

type CompanyProfile = {
  name: string;
  businessEmail: string | null;
  businessPhone: string | null;
  website: string | null;
  taxId: string | null;
  vatNumber: string | null;
  logoMediaId: string | null;
  category: string | null;
  brandDescription: string | null;
  profile: string | null;
  otherPlatforms: boolean | null;
  defaultCurrency: string;
  supplierCity: string | null;
  supplierCountry: string | null;
  supplierType: "MANUFACTURER" | "DISTRIBUTOR" | "BOTH" | null;
  supplierLeadTimeDays: number | null;
  supplierShippingMethods: string[];
  yearsInBusiness: number | null;
  bankName: string | null;
  bankAccountName: string | null;
  bankAccountNumber: string | null;
  bankBranch: string | null;
  bankSwiftCode: string | null;
  mobileMoneyProvider: string | null;
  mobileMoneyNumber: string | null;
  paymentInstructions: string | null;
};

const SHIPPING_METHODS = [
  { id: "AIR_FREIGHT", label: "Air freight" },
  { id: "SEA_FREIGHT", label: "Sea freight" },
  { id: "ROAD_FREIGHT", label: "Road freight" },
  { id: "COURIER", label: "Courier" },
  { id: "PICKUP", label: "Buyer pickup" },
];

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20";

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { message?: string | string[] } } }
    ).response;
    const message = response?.data?.message;
    if (message) return Array.isArray(message) ? message.join(", ") : message;
  }
  return error instanceof Error ? error.message : fallback;
}

function plainText(value: string | null | undefined) {
  return value?.replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").trim() ?? "";
}

export default function CompanyProfilePage() {
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logoUploading, setLogoUploading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void apiFetch
      .get("/companies/me/profile", { withCredentials: true })
      .then((response) => {
        if (active) setCompany(response.data);
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(getErrorMessage(loadError, "Could not load company profile."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function updateCompany<K extends keyof CompanyProfile>(
    field: K,
    value: CompanyProfile[K],
  ) {
    setCompany((current) => (current ? { ...current, [field]: value } : current));
  }

  async function saveCompany(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!company) return;
    setSaving(true);
    setError("");
    try {
      const response = await apiFetch.patch(
        "/companies/me/profile",
        {
          name: company.name,
          businessEmail: company.businessEmail ?? "",
          businessPhone: company.businessPhone ?? "",
          website: company.website ?? "",
          taxId: company.taxId ?? "",
          vatNumber: company.vatNumber ?? "",
          logoMediaId: company.logoMediaId || null,
          category: company.category ?? "",
          brandDescription: sanitizeRichTextHtml(company.brandDescription ?? ""),
          profile: sanitizeRichTextHtml(company.profile ?? ""),
          defaultCurrency: company.defaultCurrency || "TZS",
          otherPlatforms: Boolean(company.otherPlatforms),
          supplierCity: company.supplierCity ?? "",
          supplierCountry: company.supplierCountry ?? "",
          supplierType: company.supplierType || null,
          supplierLeadTimeDays: company.supplierLeadTimeDays ?? null,
          supplierShippingMethods: company.supplierShippingMethods ?? [],
          yearsInBusiness: company.yearsInBusiness ?? null,
          bankName: company.bankName ?? "",
          bankAccountName: company.bankAccountName ?? "",
          bankAccountNumber: company.bankAccountNumber ?? "",
          bankBranch: company.bankBranch ?? "",
          bankSwiftCode: company.bankSwiftCode ?? "",
          mobileMoneyProvider: company.mobileMoneyProvider ?? "",
          mobileMoneyNumber: company.mobileMoneyNumber ?? "",
          paymentInstructions: company.paymentInstructions ?? "",
        },
        { withCredentials: true },
      );
      setCompany(response.data);
      await Swal.fire({
        icon: "success",
        text: "Company profile saved.",
        confirmButtonColor: "#0C5497",
      });
    } catch (saveError) {
      setError(getErrorMessage(saveError, "Could not save company profile."));
    } finally {
      setSaving(false);
    }
  }

  async function uploadCompanyLogo(file: File | undefined) {
    if (!file || !company) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      setError("Choose an image no larger than 5 MB.");
      return;
    }
    setLogoUploading(true);
    setError("");
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("type", "company-logo");
      const response = await apiFetch.post("/media/upload", formData, {
        withCredentials: true,
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (!response.data?.id) {
        throw new Error("Upload completed without returning a media ID.");
      }
      setCompany((current) =>
        current ? { ...current, logoMediaId: response.data.id } : current,
      );
      await Swal.fire({
        icon: "success",
        text: "Logo uploaded. Save company details to apply it.",
        confirmButtonColor: "#0C5497",
      });
    } catch (uploadError) {
      setError(getErrorMessage(uploadError, "Unable to upload company logo."));
    } finally {
      setLogoUploading(false);
    }
  }

  const missingPublishDetails = company
    ? [
        !company.businessPhone?.trim() && "business phone",
        !plainText(company.profile) && "company profile",
        !plainText(company.brandDescription) && "brand description",
      ].filter((item): item is string => Boolean(item))
    : [];

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-5 md:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-800">Company profile</h1>
          <p className="mt-1 text-sm text-slate-500">
            Add company contact and business details. A phone number, company
            profile, and brand description are required before you can publish
            products.
          </p>
        </div>
        <Link
          href="/profile"
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-white"
        >
          User profile
        </Link>
      </header>

      {error && (
        <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </p>
      )}
      {missingPublishDetails.length > 0 && (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
          Before publishing products, complete: {missingPublishDetails.join(", ")}.
        </div>
      )}

      {loading ? (
        <div className="h-96 animate-pulse rounded-xl bg-slate-100" />
      ) : company ? (
        <form
          onSubmit={saveCompany}
          className="space-y-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6"
        >
          <section>
            <div className="mb-5 flex items-center gap-3">
              <span className="rounded-lg bg-teal-50 p-2 text-[#278c83]">
                <Building2 size={20} />
              </span>
              <div>
                <h2 className="font-semibold text-slate-800">Company information</h2>
                <p className="text-sm text-slate-500">Contact details and business location.</p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700">
                Company name *
                <input required value={company.name} onChange={(event) => updateCompany("name", event.target.value)} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Sales category
                <input value={company.category ?? ""} onChange={(event) => updateCompany("category", event.target.value)} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Business email *
                <input required type="email" value={company.businessEmail ?? ""} onChange={(event) => updateCompany("businessEmail", event.target.value)} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Business phone *
                <input type="tel" value={company.businessPhone ?? ""} onChange={(event) => updateCompany("businessPhone", event.target.value)} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                Website (optional)
                <input type="url" value={company.website ?? ""} onChange={(event) => updateCompany("website", event.target.value)} className={inputClass} placeholder="https://example.com" />
              </label>
              <label className="text-sm font-medium text-slate-700">
                City
                <input value={company.supplierCity ?? ""} onChange={(event) => updateCompany("supplierCity", event.target.value)} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Country
                <input value={company.supplierCountry ?? ""} onChange={(event) => updateCompany("supplierCountry", event.target.value)} className={inputClass} />
              </label>
            </div>
          </section>

          <section className="border-t border-slate-100 pt-6">
            <h2 className="mb-1 font-semibold text-slate-800">Business details</h2>
            <p className="mb-4 text-sm text-slate-500">
              Company profile and brand description are required to publish products.
            </p>
            <div className="grid gap-5">
              <label className="text-sm font-medium text-slate-700">
                Company profile *
                <RichTextEditor
                  ariaLabel="Company profile"
                  value={company.profile ?? ""}
                  onChange={(value) => updateCompany("profile", value)}
                  placeholder="Describe your company and its experience."
                  minHeightClassName="min-h-28"
                  sanitizeOnChange={false}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Brand and product description *
                <RichTextEditor
                  ariaLabel="Brand and product description"
                  value={company.brandDescription ?? ""}
                  onChange={(value) => updateCompany("brandDescription", value)}
                  placeholder="Describe your products and brand."
                  minHeightClassName="min-h-32"
                  sanitizeOnChange={false}
                />
              </label>
            </div>
          </section>

          <section className="border-t border-slate-100 pt-6">
            <h2 className="mb-1 font-semibold text-slate-800">Payment details</h2>
            <p className="mb-4 text-sm text-slate-500">
              Buyers can use these details to pay you directly. Only share payment
              information intended for your buyers.
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700">
                Bank name
                <input maxLength={120} value={company.bankName ?? ""} onChange={(event) => updateCompany("bankName", event.target.value)} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Account holder name
                <input maxLength={120} value={company.bankAccountName ?? ""} onChange={(event) => updateCompany("bankAccountName", event.target.value)} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Account number
                <input maxLength={120} value={company.bankAccountNumber ?? ""} onChange={(event) => updateCompany("bankAccountNumber", event.target.value)} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Branch
                <input maxLength={120} value={company.bankBranch ?? ""} onChange={(event) => updateCompany("bankBranch", event.target.value)} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-slate-700">
                SWIFT / BIC code
                <input maxLength={40} value={company.bankSwiftCode ?? ""} onChange={(event) => updateCompany("bankSwiftCode", event.target.value)} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Mobile money provider
                <input maxLength={120} value={company.mobileMoneyProvider ?? ""} onChange={(event) => updateCompany("mobileMoneyProvider", event.target.value)} className={inputClass} placeholder="e.g. M-Pesa" />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Mobile money number
                <input maxLength={80} type="tel" value={company.mobileMoneyNumber ?? ""} onChange={(event) => updateCompany("mobileMoneyNumber", event.target.value)} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                Payment instructions
                <textarea maxLength={1000} rows={3} value={company.paymentInstructions ?? ""} onChange={(event) => updateCompany("paymentInstructions", event.target.value)} className={inputClass} placeholder="Optional notes for buyers, such as a payment reference to include." />
              </label>
            </div>
          </section>

          <section className="border-t border-slate-100 pt-6">
            <h2 className="mb-4 font-semibold text-slate-800">Additional business details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700">
                Merchant type
                <select
                  value={company.supplierType ?? ""}
                  onChange={(event) =>
                    updateCompany(
                      "supplierType",
                      (event.target.value || null) as CompanyProfile["supplierType"],
                    )
                  }
                  className={inputClass}
                >
                  <option value="">Select merchant type</option>
                  <option value="MANUFACTURER">Manufacturer</option>
                  <option value="DISTRIBUTOR">Distributor</option>
                  <option value="BOTH">Manufacturer &amp; distributor</option>
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">
                Years in business
                <input type="number" min={0} step={1} value={company.yearsInBusiness ?? ""} onChange={(event) => updateCompany("yearsInBusiness", event.target.value === "" ? null : Number(event.target.value))} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Lead time (days)
                <input type="number" min={0} step={1} value={company.supplierLeadTimeDays ?? ""} onChange={(event) => updateCompany("supplierLeadTimeDays", event.target.value === "" ? null : Number(event.target.value))} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-slate-700">
                Default currency
                <select value={company.defaultCurrency || "TZS"} onChange={(event) => updateCompany("defaultCurrency", event.target.value)} className={inputClass}>
                  {["KES", "USD", "EUR", "GBP", "UGX", "TZS", "NGN", "ZAR"].map((currency) => <option key={currency}>{currency}</option>)}
                </select>
              </label>
              <label className="text-sm font-medium text-slate-700">
                TIN
                <input value={company.taxId ?? ""} onChange={(event) => updateCompany("taxId", event.target.value)} className={inputClass} />
              </label>
              <label className="text-sm font-medium text-slate-700">
                VAT number
                <input value={company.vatNumber ?? ""} onChange={(event) => updateCompany("vatNumber", event.target.value)} className={inputClass} />
              </label>
              <fieldset className="sm:col-span-2">
                <legend className="text-sm font-medium text-slate-700">Shipping methods offered</legend>
                <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2">
                  {SHIPPING_METHODS.map((method) => (
                    <label key={method.id} className="inline-flex items-center gap-2 text-sm text-slate-600">
                      <input
                        type="checkbox"
                        checked={(company.supplierShippingMethods ?? []).includes(method.id)}
                        onChange={(event) =>
                          updateCompany(
                            "supplierShippingMethods",
                            event.target.checked
                              ? [...company.supplierShippingMethods, method.id]
                              : (company.supplierShippingMethods ?? []).filter((item) => item !== method.id),
                          )
                        }
                      />
                      {method.label}
                    </label>
                  ))}
                </div>
              </fieldset>
              <label className="flex items-center gap-2 text-sm text-slate-700 sm:col-span-2">
                <input type="checkbox" checked={Boolean(company.otherPlatforms)} onChange={(event) => updateCompany("otherPlatforms", event.target.checked)} />
                Do you sell on other e-commerce platforms?
              </label>
              <div className="sm:col-span-2">
                <p className="mb-2 text-sm font-medium text-slate-700">Company logo</p>
                <div className="flex flex-wrap items-center gap-4">
                  {company.logoMediaId ? (
                    <img
                      src={getMediaUrl(company.logoMediaId)}
                      alt={`${company.name} logo`}
                      className="h-16 w-36 rounded border border-slate-200 object-contain p-1"
                    />
                  ) : (
                    <div className="flex h-16 w-36 items-center justify-center rounded border border-dashed border-slate-300 text-xs text-slate-400">No logo selected</div>
                  )}
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                    <ImagePlus size={16} />
                    {logoUploading ? "Uploading..." : "Upload logo"}
                    <input type="file" accept="image/*" className="sr-only" disabled={logoUploading || saving} onChange={(event) => { void uploadCompanyLogo(event.target.files?.[0]); event.currentTarget.value = ""; }} />
                  </label>
                  {company.logoMediaId && (
                    <button type="button" onClick={() => updateCompany("logoMediaId", null)} disabled={logoUploading || saving} className="text-sm font-medium text-red-600 hover:text-red-700 disabled:opacity-50">
                      Remove logo
                    </button>
                  )}
                  <span className="text-xs text-slate-500">Used on printed purchase orders. Image up to 5 MB.</span>
                </div>
              </div>
            </div>
          </section>

          <div className="flex justify-end border-t border-slate-100 pt-5">
            <button type="submit" disabled={saving || logoUploading} className="inline-flex items-center gap-2 rounded-lg bg-[#31a69c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#278c83] disabled:opacity-60">
              <Save size={16} />
              {saving ? "Saving..." : "Save company profile"}
            </button>
          </div>
        </form>
      ) : null}
    </main>
  );
}
