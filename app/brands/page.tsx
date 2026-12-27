"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  createBrand,
  fetchBrands,
  removeBrand,
  updateBrand,
  type Brand,
} from "../api/proxy/brand";

function getErrorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { message?: string | string[] } } }
    ).response;
    const message = response?.data?.message;
    if (message) return Array.isArray(message) ? message.join(", ") : message;
  }
  return error instanceof Error ? error.message : "Unable to complete the request.";
}

export default function BrandsPage() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingBrandId, setEditingBrandId] = useState<string | null>(null);
  const [editName, setEditName] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchBrands()
      .then((result) => {
        if (active) setBrands(result);
      })
      .catch((loadError: unknown) => {
        if (active) setError(getErrorMessage(loadError));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function addBrand(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const brandName = name.trim();
    if (!brandName) return;

    setSaving(true);
    setError("");
    try {
      const created = await createBrand({ name: brandName });
      setBrands((current) =>
        [...current.filter((brand) => brand.id !== created.id), created].sort(
          (a, b) => a.name.localeCompare(b.name),
        ),
      );
      setName("");
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function saveBrandEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editingBrandId) return;
    const brandName = editName.trim();
    if (brandName.length < 2) {
      setError("Brand names must be at least 2 characters.");
      return;
    }
    setSavingEdit(true);
    setError("");
    try {
      const updated = await updateBrand(editingBrandId, { name: brandName });
      setBrands((current) =>
        current
          .map((brand) => (brand.id === updated.id ? updated : brand))
          .sort((a, b) => a.name.localeCompare(b.name)),
      );
      setEditingBrandId(null);
      setEditName("");
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSavingEdit(false);
    }
  }

  async function deleteSelectedBrand(brand: Brand) {
    if (
      !window.confirm(
        `Delete "${brand.name}"? Products using this brand will no longer be assigned to it.`,
      )
    ) {
      return;
    }
    setError("");
    try {
      await removeBrand(brand.id);
      setBrands((current) => current.filter((item) => item.id !== brand.id));
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    }
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-5 md:p-8">
      <header>
        <h1 className="text-2xl font-semibold text-slate-800">Brands</h1>
        <p className="mt-1 text-sm text-slate-500">
          Manage the brands available when creating and editing products.
        </p>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {error}
        </p>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-800">Add a brand</h2>
        <form onSubmit={addBrand} className="mt-4 flex gap-2">
          <input
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Brand name"
            aria-label="Brand name"
            required
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#31a69c] px-3 py-2 text-sm font-semibold text-white hover:bg-[#278c83] disabled:opacity-60"
          >
            <Plus size={16} />
            {saving ? "Adding..." : "Add brand"}
          </button>
        </form>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 px-5 py-4">
          <h2 className="font-semibold text-slate-800">Brand list</h2>
        </div>
        {loading ? (
          <p className="px-5 py-4 text-sm text-slate-500">Loading brands...</p>
        ) : brands.length ? (
          <ul className="divide-y divide-slate-100">
            {brands.map((brand) => (
              <li
                key={brand.id}
                className="flex items-center gap-2 px-5 py-3 text-sm text-slate-700"
              >
                {editingBrandId === brand.id ? (
                  <form
                    onSubmit={saveBrandEdit}
                    className="flex min-w-0 flex-1 gap-2"
                  >
                    <input
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                      value={editName}
                      onChange={(event) => setEditName(event.target.value)}
                      aria-label="Brand name"
                      minLength={2}
                      required
                      autoFocus
                    />
                    <button
                      type="submit"
                      title="Save brand"
                      aria-label="Save brand"
                      disabled={savingEdit}
                      className="rounded p-1 text-teal-700 hover:bg-teal-50 disabled:opacity-50"
                    >
                      <Check size={18} />
                    </button>
                    <button
                      type="button"
                      title="Cancel editing"
                      aria-label="Cancel editing"
                      onClick={() => {
                        setEditingBrandId(null);
                        setEditName("");
                      }}
                      className="rounded p-1 text-slate-500 hover:bg-slate-100"
                    >
                      <X size={18} />
                    </button>
                  </form>
                ) : (
                  <>
                    <span className="min-w-0 flex-1 truncate">{brand.name}</span>
                    <button
                      type="button"
                      title="Edit brand"
                      aria-label={`Edit ${brand.name}`}
                      onClick={() => {
                        setEditingBrandId(brand.id);
                        setEditName(brand.name);
                        setError("");
                      }}
                      className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-teal-700"
                    >
                      <Pencil size={16} />
                    </button>
                    <button
                      type="button"
                      title="Delete brand"
                      aria-label={`Delete ${brand.name}`}
                      onClick={() => void deleteSelectedBrand(brand)}
                      className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={16} />
                    </button>
                  </>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-4 text-sm text-slate-500">
            No brands yet. Add the first brand above.
          </p>
        )}
      </section>
    </main>
  );
}
