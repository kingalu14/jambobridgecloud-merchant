"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Package,
  Pencil,
  Plus,
  Radio,
  RefreshCw,
  Search,
  ShoppingCart,
  Store,
  Trash2,
  Eye,
  X,
} from "lucide-react";
import Swal from "sweetalert2";
import { apiFetch } from "../api/client";
import { useLanguage } from "../i18n/LanguageProvider";

type StoreRecord = {
  id: string;
  store_uuid: string;
  name: string;
  defaultChannelId?: string | null;
  channels?: Array<{
    id: string;
    name: string;
    provider_type: string | null;
  }>;
  _count?: {
    channels: number;
    products: number;
    orders: number;
    quotes: number;
    webhooks: number;
  };
};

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

export default function StoresPage() {
  const { t } = useLanguage();
  const [stores, setStores] = useState<StoreRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [storeName, setStoreName] = useState("");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deletingStoreId, setDeletingStoreId] = useState<string | null>(null);
  const [selectedStore, setSelectedStore] = useState<StoreRecord | null>(null);
  const [editingStore, setEditingStore] = useState(false);
  const [editStoreName, setEditStoreName] = useState("");
  const [editDefaultChannelId, setEditDefaultChannelId] = useState("");
  const [savingStore, setSavingStore] = useState(false);
  const [storeFormError, setStoreFormError] = useState<string | null>(null);
  const [assigningChannel, setAssigningChannel] = useState(false);

  const loadStores = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch.get("/stores?skip=0&take=100", {
        withCredentials: true,
      });
      const data: StoreRecord[] = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : [];
      setStores(data);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadStores();
  }, [loadStores]);

  const visibleStores = useMemo(() => {
    const term = search.trim().toLowerCase();
    return stores.filter((store) =>
      store.name.toLowerCase().includes(term),
    );
  }, [stores, search]);

  const counts = useMemo(
    () =>
      stores.reduce(
        (summary, store) => ({
          channels: summary.channels + (store._count?.channels ?? 0),
          products: summary.products + (store._count?.products ?? 0),
          orders: summary.orders + (store._count?.orders ?? 0),
        }),
        { channels: 0, products: 0, orders: 0 },
      ),
    [stores],
  );

  const createStore = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = storeName.trim();
    setFormError(null);
    if (!name) {
      setFormError("Enter a name for this store.");
      return;
    }

    setSaving(true);
    try {
      await apiFetch.post("/stores", { name }, { withCredentials: true });
      setStoreName("");
      setShowCreate(false);
      await loadStores();
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const openStore = (store: StoreRecord, edit = false) => {
    setSelectedStore(store);
    setEditingStore(edit);
    setEditStoreName(store.name);
    setEditDefaultChannelId(store.defaultChannelId ?? "");
    setStoreFormError(null);
  };

  const updateStore = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedStore) return;
    const name = editStoreName.trim();
    if (!name) {
      setStoreFormError("Enter a name for this store.");
      return;
    }

    setSavingStore(true);
    setStoreFormError(null);
    try {
      const response = await apiFetch.patch(
        `/stores/${selectedStore.id}`,
        {
          name,
          ...(editDefaultChannelId
            ? { defaultChannelId: editDefaultChannelId }
            : {}),
        },
        { withCredentials: true },
      );
      const updatedStore = { ...selectedStore, ...response.data, name };
      setStores((current) =>
        current.map((store) =>
          store.id === selectedStore.id ? updatedStore : store,
        ),
      );
      setSelectedStore(updatedStore);
      setEditingStore(false);
      await Swal.fire("Store updated", "Store details were saved.", "success");
    } catch (saveError) {
      setStoreFormError(errorMessage(saveError));
    } finally {
      setSavingStore(false);
    }
  };

  const assignDefaultChannel = async () => {
    if (!selectedStore) return;
    setAssigningChannel(true);
    setStoreFormError(null);
    try {
      const response = await apiFetch.post(
        `/stores/${selectedStore.id}/default-channel`,
        {},
        { withCredentials: true },
      );
      const updatedStore = { ...selectedStore, ...response.data };
      setStores((current) =>
        current.map((store) =>
          store.id === selectedStore.id ? updatedStore : store,
        ),
      );
      setSelectedStore(updatedStore);
      setEditDefaultChannelId(updatedStore.defaultChannelId ?? "");
    } catch (assignError) {
      setStoreFormError(errorMessage(assignError));
    } finally {
      setAssigningChannel(false);
    }
  };

  const deleteStore = async (store: StoreRecord) => {
    const linkedRecords = [
      ["products", store._count?.products ?? 0],
      ["orders", store._count?.orders ?? 0],
      ["quotes", store._count?.quotes ?? 0],
      ["webhooks", store._count?.webhooks ?? 0],
    ].filter(([, count]) => Number(count) > 0);

    if (linkedRecords.length) {
      await Swal.fire({
        title: "Store is in use",
        text: `This store still has ${linkedRecords
          .map(([name, count]) => `${count} ${name}`)
          .join(", ")}. Remove or move those records before deleting the store.`,
        icon: "info",
      });
      return;
    }

    const confirmation = await Swal.fire({
      title: `Delete "${store.name}"?`,
      text: "This permanently deletes the store. This action cannot be undone.",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete store",
      confirmButtonColor: "#dc2626",
    });
    if (!confirmation.isConfirmed) return;

    setDeletingStoreId(store.id);
    try {
      await apiFetch.delete(`/stores/${store.id}`, { withCredentials: true });
      await loadStores();
      await Swal.fire("Store deleted", `"${store.name}" was deleted.`, "success");
    } catch (deleteError) {
      await Swal.fire("Could not delete store", errorMessage(deleteError), "error");
    } finally {
      setDeletingStoreId(null);
    }
  };

  return (
    <main className="mx-auto max-w-7xl p-5 md:p-8">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 text-sm font-medium text-[#31a69c]">{t("salesChannels")}</p>
          <h1 className="text-2xl font-semibold text-slate-800">{t("stores")}</h1>
          <p className="mt-1 text-sm text-slate-500">
            Each store includes a JamboBridge sales channel. Third-party integrations can be added later.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void loadStores()}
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
            {t("createStore")}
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
            onClick={() => void loadStores()}
          >
            Try again
          </button>
        </div>
      )}

      <section className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: t("stores"), value: stores.length, icon: Store },
          { label: t("channels"), value: counts.channels, icon: Radio },
          { label: t("products"), value: counts.products, icon: Package },
          { label: t("orders"), value: counts.orders, icon: ShoppingCart },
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
            <h2 className="font-medium text-slate-800">{t("storeDirectory")}</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Store activity totals reflect the stores currently loaded.
            </p>
          </div>
          <label className="relative block w-full sm:w-72">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={t("searchStoreNames")}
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
        ) : visibleStores.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <Store className="mx-auto mb-3 text-slate-300" size={38} />
            <h3 className="font-medium text-slate-700">
              {search ? "No matching stores" : "No stores yet"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {search
                ? "Try another store name."
                : "Create a store to organize its sales channels, products, and orders."}
            </p>
            {!search && (
              <button
                type="button"
                onClick={() => setShowCreate(true)}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278c83]"
              >
                <Plus size={16} />
                Create your first store
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-160 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Store</th>
                  <th className="px-4 py-3 text-right font-medium">Default channel</th>
                  <th className="px-4 py-3 text-right font-medium">Products</th>
                  <th className="px-4 py-3 text-right font-medium">Orders</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleStores.map((store) => (
                  <tr key={store.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#31a69c]/10 text-[#278c83]">
                          <Store size={18} />
                        </span>
                        <span>
                          <span className="block font-medium text-slate-800">
                            {store.name}
                          </span>
                          <span className="mt-0.5 block text-xs text-slate-500">
                            Store ID · {store.store_uuid}
                          </span>
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {store.channels?.find(
                        (channel) => channel.id === store.defaultChannelId,
                      ) ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#31a69c]/10 px-2.5 py-1 text-xs font-medium text-[#278c83]">
                          <Radio size={13} />
                          {store.channels.find(
                            (channel) => channel.id === store.defaultChannelId,
                          )?.name}
                        </span>
                      ) : (
                        <span className="text-xs text-amber-700">
                          Not assigned
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {store._count?.products ?? 0}
                    </td>
                    <td className="px-4 py-3 text-right text-slate-600">
                      {store._count?.orders ?? 0}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => openStore(store)}
                        aria-label={`View ${store.name}`}
                        title="View store"
                        className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
                      >
                        <Eye size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => openStore(store, true)}
                        aria-label={`Edit ${store.name}`}
                        title="Edit store"
                        className="rounded-lg p-2 text-[#278c83] hover:bg-[#31a69c]/10"
                      >
                        <Pencil size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => void deleteStore(store)}
                        disabled={deletingStoreId === store.id}
                        aria-label={`Delete ${store.name}`}
                        title={deletingStoreId === store.id ? "Deleting store" : "Delete store"}
                        className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                      >
                        <Trash2 size={14} />
                      </button>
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
            aria-labelledby="create-store-title"
            className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl"
          >
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 id="create-store-title" className="text-lg font-semibold text-slate-800">
                  Create store
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Add a store to your company workspace.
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
            <form onSubmit={(event) => void createStore(event)}>
              <label htmlFor="store-name" className="mb-1.5 block text-sm font-medium text-slate-700">
                Store name
              </label>
              <input
                id="store-name"
                autoFocus
                value={storeName}
                onChange={(event) => setStoreName(event.target.value)}
                placeholder="e.g. Online store"
                maxLength={120}
                required
                className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
              />
              {formError && (
                <p role="alert" className="mt-2 text-sm text-red-600">
                  {formError}
                </p>
              )}
              <div className="mt-5 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278c83] disabled:opacity-60"
                >
                  {saving ? "Creating..." : "Create store"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {selectedStore && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelectedStore(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="store-details-title"
            className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl"
          >
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 id="store-details-title" className="text-lg font-semibold text-slate-800">
                  {editingStore ? "Edit store" : "Store details"}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Review and update this store.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedStore(null)}
                aria-label="Close dialog"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X size={18} />
              </button>
            </div>
            {editingStore ? (
              <form onSubmit={(event) => void updateStore(event)}>
                <label htmlFor="edit-store-name" className="mb-1.5 block text-sm font-medium text-slate-700">
                  Store name
                </label>
                <input
                  id="edit-store-name"
                  autoFocus
                  value={editStoreName}
                  onChange={(event) => setEditStoreName(event.target.value)}
                  maxLength={120}
                  required
                  className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                />
                <label htmlFor="edit-store-channel" className="mb-1.5 mt-4 block text-sm font-medium text-slate-700">
                  Default channel
                </label>
                {selectedStore.channels?.some(
                  (channel) => channel.provider_type === "JAMBOBRIDGE",
                ) ? (
                  <select
                    id="edit-store-channel"
                    value={editDefaultChannelId}
                    onChange={(event) => setEditDefaultChannelId(event.target.value)}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                  >
                    {selectedStore.channels
                      .filter((channel) => channel.provider_type === "JAMBOBRIDGE")
                      .map((channel) => (
                        <option key={channel.id} value={channel.id}>
                          {channel.name}
                          {channel.id === selectedStore.defaultChannelId
                            ? " (current)"
                            : ""}
                        </option>
                      ))}
                  </select>
                ) : (
                  <button
                    type="button"
                    onClick={() => void assignDefaultChannel()}
                    disabled={assigningChannel}
                    className="inline-flex items-center gap-2 rounded-lg border border-[#31a69c]/40 px-3 py-2 text-sm font-medium text-[#278c83] hover:bg-[#31a69c]/10 disabled:opacity-60"
                  >
                    <Plus size={15} />
                    {assigningChannel ? "Assigning..." : "Assign JamboBridge channel"}
                  </button>
                )}
                {storeFormError && (
                  <p role="alert" className="mt-2 text-sm text-red-600">
                    {storeFormError}
                  </p>
                )}
                <div className="mt-5 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingStore(false)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingStore}
                    className="rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278c83] disabled:opacity-60"
                  >
                    {savingStore ? "Saving..." : "Save changes"}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <dl className="space-y-4 text-sm">
                  <div>
                    <dt className="text-slate-500">Store name</dt>
                    <dd className="mt-0.5 font-medium text-slate-800">{selectedStore.name}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Store ID</dt>
                    <dd className="mt-0.5 break-all font-mono text-xs text-slate-700">{selectedStore.id}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Store reference</dt>
                    <dd className="mt-0.5 break-all font-mono text-xs text-slate-700">{selectedStore.store_uuid}</dd>
                  </div>
                  <div>
                    <dt className="text-slate-500">Default channel</dt>
                    {selectedStore.channels?.find(
                      (channel) => channel.id === selectedStore.defaultChannelId,
                    ) ? (
                      <dd className="mt-1 inline-flex items-center gap-1.5 rounded-full bg-[#31a69c]/10 px-2.5 py-1 text-xs font-medium text-[#278c83]">
                        <Radio size={13} />
                        {selectedStore.channels.find(
                          (channel) => channel.id === selectedStore.defaultChannelId,
                        )?.name}
                      </dd>
                    ) : (
                      <dd className="mt-1">
                        <button
                          type="button"
                          onClick={() => void assignDefaultChannel()}
                          disabled={assigningChannel}
                          className="inline-flex items-center gap-2 rounded-lg border border-[#31a69c]/40 px-3 py-2 text-sm font-medium text-[#278c83] hover:bg-[#31a69c]/10 disabled:opacity-60"
                        >
                          <Plus size={15} />
                          {assigningChannel ? "Assigning..." : "Assign JamboBridge channel"}
                        </button>
                      </dd>
                    )}
                  </div>
                  {storeFormError && (
                    <p role="alert" className="text-sm text-red-600">
                      {storeFormError}
                    </p>
                  )}
                  <div className="grid grid-cols-2 gap-3">
                    <div><dt className="text-slate-500">Channels</dt><dd className="mt-0.5 font-medium">{selectedStore._count?.channels ?? 0}</dd></div>
                    <div><dt className="text-slate-500">Products</dt><dd className="mt-0.5 font-medium">{selectedStore._count?.products ?? 0}</dd></div>
                    <div><dt className="text-slate-500">Orders</dt><dd className="mt-0.5 font-medium">{selectedStore._count?.orders ?? 0}</dd></div>
                    <div><dt className="text-slate-500">Quotes</dt><dd className="mt-0.5 font-medium">{selectedStore._count?.quotes ?? 0}</dd></div>
                  </div>
                </dl>
                <div className="mt-5 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedStore(null)}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    Close
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setEditingStore(true);
                      setEditStoreName(selectedStore.name);
                      setEditDefaultChannelId(selectedStore.defaultChannelId ?? "");
                      setStoreFormError(null);
                    }}
                    className="inline-flex items-center gap-2 rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278c83]"
                  >
                    <Pencil size={15} />
                    Edit store
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
