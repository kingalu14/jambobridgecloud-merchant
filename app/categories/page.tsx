"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  createCategory,
  deleteCategory,
  fetchCategories,
  updateCategory,
  type Category,
} from "../api/proxy/category";
import {
  createSubCategory,
  deleteSubCategory,
  fetchSubCategories,
  updateSubCategory,
  type SubCategory,
} from "../api/proxy/subcategory";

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

const inputClass =
  "w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100";

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [subcategories, setSubcategories] = useState<SubCategory[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [categoryName, setCategoryName] = useState("");
  const [subcategoryName, setSubcategoryName] = useState("");
  const [loading, setLoading] = useState(true);
  const [savingCategory, setSavingCategory] = useState(false);
  const [savingSubcategory, setSavingSubcategory] = useState(false);
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(
    null,
  );
  const [editingSubcategoryId, setEditingSubcategoryId] = useState<
    string | null
  >(null);
  const [editName, setEditName] = useState("");
  const [savingEdit, setSavingEdit] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function loadCategories() {
      setLoading(true);
      setError("");
      try {
        const result = await fetchCategories();
        if (!active) return;
        setCategories(result);
        setSelectedCategoryId((current) => current || result[0]?.id || "");
      } catch (loadError) {
        if (active) setError(getErrorMessage(loadError));
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadCategories();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadSubcategories() {
      if (!selectedCategoryId) {
        setSubcategories([]);
        return;
      }
      try {
        const result = await fetchSubCategories(selectedCategoryId);
        if (active) setSubcategories(result);
      } catch (loadError) {
        if (active) setError(getErrorMessage(loadError));
      }
    }
    void loadSubcategories();
    return () => {
      active = false;
    };
  }, [selectedCategoryId]);

  async function addCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = categoryName.trim();
    if (name.length < 2) {
      setError("Category names must be at least 2 characters.");
      return;
    }
    setSavingCategory(true);
    setError("");
    try {
      const created = await createCategory({ name });
      const updated = await fetchCategories();
      setCategories(updated);
      setSelectedCategoryId(created.id);
      setCategoryName("");
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSavingCategory(false);
    }
  }

  async function addSubcategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = subcategoryName.trim();
    if (!selectedCategoryId) {
      setError("Select a category before adding a subcategory.");
      return;
    }
    if (name.length < 2) {
      setError("Subcategory names must be at least 2 characters.");
      return;
    }
    setSavingSubcategory(true);
    setError("");
    try {
      await createSubCategory({ name, categoryId: selectedCategoryId });
      setSubcategories(await fetchSubCategories(selectedCategoryId));
      setSubcategoryName("");
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSavingSubcategory(false);
    }
  }

  function startEditingCategory(category: Category) {
    setEditingCategoryId(category.id);
    setEditingSubcategoryId(null);
    setEditName(category.name);
    setError("");
  }

  function startEditingSubcategory(subcategory: SubCategory) {
    setEditingSubcategoryId(subcategory.id);
    setEditingCategoryId(null);
    setEditName(subcategory.name);
    setError("");
  }

  async function saveEdit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const name = editName.trim();
    if (name.length < 2) {
      setError("Names must be at least 2 characters.");
      return;
    }

    setSavingEdit(true);
    setError("");
    try {
      if (editingCategoryId) {
        const updated = await updateCategory(editingCategoryId, { name });
        setCategories((current) =>
          current.map((category) =>
            category.id === updated.id ? updated : category,
          ),
        );
      } else if (editingSubcategoryId) {
        const updated = await updateSubCategory(editingSubcategoryId, { name });
        setSubcategories((current) =>
          current.map((subcategory) =>
            subcategory.id === updated.id ? updated : subcategory,
          ),
        );
      }
      setEditingCategoryId(null);
      setEditingSubcategoryId(null);
      setEditName("");
    } catch (saveError) {
      setError(getErrorMessage(saveError));
    } finally {
      setSavingEdit(false);
    }
  }

  async function removeCategory(category: Category) {
    if (
      !window.confirm(
        `Delete "${category.name}"? Categories with subcategories cannot be deleted.`,
      )
    ) {
      return;
    }
    setError("");
    try {
      await deleteCategory(category.id);
      const remaining = categories.filter((item) => item.id !== category.id);
      setCategories(remaining);
      if (selectedCategoryId === category.id) {
        setSelectedCategoryId(remaining[0]?.id ?? "");
      }
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    }
  }

  async function removeSubcategory(subcategory: SubCategory) {
    if (!window.confirm(`Delete subcategory "${subcategory.name}"?`)) return;
    setError("");
    try {
      await deleteSubCategory(subcategory.id);
      setSubcategories((current) =>
        current.filter((item) => item.id !== subcategory.id),
      );
    } catch (deleteError) {
      setError(getErrorMessage(deleteError));
    }
  }

  function cancelEdit() {
    setEditingCategoryId(null);
    setEditingSubcategoryId(null);
    setEditName("");
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-5 md:p-8">
      <header>
        <h1 className="text-2xl font-semibold text-slate-800">
          Categories &amp; subcategories
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Organize your product catalog into categories and subcategories.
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

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-800">Categories</h2>
          <form onSubmit={addCategory} className="mt-4 flex gap-2">
            <input
              className={inputClass}
              value={categoryName}
              onChange={(event) => setCategoryName(event.target.value)}
              placeholder="New category name"
              aria-label="New category name"
              minLength={2}
              required
            />
            <button
              type="submit"
              disabled={savingCategory}
              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#31a69c] px-3 py-2 text-sm font-semibold text-white hover:bg-[#278c83] disabled:opacity-60"
            >
              <Plus size={16} />
              Add
            </button>
          </form>

          <div className="mt-4 divide-y divide-slate-100">
            {loading ? (
              <p className="py-4 text-sm text-slate-500">Loading categories...</p>
            ) : categories.length ? (
              categories.map((category) => (
                <div
                  key={category.id}
                  className={`flex items-center gap-2 py-3 text-sm ${
                    selectedCategoryId === category.id
                      ? "font-semibold text-[#278c83]"
                      : "text-slate-700 hover:text-[#278c83]"
                  }`}
                >
                  {editingCategoryId === category.id ? (
                    <form onSubmit={saveEdit} className="flex min-w-0 flex-1 gap-2">
                      <input
                        className={inputClass}
                        value={editName}
                        onChange={(event) => setEditName(event.target.value)}
                        aria-label="Category name"
                        minLength={2}
                        required
                        autoFocus
                      />
                      <button
                        type="submit"
                        title="Save category"
                        aria-label="Save category"
                        disabled={savingEdit}
                        className="rounded p-1 text-teal-700 hover:bg-teal-50 disabled:opacity-50"
                      >
                        <Check size={18} />
                      </button>
                      <button
                        type="button"
                        title="Cancel editing"
                        aria-label="Cancel editing"
                        onClick={cancelEdit}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100"
                      >
                        <X size={18} />
                      </button>
                    </form>
                  ) : (
                    <>
                      <button
                        type="button"
                        onClick={() => setSelectedCategoryId(category.id)}
                        className="min-w-0 flex-1 truncate text-left"
                      >
                        {category.name}
                      </button>
                      <button
                        type="button"
                        title="Edit category"
                        aria-label={`Edit ${category.name}`}
                        onClick={() => startEditingCategory(category)}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-teal-700"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        title="Delete category"
                        aria-label={`Delete ${category.name}`}
                        onClick={() => void removeCategory(category)}
                        className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              ))
            ) : (
              <p className="py-4 text-sm text-slate-500">
                No categories yet. Add your first category above.
              </p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-800">Subcategories</h2>
          <form onSubmit={addSubcategory} className="mt-4 space-y-3">
            <label className="block text-sm font-medium text-slate-700">
              Parent category
              <select
                className={`${inputClass} mt-1`}
                value={selectedCategoryId}
                onChange={(event) => setSelectedCategoryId(event.target.value)}
                disabled={loading || categories.length === 0}
                required
              >
                <option value="">Select a category</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex gap-2">
              <input
                className={inputClass}
                value={subcategoryName}
                onChange={(event) => setSubcategoryName(event.target.value)}
                placeholder="New subcategory name"
                aria-label="New subcategory name"
                minLength={2}
                required
                disabled={!selectedCategoryId}
              />
              <button
                type="submit"
                disabled={savingSubcategory || !selectedCategoryId}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#31a69c] px-3 py-2 text-sm font-semibold text-white hover:bg-[#278c83] disabled:opacity-60"
              >
                <Plus size={16} />
                Add
              </button>
            </div>
          </form>

          <div className="mt-4 divide-y divide-slate-100">
            {subcategories.length ? (
              subcategories.map((subcategory) => (
                <div
                  key={subcategory.id}
                  className="flex items-center gap-2 py-3 text-sm text-slate-700"
                >
                  {editingSubcategoryId === subcategory.id ? (
                    <form onSubmit={saveEdit} className="flex min-w-0 flex-1 gap-2">
                      <input
                        className={inputClass}
                        value={editName}
                        onChange={(event) => setEditName(event.target.value)}
                        aria-label="Subcategory name"
                        minLength={2}
                        required
                        autoFocus
                      />
                      <button
                        type="submit"
                        title="Save subcategory"
                        aria-label="Save subcategory"
                        disabled={savingEdit}
                        className="rounded p-1 text-teal-700 hover:bg-teal-50 disabled:opacity-50"
                      >
                        <Check size={18} />
                      </button>
                      <button
                        type="button"
                        title="Cancel editing"
                        aria-label="Cancel editing"
                        onClick={cancelEdit}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100"
                      >
                        <X size={18} />
                      </button>
                    </form>
                  ) : (
                    <>
                      <span className="min-w-0 flex-1 truncate">
                        {subcategory.name}
                      </span>
                      <button
                        type="button"
                        title="Edit subcategory"
                        aria-label={`Edit ${subcategory.name}`}
                        onClick={() => startEditingSubcategory(subcategory)}
                        className="rounded p-1 text-slate-500 hover:bg-slate-100 hover:text-teal-700"
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        title="Delete subcategory"
                        aria-label={`Delete ${subcategory.name}`}
                        onClick={() => void removeSubcategory(subcategory)}
                        className="rounded p-1 text-slate-500 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    </>
                  )}
                </div>
              ))
            ) : (
              <p className="py-4 text-sm text-slate-500">
                {selectedCategoryId
                  ? "No subcategories for this category yet."
                  : "Add a category first to manage its subcategories."}
              </p>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
