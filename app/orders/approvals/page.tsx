"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Clock3, RefreshCw, Search, ShieldCheck, X } from "lucide-react";
import Swal from "sweetalert2";
import { apiFetch } from "../../api/client";
import { useLanguage } from "../../i18n/LanguageProvider";

type ApprovalStatus = "PENDING" | "APPROVED" | "REJECTED";
type Approval = {
  id: string;
  orderId: string;
  approverUserId: string;
  status: ApprovalStatus;
  decidedAt?: string | null;
  comment?: string | null;
  order?: {
    id: string;
    orderReference: string;
    order_total: number;
    currency: string | null;
    customer?: { name: string; email: string };
    store?: { name: string };
  };
  approver?: {
    firstName: string;
    lastName: string;
    email: string;
  };
};

type Filter = "ALL" | ApprovalStatus;
const filters: Filter[] = ["ALL", "PENDING", "APPROVED", "REJECTED"];

function errorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: string } } })
      .response;
    if (response?.data?.message) return response.data.message;
  }
  return error instanceof Error ? error.message : "Unable to complete the request.";
}

function amount(value: number, currency: string | null) {
  const numericValue = Number(value || 0);
  if (currency) {
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(numericValue);
    } catch {
      return `${currency} ${numericValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
    }
  }
  return numericValue.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

export default function OrderApprovalsPage() {
  const { t } = useLanguage();
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [workingId, setWorkingId] = useState<string | null>(null);

  const loadApprovals = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch.get(
        "/order-approvals?skip=0&take=100",
        { withCredentials: true },
      );
      const results: Approval[] = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : [];
      setApprovals(results);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadApprovals();
  }, [loadApprovals]);

  const counts = useMemo(
    () => ({
      ALL: approvals.length,
      PENDING: approvals.filter((approval) => approval.status === "PENDING").length,
      APPROVED: approvals.filter((approval) => approval.status === "APPROVED").length,
      REJECTED: approvals.filter((approval) => approval.status === "REJECTED").length,
    }),
    [approvals],
  );

  const visibleApprovals = useMemo(() => {
    const term = search.trim().toLowerCase();
    return approvals.filter((approval) => {
      if (filter !== "ALL" && approval.status !== filter) return false;
      if (!term) return true;
      return [
        approval.order?.orderReference,
        approval.order?.id,
        approval.order?.customer?.name,
        approval.order?.customer?.email,
        approval.order?.store?.name,
        approval.approver?.firstName,
        approval.approver?.lastName,
        approval.approver?.email,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [approvals, filter, search]);

  const decide = async (
    approval: Approval,
    status: Exclude<ApprovalStatus, "PENDING">,
  ) => {
    let comment: string | undefined;
    if (status === "REJECTED") {
      const result = await Swal.fire({
        title: "Reject order approval?",
        text: `Order ${approval.order?.orderReference || "—"} will be marked as rejected.`,
        input: "textarea",
        inputLabel: "Reason (optional)",
        inputPlaceholder: "Add a reason for the decision...",
        showCancelButton: true,
        confirmButtonText: "Reject order",
        confirmButtonColor: "#e11d48",
        cancelButtonText: "Cancel",
      });
      if (!result.isConfirmed) return;
      comment = typeof result.value === "string" ? result.value.trim() : undefined;
    } else {
      const result = await Swal.fire({
        title: "Approve this order?",
        text: `Order ${approval.order?.orderReference || "—"} will be marked as approved.`,
        icon: "question",
        showCancelButton: true,
        confirmButtonText: "Approve order",
        confirmButtonColor: "#31a69c",
        cancelButtonText: "Cancel",
      });
      if (!result.isConfirmed) return;
    }

    setWorkingId(approval.id);
    try {
      await apiFetch.patch(
        `/order-approvals/${approval.id}/status`,
        { status, comment },
        { withCredentials: true },
      );
      await loadApprovals();
      await Swal.fire(
        status === "APPROVED" ? "Order approved" : "Order rejected",
        "The approval decision has been saved.",
        "success",
      );
    } catch (actionError) {
      Swal.fire("Could not update approval", errorMessage(actionError), "error");
    } finally {
      setWorkingId(null);
    }
  };

  return (
    <main className="mx-auto max-w-7xl p-5 md:p-8">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 text-sm font-medium text-[#31a69c]">Sales</p>
          <h1 className="text-2xl font-semibold text-slate-800">{t("approvalsTitle")}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("approvalsPageDescription")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadApprovals()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          {t("refresh")}
        </button>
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
            onClick={() => void loadApprovals()}
          >
            Try again
          </button>
        </div>
      )}

      <section className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {filters.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setFilter(item)}
            className={`rounded-xl border bg-white p-4 text-left shadow-sm transition hover:border-[#31a69c]/60 ${
              filter === item
                ? "border-[#31a69c] ring-2 ring-[#31a69c]/15"
                : "border-slate-200"
            }`}
          >
            <span className="text-xs font-medium uppercase tracking-wide text-slate-500">
              {item === "ALL" ? "All approvals" : item}
            </span>
            {loading ? (
              <span className="mt-2 block h-7 w-12 animate-pulse rounded bg-slate-100" />
            ) : (
              <span className="mt-1 block text-2xl font-semibold text-slate-800">
                {counts[item]}
              </span>
            )}
          </button>
        ))}
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-medium text-slate-800">
              {filter === "ALL" ? "Approval queue" : `${filter.toLowerCase()} approvals`}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Showing up to 100 approvals for your company.
            </p>
          </div>
          <label className="relative block w-full sm:max-w-xs">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order or approver..."
              className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
            />
          </label>
        </div>

        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3].map((item) => (
              <div key={item} className="h-14 animate-pulse rounded-lg bg-slate-100" />
            ))}
          </div>
        ) : visibleApprovals.length === 0 ? (
          <div className="px-6 py-16 text-center">
            {filter === "PENDING" ? (
              <Clock3 className="mx-auto mb-3 text-slate-300" size={38} />
            ) : (
              <ShieldCheck className="mx-auto mb-3 text-slate-300" size={38} />
            )}
            <h3 className="font-medium text-slate-700">
              {search ? "No matching approvals" : "No approvals found"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {search
                ? "Try another order, customer, or approver."
                : filter === "PENDING"
                  ? "There are no pending order approvals to review."
                  : "Order approvals will appear here when assigned."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-220 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Store</th>
                  <th className="px-4 py-3 font-medium">Approver</th>
                  <th className="px-4 py-3 text-right font-medium">Total</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Decision note</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleApprovals.map((approval) => (
                  <tr key={approval.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-4 font-medium text-slate-800">
                      {approval.order?.orderReference || "—"}
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-medium text-slate-700">
                        {approval.order?.customer?.name || "Customer"}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {approval.order?.customer?.email || ""}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {approval.order?.store?.name || "Store"}
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-medium text-slate-700">
                        {approval.approver
                          ? `${approval.approver.firstName} ${approval.approver.lastName}`.trim()
                          : "Approver"}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {approval.approver?.email || ""}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-right font-semibold text-slate-800">
                      {amount(
                        approval.order?.order_total ?? 0,
                        approval.order?.currency ?? null,
                      )}
                    </td>
                    <td className="px-4 py-4">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${
                          approval.status === "PENDING"
                            ? "bg-amber-100 text-amber-800"
                            : approval.status === "APPROVED"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-rose-100 text-rose-700"
                        }`}
                      >
                        {approval.status.toLowerCase()}
                      </span>
                      {approval.decidedAt && (
                        <div className="mt-1 text-xs text-slate-500">
                          {new Date(approval.decidedAt).toLocaleDateString()}
                        </div>
                      )}
                    </td>
                    <td className="max-w-48 px-4 py-4 text-slate-600">
                      <span className="line-clamp-2">{approval.comment || "—"}</span>
                    </td>
                    <td className="px-4 py-3">
                      {approval.status === "PENDING" ? (
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            title="Approve order"
                            aria-label="Approve order"
                            disabled={workingId === approval.id}
                            onClick={() => void decide(approval, "APPROVED")}
                            className="rounded-lg bg-emerald-50 p-2 text-emerald-700 hover:bg-emerald-100 disabled:opacity-60"
                          >
                            <Check size={16} />
                          </button>
                          <button
                            type="button"
                            title="Reject order"
                            aria-label="Reject order"
                            disabled={workingId === approval.id}
                            onClick={() => void decide(approval, "REJECTED")}
                            className="rounded-lg bg-rose-50 p-2 text-rose-700 hover:bg-rose-100 disabled:opacity-60"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ) : (
                        <div className="text-right text-xs text-slate-400">Final</div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
