"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Building2,
  CreditCard,
  DollarSign,
  Store,
  Tags,
  ShieldCheck,
} from "lucide-react";
import { apiFetch } from "../api/client";

type CompanyProfile = {
  name: string;
  defaultCurrency: string;
  website: string | null;
  category: string | null;
  brandDescription: string | null;
  profile: string | null;
  otherPlatforms: boolean | null;
  supplierCity: string;
  supplierCountry: string;
  supplierType: string | null;
  yearsInBusiness: number | null;
};

const currencies = [
  ["KES", "Kenyan Shilling"],
  ["TZS", "Tanzanian Shilling"],
  ["UGX", "Ugandan Shilling"],
  ["USD", "US Dollar"],
  ["EUR", "Euro"],
  ["GBP", "British Pound"],
  ["NGN", "Nigerian Naira"],
  ["ZAR", "South African Rand"],
] as const;

const setupLinks = [
  {
    href: "/company-profile",
    title: "Company profile",
    description: "Update company contact information and business details.",
    icon: Building2,
  },
  {
    href: "/settings/verification",
    title: "Business verification",
    description: "Review your KYB status and manage verification details.",
    icon: ShieldCheck,
  },
  {
    href: "/stores",
    title: "Stores",
    description: "Set up the stores where you manage products and orders.",
    icon: Store,
  },
  {
    href: "/pricing/taxes",
    title: "Taxes",
    description: "Create the tax rates used by your company.",
    icon: Tags,
  },
  {
    href: "/pricing/terms",
    title: "Payment terms",
    description: "Define invoice due dates and early payment discounts.",
    icon: CreditCard,
  },
  {
    href: "/pricing/lists",
    title: "Price lists",
    description: "Set up customer-specific and volume pricing.",
    icon: DollarSign,
  },
];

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
    : "Unable to load company settings.";
}

export default function SettingsPage() {
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let active = true;

    async function loadSettings() {
      setLoading(true);
      setLoadError("");
      try {
        const response = await apiFetch.get("/companies/me/profile", {
          withCredentials: true,
        });
        if (active) setCompany(response.data);
      } catch (error) {
        if (active) setLoadError(errorMessage(error));
      } finally {
        if (active) setLoading(false);
      }
    }

    void loadSettings();
    return () => {
      active = false;
    };
  }, []);

  async function saveSettings(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!company) return;

    setSaving(true);
    setMessage("");
    try {
      const response = await apiFetch.patch(
        "/companies/me/profile",
        {
          name: company.name,
          defaultCurrency: company.defaultCurrency,
          website: company.website ?? "",
          supplierCity: company.supplierCity ?? "",
          supplierCountry: company.supplierCountry ?? "",
          category: company.category ?? "",
          brandDescription: company.brandDescription ?? "",
          profile: company.profile ?? "",
          otherPlatforms: Boolean(company.otherPlatforms),
          supplierType: company.supplierType ?? "",
          yearsInBusiness: company.yearsInBusiness ?? null,
        },
        { withCredentials: true },
      );
      setCompany(response.data);
      setMessage("Default currency saved.");
    } catch (error) {
      setMessage(errorMessage(error));
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-8 p-5 md:p-8">
      <header>
        <p className="text-sm font-semibold uppercase tracking-wide text-[#278c83]">
          Setup
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-800">
          General settings
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Set your company-wide defaults and complete the key steps for getting
          your business ready.
        </p>
      </header>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6">
        <div className="mb-5 flex items-center gap-3">
          <span className="rounded-lg bg-teal-50 p-2 text-[#278c83]">
            <DollarSign size={20} />
          </span>
          <div>
            <h2 className="font-semibold text-slate-800">Default currency</h2>
            <p className="text-sm text-slate-500">
              Choose the primary currency for your company.
            </p>
          </div>
        </div>

        {loadError && (
          <p
            role="alert"
            className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {loadError}
          </p>
        )}

        {loading ? (
          <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
        ) : company ? (
          <form
            onSubmit={saveSettings}
            className="flex flex-col gap-4 sm:flex-row sm:items-end"
          >
            <label className="flex-1 text-sm font-medium text-slate-700">
              Currency
              <select
                required
                value={company.defaultCurrency}
                onChange={(event) =>
                  setCompany((current) =>
                    current
                      ? { ...current, defaultCurrency: event.target.value }
                      : current,
                  )
                }
                className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
              >
                {currencies.map(([code, name]) => (
                  <option key={code} value={code}>
                    {code} — {name}
                  </option>
                ))}
              </select>
            </label>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-[#31a69c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#278c83] disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save currency"}
            </button>
            {message && (
              <p role="status" className="text-sm text-slate-600 sm:pb-2.5">
                {message}
              </p>
            )}
          </form>
        ) : null}
        <p className="mt-3 text-xs text-slate-500">
          Changing the default does not convert amounts on existing records.
        </p>
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-semibold text-slate-800">More setup</h2>
          <p className="mt-1 text-sm text-slate-500">
            Configure the business details and rules used across your workspace.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          {setupLinks.map(({ href, title, description, icon: Icon }) => (
            <Link
              key={href}
              href={href}
              className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-[#31a69c] hover:shadow-md"
            >
              <div className="flex items-start gap-3">
                <span className="rounded-lg bg-teal-50 p-2 text-[#278c83]">
                  <Icon size={20} />
                </span>
                <div className="flex-1">
                  <h3 className="font-semibold text-slate-800">{title}</h3>
                  <p className="mt-1 text-sm text-slate-500">{description}</p>
                </div>
                <ArrowRight
                  size={18}
                  className="mt-1 text-slate-400 transition group-hover:translate-x-1 group-hover:text-[#278c83]"
                />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  );
}
