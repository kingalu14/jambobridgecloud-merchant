"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Users,
  Plus,
  RefreshCw,
  Search,
  UserPlus,
  UserRound,
  X,
  Trash2,
  UsersRound,
} from "lucide-react";
import { apiFetch } from "../../api/client";
import { useLanguage } from "../../i18n/LanguageProvider";

type CustomerType = "ORGANIZATION" | "PERSON";
type PaymentTerm = { id: string; name: string; netDays: number };
type Group = {
  id: string;
  name: string;
  paymentTermId?: string | null;
  paymentTerm?: PaymentTerm | null;
  _count?: { customers: number };
};
type Customer = {
  id: string;
  customer_uuid: string;
  name: string;
  email: string;
  type: CustomerType;
};
type Membership = {
  id: string;
  customerId: string;
  customer?: Customer;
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

export default function CustomerGroupsPage() {
  const { t } = useLanguage();
  const [groups, setGroups] = useState<Group[]>([]);
  const [paymentTerms, setPaymentTerms] = useState<PaymentTerm[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [members, setMembers] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);
  const [membersLoading, setMembersLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [memberError, setMemberError] = useState<string | null>(null);
  const [groupSearch, setGroupSearch] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [groupName, setGroupName] = useState("");
  const [savingGroup, setSavingGroup] = useState(false);
  const [savingGroupTerm, setSavingGroupTerm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerOptions, setCustomerOptions] = useState<Customer[]>([]);
  const [selectedCustomerId, setSelectedCustomerId] = useState("");
  const [customerLoading, setCustomerLoading] = useState(false);
  const [savingMember, setSavingMember] = useState(false);
  const [removingCustomerId, setRemovingCustomerId] = useState<string | null>(
    null,
  );

  const selectedGroup = groups.find((group) => group.id === selectedGroupId) ?? null;
  const memberIds = useMemo(
    () => new Set(members.map((membership) => membership.customerId)),
    [members],
  );
  const availableCustomers = customerOptions.filter(
    (customer) => !memberIds.has(customer.id),
  );
  const visibleGroups = groups.filter((group) =>
    group.name.toLowerCase().includes(groupSearch.trim().toLowerCase()),
  );

  const loadGroups = useCallback(async (preferredId?: string | null) => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch.get("/customer-groups?skip=0&take=100", {
        withCredentials: true,
      });
      const data: Group[] = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : [];
      setGroups(data);
      setSelectedGroupId((current) => {
        const nextId = preferredId ?? current;
        return data.some((group) => group.id === nextId)
          ? nextId
          : (data[0]?.id ?? null);
      });
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMembers = useCallback(async (groupId: string) => {
    setMembersLoading(true);
    setMemberError(null);
    try {
      const response = await apiFetch.get(
        `/customer-groups/${groupId}/customers`,
        { withCredentials: true },
      );
      const data: Membership[] = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : [];
      setMembers(data);
    } catch (loadError) {
      setMemberError(errorMessage(loadError));
    } finally {
      setMembersLoading(false);
    }
  }, []);

  const loadCustomerOptions = useCallback(async (search: string) => {
    setCustomerLoading(true);
    try {
      const query = new URLSearchParams({ skip: "0", take: "100" });
      if (search.trim()) query.set("name", search.trim());
      const response = await apiFetch.get(`/customers?${query.toString()}`, {
        withCredentials: true,
      });
      const data: Customer[] = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : [];
      setCustomerOptions(data);
    } catch (loadError) {
      setMemberError(errorMessage(loadError));
      setCustomerOptions([]);
    } finally {
      setCustomerLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadGroups();
  }, [loadGroups]);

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

  useEffect(() => {
    if (selectedGroupId) {
      void loadMembers(selectedGroupId);
    } else {
      setMembers([]);
    }
  }, [selectedGroupId, loadMembers]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadCustomerOptions(customerSearch);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [customerSearch, loadCustomerOptions]);

  const createGroup = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const name = groupName.trim();
    setFormError(null);
    if (!name) {
      setFormError("Enter a name for this group.");
      return;
    }
    setSavingGroup(true);
    try {
      const response = await apiFetch.post(
        "/customer-groups",
        { name },
        { withCredentials: true },
      );
      const created = response.data as Group;
      setGroupName("");
      setShowCreate(false);
      await loadGroups(created.id);
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setSavingGroup(false);
    }
  };

  const addCustomer = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!selectedGroupId || !selectedCustomerId) return;
    setMemberError(null);
    setSavingMember(true);
    try {
      await apiFetch.post(
        `/customer-groups/${selectedGroupId}/customers`,
        { customerId: selectedCustomerId },
        { withCredentials: true },
      );
      setSelectedCustomerId("");
      await Promise.all([loadMembers(selectedGroupId), loadGroups(selectedGroupId)]);
    } catch (saveError) {
      setMemberError(errorMessage(saveError));
    } finally {
      setSavingMember(false);
    }
  };

  const removeCustomer = async (customerId: string) => {
    if (!selectedGroupId) return;
    setMemberError(null);
    setRemovingCustomerId(customerId);
    try {
      await apiFetch.delete(
        `/customer-groups/${selectedGroupId}/customers/${customerId}`,
        { withCredentials: true },
      );
      await Promise.all([loadMembers(selectedGroupId), loadGroups(selectedGroupId)]);
    } catch (removeError) {
      setMemberError(errorMessage(removeError));
    } finally {
      setRemovingCustomerId(null);
    }
  };

  const updateGroupPaymentTerm = async (paymentTermId: string | null) => {
    if (!selectedGroup) return;
    setError(null);
    setSavingGroupTerm(true);
    try {
      const response = await apiFetch.patch(
        `/customer-groups/${encodeURIComponent(selectedGroup.id)}/payment-term`,
        { paymentTermId },
        { withCredentials: true },
      );
      const updated = response.data as Group;
      setGroups((current) =>
        current.map((group) => group.id === updated.id ? updated : group),
      );
    } catch (updateError) {
      setError(errorMessage(updateError));
    } finally {
      setSavingGroupTerm(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl p-5 md:p-8">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 text-sm font-medium text-[#31a69c]">Relationships</p>
          <h1 className="text-2xl font-semibold text-slate-800">{t("customerGroupsTitle")}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("customerGroupsDescription")}
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void loadGroups()}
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
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#278c83]"
          >
            <Plus size={16} />
            {t("createGroup")}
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
            onClick={() => void loadGroups()}
          >
            Try again
          </button>
        </div>
      )}

      <section className="grid gap-5 lg:grid-cols-[320px_minmax(0,1fr)]">
        <aside className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-medium text-slate-800">Groups</h2>
              <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
                {groups.length}
              </span>
            </div>
            <label className="relative block">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={groupSearch}
                onChange={(event) => setGroupSearch(event.target.value)}
                placeholder="Search groups"
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
              />
            </label>
          </div>
          {loading ? (
            <div className="space-y-2 p-3">
              {[0, 1, 2].map((item) => (
                <div key={item} className="h-16 animate-pulse rounded-lg bg-slate-100" />
              ))}
            </div>
          ) : visibleGroups.length === 0 ? (
            <div className="px-5 py-12 text-center">
              <UsersRound className="mx-auto mb-3 text-slate-300" size={34} />
              <p className="text-sm font-medium text-slate-700">
                {groupSearch ? "No matching groups" : "No groups yet"}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {groupSearch
                  ? "Try another group name."
                  : "Create a group to organize your customers."}
              </p>
            </div>
          ) : (
            <div className="space-y-1 p-2">
              {visibleGroups.map((group) => (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => setSelectedGroupId(group.id)}
                  className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left transition ${
                    group.id === selectedGroupId
                      ? "bg-[#31a69c]/10 text-[#247d76]"
                      : "text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-500">
                      <Users size={17} />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">
                        {group.name}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {group._count?.customers ?? 0} customers
                      </span>
                    </span>
                  </span>
                  <span className="text-xs text-slate-400">›</span>
                </button>
              ))}
            </div>
          )}
        </aside>

        <section className="min-h-100 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          {!selectedGroup ? (
            <div className="flex min-h-100 flex-col items-center justify-center px-6 text-center">
              <UsersRound className="mb-3 text-slate-300" size={42} />
              <h2 className="font-medium text-slate-700">
                {groups.length ? "Select a group" : "Start with your first group"}
              </h2>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                {groups.length
                  ? "Choose a group to review and manage its members."
                  : "Groups help you keep related customers organized."}
              </p>
              {!groups.length && (
                <button
                  type="button"
                  onClick={() => setShowCreate(true)}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278c83]"
                >
                  <Plus size={16} />
                  Create group
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-4 border-b border-slate-100 p-5 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#31a69c]/10 text-[#278c83]">
                    <UsersRound size={21} />
                  </span>
                  <div className="min-w-0">
                    <h2 className="truncate text-lg font-semibold text-slate-800">
                      {selectedGroup.name}
                    </h2>
                    <p className="mt-0.5 text-sm text-slate-500">
                      {members.length} {members.length === 1 ? "member" : "members"}
                    </p>
                  </div>
                </div>
                <label className="block text-sm font-medium text-slate-700 sm:w-64">
                  Group default payment term
                  <select
                    value={selectedGroup.paymentTermId ?? ""}
                    disabled={savingGroupTerm}
                    onChange={(event) =>
                      void updateGroupPaymentTerm(event.target.value || null)
                    }
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#31a69c] disabled:opacity-60"
                  >
                    <option value="">No group default</option>
                    {paymentTerms.map((term) => (
                      <option key={term.id} value={term.id}>
                        {term.name} · Net {term.netDays}
                      </option>
                    ))}
                  </select>
                  <span className="mt-1 block text-xs font-normal text-slate-500">
                    Applies to members without an individual override.
                  </span>
                </label>
                <form
                  onSubmit={(event) => void addCustomer(event)}
                  className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row"
                >
                  <label className="sr-only" htmlFor="customer-search">
                    Search customers to add
                  </label>
                  <input
                    id="customer-search"
                    value={customerSearch}
                    onChange={(event) => {
                      setCustomerSearch(event.target.value);
                      setSelectedCustomerId("");
                    }}
                    placeholder="Find a customer"
                    className="min-w-0 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20 sm:w-48"
                  />
                  <label className="sr-only" htmlFor="customer-to-add">
                    Select customer to add
                  </label>
                  <select
                    id="customer-to-add"
                    value={selectedCustomerId}
                    onChange={(event) => setSelectedCustomerId(event.target.value)}
                    disabled={customerLoading || availableCustomers.length === 0}
                    className="min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-[#31a69c] disabled:bg-slate-50 sm:w-52"
                  >
                    <option value="">
                      {customerLoading
                        ? "Searching..."
                        : availableCustomers.length
                          ? "Select customer"
                          : "No available customers"}
                    </option>
                    {availableCustomers.map((customer) => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name} · {customer.email}
                      </option>
                    ))}
                  </select>
                  <button
                    type="submit"
                    disabled={!selectedCustomerId || savingMember}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#31a69c] px-3 py-2 text-sm font-semibold text-white hover:bg-[#278c83] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <UserPlus size={16} />
                    {savingMember ? "Adding..." : "Add"}
                  </button>
                </form>
              </div>

              {memberError && (
                <div
                  role="alert"
                  className="mx-5 mt-4 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
                >
                  <span>{memberError}</span>
                  <button
                    type="button"
                    onClick={() => void loadMembers(selectedGroup.id)}
                    className="shrink-0 font-medium underline"
                  >
                    Retry
                  </button>
                </div>
              )}

              <div className="p-5">
                {membersLoading ? (
                  <div className="space-y-3">
                    {[0, 1, 2].map((item) => (
                      <div key={item} className="h-16 animate-pulse rounded-lg bg-slate-100" />
                    ))}
                  </div>
                ) : members.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-200 px-5 py-14 text-center">
                    <UserRound className="mx-auto mb-3 text-slate-300" size={36} />
                    <h3 className="font-medium text-slate-700">No customers in this group</h3>
                    <p className="mt-1 text-sm text-slate-500">
                      Search for a customer above to add the first member.
                    </p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-130 text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="rounded-l-lg px-4 py-3 font-medium">Customer</th>
                          <th className="px-4 py-3 font-medium">Type</th>
                          <th className="rounded-r-lg px-4 py-3 text-right font-medium">
                            Action
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {members.map((membership) => {
                          const customer = membership.customer;
                          return (
                            <tr key={membership.id}>
                              <td className="px-4 py-3">
                                <p className="font-medium text-slate-800">
                                  {customer?.name ?? "Customer"}
                                </p>
                                <p className="mt-0.5 text-xs text-slate-500">
                                  {customer?.email ?? ""}
                                </p>
                              </td>
                              <td className="px-4 py-3 text-slate-600">
                                {customer?.type === "PERSON" ? "Person" : "Organization"}
                              </td>
                              <td className="px-4 py-3 text-right">
                                <button
                                  type="button"
                                  onClick={() => void removeCustomer(membership.customerId)}
                                  disabled={removingCustomerId === membership.customerId}
                                  aria-label={`Remove ${customer?.name ?? "customer"} from group`}
                                  className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:bg-red-50 hover:text-red-600 disabled:opacity-50"
                                >
                                  <Trash2 size={14} />
                                  {removingCustomerId === membership.customerId
                                    ? "Removing..."
                                    : "Remove"}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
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
            aria-labelledby="create-group-title"
            className="w-full max-w-md rounded-xl bg-white p-5 shadow-xl"
          >
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2 id="create-group-title" className="text-lg font-semibold text-slate-800">
                  Create customer group
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Give this customer segment a clear name.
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
            <form onSubmit={(event) => void createGroup(event)}>
              <label htmlFor="group-name" className="mb-1.5 block text-sm font-medium text-slate-700">
                Group name
              </label>
              <input
                id="group-name"
                autoFocus
                value={groupName}
                onChange={(event) => setGroupName(event.target.value)}
                placeholder="e.g. Wholesale partners"
                maxLength={100}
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
                  disabled={savingGroup}
                  className="rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278c83] disabled:opacity-60"
                >
                  {savingGroup ? "Creating..." : "Create group"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
