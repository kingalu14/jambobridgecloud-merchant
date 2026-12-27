"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  MapPin,
  Plus,
  RefreshCw,
  Search,
  Star,
  X,
} from "lucide-react";
import { apiFetch } from "../../api/client";
import { useLanguage } from "../../i18n/LanguageProvider";

type AddressType = "SHIPPING" | "BILLING" | "BOTH";
type Customer = {
  id: string;
  name: string;
  email: string;
};
type Address = {
  id: string;
  address_uuid: string;
  customerId: string;
  name: string;
  address_line_one: string;
  city: string;
  addressType: AddressType;
  isDefault: boolean;
  customer?: Customer;
};

const PAGE_SIZE = 100;

function errorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: string } } })
      .response;
    if (response?.data?.message) {
      return Array.isArray(response.data.message)
        ? response.data.message.join(", ")
        : response.data.message;
    }
  }
  return error instanceof Error ? error.message : "Unable to complete the request.";
}

const addressTypeLabel: Record<AddressType, string> = {
  SHIPPING: "Shipping",
  BILLING: "Billing",
  BOTH: "Shipping & billing",
};

export default function CustomerAddressesPage() {
  const { t } = useLanguage();
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState<"ALL" | AddressType>("ALL");
  const [showCreate, setShowCreate] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState({
    customerId: "",
    name: "",
    address_line_one: "",
    city: "",
    addressType: "BOTH" as AddressType,
    isDefault: false,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [addressResponse, customerResponse] = await Promise.all([
        apiFetch.get(`/customer-addresses?skip=0&take=${PAGE_SIZE}`, {
          withCredentials: true,
        }),
        apiFetch.get("/customers?skip=0&take=100", {
          withCredentials: true,
        }),
      ]);
      const addressData: Address[] = Array.isArray(addressResponse.data)
        ? addressResponse.data
        : Array.isArray(addressResponse.data?.data)
          ? addressResponse.data.data
          : [];
      const customerData: Customer[] = Array.isArray(customerResponse.data)
        ? customerResponse.data
        : Array.isArray(customerResponse.data?.data)
          ? customerResponse.data.data
          : [];
      setAddresses(addressData);
      setCustomers(customerData);
      setForm((current) => ({
        ...current,
        customerId: current.customerId || customerData[0]?.id || "",
      }));
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const visibleAddresses = useMemo(() => {
    const term = search.trim().toLowerCase();
    return addresses.filter((address) => {
      if (typeFilter !== "ALL" && address.addressType !== typeFilter) return false;
      if (!term) return true;
      return [
        address.name,
        address.address_line_one,
        address.city,
        address.customer?.name ?? "",
        address.customer?.email ?? "",
      ].some((value) => value.toLowerCase().includes(term));
    });
  }, [addresses, search, typeFilter]);

  const defaultCount = addresses.filter((address) => address.isDefault).length;
  const citiesCount = new Set(
    addresses.map((address) => address.city.trim().toLowerCase()).filter(Boolean),
  ).size;

  const createAddress = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const values = {
      ...form,
      name: form.name.trim(),
      address_line_one: form.address_line_one.trim(),
      city: form.city.trim(),
    };
    if (
      !values.customerId ||
      !values.name ||
      !values.address_line_one ||
      !values.city
    ) {
      setFormError("Choose a customer and complete all address fields.");
      return;
    }

    setSaving(true);
    try {
      await apiFetch.post("/customer-addresses", values, {
        withCredentials: true,
      });
      setForm((current) => ({
        ...current,
        name: "",
        address_line_one: "",
        city: "",
        addressType: "BOTH",
        isDefault: false,
      }));
      setShowCreate(false);
      await loadData();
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
          <p className="mb-1 text-sm font-medium text-[#31a69c]">Relationships</p>
          <h1 className="text-2xl font-semibold text-slate-800">{t("customerAddressesTitle")}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("customerAddressesDescription")}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => {
              setFormError(null);
              setShowCreate(true);
            }}
            disabled={customers.length === 0}
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#278c83] disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={16} />
            {t("addAddress")}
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
            onClick={() => void loadData()}
          >
            Try again
          </button>
        </div>
      )}

      <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: "Addresses loaded", value: addresses.length, icon: MapPin },
          { label: "Default addresses", value: defaultCount, icon: Star },
          { label: "Cities represented", value: citiesCount, icon: MapPin },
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
            <h2 className="font-medium text-slate-800">Address book</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Summary figures reflect up to {PAGE_SIZE} addresses currently loaded.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative block w-full sm:w-64">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search customer or location..."
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
              />
            </label>
            <select
              aria-label="Filter by address type"
              value={typeFilter}
              onChange={(event) =>
                setTypeFilter(event.target.value as "ALL" | AddressType)
              }
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none focus:border-[#31a69c]"
            >
              <option value="ALL">All address types</option>
              <option value="SHIPPING">Shipping</option>
              <option value="BILLING">Billing</option>
              <option value="BOTH">Shipping &amp; billing</option>
            </select>
          </div>
        </div>

        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="h-16 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : visibleAddresses.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <MapPin className="mx-auto mb-3 text-slate-300" size={38} />
            <h3 className="font-medium text-slate-700">
              {search || typeFilter !== "ALL"
                ? "No matching addresses"
                : customers.length
                  ? "No customer addresses yet"
                  : "Add a customer before adding an address"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {search || typeFilter !== "ALL"
                ? "Try changing your search or address type filter."
                : customers.length
                  ? "Add a shipping or billing address to the address book."
                  : "Customer addresses are associated with a customer account."}
            </p>
            {!search && typeFilter === "ALL" && customers.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278c83]"
              >
                <Plus size={16} />
                Add first address
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-180 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Address</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Type</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleAddresses.map((address) => (
                  <tr key={address.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-800">{address.name}</p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {address.address_line_one}, {address.city}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-700">
                        {address.customer?.name ?? "Customer"}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {address.customer?.email ?? ""}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {addressTypeLabel[address.addressType]}
                    </td>
                    <td className="px-4 py-3">
                      {address.isDefault ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                          <Star size={12} fill="currentColor" />
                          Default
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400">Standard</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setShowCreate(false);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-address-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl bg-white p-5 shadow-xl"
          >
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 id="create-address-title" className="text-lg font-semibold text-slate-800">
                  Add customer address
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Save a shipping or billing location for a customer.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                aria-label="Close dialog"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={(event) => void createAddress(event)} className="space-y-4">
              <div>
                <label htmlFor="address-customer" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Customer
                </label>
                <select
                  id="address-customer"
                  value={form.customerId}
                  onChange={(event) =>
                    setForm({ ...form, customerId: event.target.value })
                  }
                  required
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#31a69c]"
                >
                  {customers.map((customer) => (
                    <option key={customer.id} value={customer.id}>
                      {customer.name} · {customer.email}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="address-name" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Address name
                </label>
                <input
                  id="address-name"
                  value={form.name}
                  onChange={(event) => setForm({ ...form, name: event.target.value })}
                  placeholder="e.g. Head office"
                  maxLength={120}
                  required
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#31a69c]"
                />
              </div>
              <div>
                <label htmlFor="address-line" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Street address
                </label>
                <input
                  id="address-line"
                  value={form.address_line_one}
                  onChange={(event) =>
                    setForm({ ...form, address_line_one: event.target.value })
                  }
                  placeholder="Building, street, or P.O. box"
                  maxLength={255}
                  required
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#31a69c]"
                />
              </div>
              <div>
                <label htmlFor="address-city" className="mb-1.5 block text-sm font-medium text-slate-700">
                  City
                </label>
                <input
                  id="address-city"
                  value={form.city}
                  onChange={(event) => setForm({ ...form, city: event.target.value })}
                  placeholder="City"
                  maxLength={120}
                  required
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#31a69c]"
                />
              </div>
              <div>
                <label htmlFor="address-type" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Address type
                </label>
                <select
                  id="address-type"
                  value={form.addressType}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      addressType: event.target.value as AddressType,
                    })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#31a69c]"
                >
                  <option value="BOTH">Shipping &amp; billing</option>
                  <option value="SHIPPING">Shipping</option>
                  <option value="BILLING">Billing</option>
                </select>
              </div>
              <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 p-3">
                <input
                  type="checkbox"
                  checked={form.isDefault}
                  onChange={(event) =>
                    setForm({ ...form, isDefault: event.target.checked })
                  }
                  className="mt-0.5 accent-[#31a69c]"
                />
                <span>
                  <span className="block text-sm font-medium text-slate-700">
                    Set as default address
                  </span>
                  <span className="mt-0.5 block text-xs text-slate-500">
                    Replaces the current default address for this customer.
                  </span>
                </span>
              </label>
              {formError && (
                <p role="alert" className="text-sm text-red-600">
                  {formError}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || !customers.length}
                  className="rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278c83] disabled:opacity-60"
                >
                  {saving ? "Saving..." : "Save address"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
