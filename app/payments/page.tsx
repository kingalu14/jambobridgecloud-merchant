"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CreditCard, Plus, RefreshCw, Search, X } from "lucide-react";
import { apiFetch } from "../api/client";
import { useLanguage } from "../i18n/LanguageProvider";

type Order = {
  id: string;
  orderReference: string;
  customerId: string;
  currency: string | null;
  order_total: number;
  paidTotal: number;
  discountTotal: number;
  createdAt: string;
  paymentDueAt?: string | null;
  paymentTerm?: { id: string; name: string; netDays: number } | null;
  paymentDiscountPercent?: number | null;
  paymentDiscountDays?: number | null;
  customer?: { id: string; name: string; email: string };
  invoices?: Array<{
    id: string;
    invoiceNumber: string;
    label: string;
    amount: number;
    currency: string;
    paidTotal: number;
    status: string;
    dueAt: string | null;
    discountPercent: number | null;
    discountDueAt: string | null;
  }>;
};
type Payment = {
  id: string;
  orderId: string;
  amount: number;
  discountAmount: number;
  paidAt: string;
  method: string;
  reference: string | null;
  notes: string | null;
  order?: {
    id: string;
    orderReference: string;
    order_total: number;
    currency: string | null;
    paymentDiscountPercent?: number | null;
    paymentDiscountDays?: number | null;
    customer?: { id: string; name: string; email: string };
  };
};
type Filter = "ALL" | "OUTSTANDING" | "PAID";

function errorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: string } } })
      .response;
    if (response?.data?.message) return response.data.message;
  }
  return error instanceof Error
    ? error.message
    : "Unable to complete the request.";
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

function totalsByCurrency(
  entries: Array<{ amount: number; currency: string | null }>,
) {
  const totals = new Map<string, number>();
  entries.forEach((entry) => {
    const currency = entry.currency || "Other";
    totals.set(currency, (totals.get(currency) ?? 0) + entry.amount);
  });
  return (
    Array.from(totals, ([currency, total]) =>
      currency === "Other"
        ? total.toLocaleString(undefined, { maximumFractionDigits: 2 })
        : amount(total, currency),
    ).join(" · ") || "0"
  );
}

function earlyPaymentDiscount(
  order: Order,
  paidAt: string,
  creditedBeforePayment: number,
) {
  const percent = order.paymentDiscountPercent;
  const days = order.paymentDiscountDays;
  if (percent == null || days == null || percent <= 0 || days <= 0) return 0;

  const paymentDate = new Date(`${paidAt}T12:00:00Z`);
  const orderDate = new Date(order.createdAt);
  const deadline = new Date(orderDate);
  deadline.setUTCDate(deadline.getUTCDate() + days);
  if (
    Number.isNaN(paymentDate.getTime()) ||
    paymentDate < orderDate ||
    paymentDate > deadline
  ) {
    return 0;
  }

  const discount = Math.round(order.order_total * percent) / 100;
  const remaining = order.order_total - creditedBeforePayment;
  return discount > 0 && discount < remaining ? discount : 0;
}

export default function PaymentsPage() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const notificationInvoiceId = searchParams.get("invoiceId");
  const [orders, setOrders] = useState<Order[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("ALL");
  const [search, setSearch] = useState("");
  const [recordOrder, setRecordOrder] = useState<Order | null>(null);
  const [saving, setSaving] = useState(false);
  const [updatingInvoiceId, setUpdatingInvoiceId] = useState<string | null>(
    null,
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [form, setForm] = useState({
    amount: "",
    paidAt: new Date().toISOString().slice(0, 10),
    method: "BANK_TRANSFER",
    invoiceId: "",
    reference: "",
    notes: "",
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [orderResponse, paymentResponse] = await Promise.all([
        apiFetch.get("/payments/balances?skip=0&take=100", {
          withCredentials: true,
        }),
        apiFetch.get("/payments?skip=0&take=500", { withCredentials: true }),
      ]);
      const orderData: Order[] = Array.isArray(orderResponse.data)
        ? orderResponse.data
        : Array.isArray(orderResponse.data?.data)
          ? orderResponse.data.data
          : [];
      const paymentData: Payment[] = Array.isArray(paymentResponse.data)
        ? paymentResponse.data
        : Array.isArray(paymentResponse.data?.data)
          ? paymentResponse.data.data
          : [];
      setOrders(orderData);
      setPayments(paymentData);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const paidByOrder = useMemo(() => {
    const totals = new Map<string, number>();
    orders.forEach((order) => {
      totals.set(order.id, Number(order.paidTotal || 0));
    });
    return totals;
  }, [orders]);

  const orderBalances = useMemo(
    () =>
      orders.map((order) => {
        const paid = paidByOrder.get(order.id) ?? 0;
        return {
          order,
          paid,
          discount: Number(order.discountTotal || 0),
          balance: Math.max(
            0,
            Number(order.order_total || 0) -
              paid -
              Number(order.discountTotal || 0),
          ),
        };
      }),
    [orders, paidByOrder],
  );

  const visibleOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    return orderBalances.filter(({ order, balance }) => {
      if (filter === "OUTSTANDING" && balance <= 0.005) return false;
      if (filter === "PAID" && balance > 0.005) return false;
      if (!term) return true;
      return [
        order.orderReference,
        order.id,
        order.customer?.name,
        order.customer?.email,
      ]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(term));
    });
  }, [filter, orderBalances, search]);

  useEffect(() => {
    if (loading || !notificationInvoiceId) return;
    const invoiceExists = visibleOrders.some(({ order }) =>
      order.invoices?.some((invoice) => invoice.id === notificationInvoiceId),
    );
    if (!invoiceExists) return;
    const frame = window.requestAnimationFrame(() => {
      const target = document.getElementById(
        `invoice-${notificationInvoiceId}`,
      );
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      target?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [loading, notificationInvoiceId, visibleOrders]);

  const startRecording = (order: Order) => {
    const paid = Number(order.paidTotal || 0);
    const discountTotal = Number(order.discountTotal || 0);
    const paidAt = new Date().toISOString().slice(0, 10);
    const remaining = Math.max(
      0,
      Number(order.order_total || 0) - paid - discountTotal,
    );
    const discount = earlyPaymentDiscount(order, paidAt, paid + discountTotal);
    const invoice = order.invoices?.find(
      (item) =>
        item.status !== "PAID" &&
        item.dueAt !== null &&
        item.amount > item.paidTotal,
    );
    setRecordOrder(order);
    setFormError(null);
    setProofFile(null);
    setForm({
      amount: invoice
        ? Math.max(0, invoice.amount - invoice.paidTotal).toFixed(2)
        : Math.max(0, remaining - discount).toFixed(2),
      paidAt,
      method: "BANK_TRANSFER",
      invoiceId: invoice?.id ?? "",
      reference: "",
      notes: "",
    });
  };

  const recordPayment = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!recordOrder) return;
    setFormError(null);
    const paymentAmount = Number(form.amount);
    if (!Number.isFinite(paymentAmount) || paymentAmount <= 0) {
      setFormError("Enter a payment amount greater than zero.");
      return;
    }
    if (!form.reference.trim() || !form.notes.trim() || !proofFile) {
      setFormError("Enter a reference and notes, and attach payment proof.");
      return;
    }
    setSaving(true);
    try {
      const upload = new FormData();
      upload.append("file", proofFile);
      upload.append("type", "document");
      const proofResponse = await apiFetch.post("/media/upload", upload, {
        withCredentials: true,
        headers: { "Content-Type": "multipart/form-data" },
      });
      const proofAttachmentId = proofResponse.data?.id;
      if (typeof proofAttachmentId !== "string") {
        throw new Error("Payment proof upload completed without a media ID.");
      }
      await apiFetch.post(
        "/payments",
        {
          orderId: recordOrder.id,
          ...(form.invoiceId ? { invoiceId: form.invoiceId } : {}),
          proofAttachmentId,
          amount: paymentAmount,
          paidAt: form.paidAt
            ? new Date(`${form.paidAt}T12:00:00`).toISOString()
            : undefined,
          method: form.method,
          reference: form.reference.trim() || undefined,
          notes: form.notes.trim() || undefined,
        },
        { withCredentials: true },
      );
      setRecordOrder(null);
      await loadData();
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const markInvoiceDue = async (invoiceId: string) => {
    setUpdatingInvoiceId(invoiceId);
    setError(null);
    try {
      await apiFetch.patch(
        `/payments/invoices/${encodeURIComponent(invoiceId)}/due`,
        {},
        { withCredentials: true },
      );
      await loadData();
      window.dispatchEvent(new Event("merchant-notifications-updated"));
    } catch (updateError) {
      setError(errorMessage(updateError));
    } finally {
      setUpdatingInvoiceId(null);
    }
  };

  return (
    <main className="mx-auto max-w-7xl p-5 md:p-8">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 text-sm font-medium text-[#31a69c]">
            {t("finance")}
          </p>
          <h1 className="text-2xl font-semibold text-slate-800">
            {t("payments")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("paymentsDescription")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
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
            className="font-medium underline"
            onClick={() => void loadData()}
          >
            {t("tryAgain")}
          </button>
        </div>
      )}

      <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          {
            label: "Payment records loaded",
            value: payments.length.toLocaleString(),
          },
          {
            label: "Payments received",
            value: totalsByCurrency(
              orderBalances.map(({ order, paid }) => ({
                amount: paid,
                currency: order.currency,
              })),
            ),
          },
          {
            label: "Outstanding after discounts",
            value: totalsByCurrency(
              orderBalances.map(({ order, balance }) => ({
                amount: balance,
                currency: order.currency,
              })),
            ),
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
          >
            <p className="text-sm text-slate-500">{card.label}</p>
            {loading ? (
              <div className="mt-2 h-7 w-24 animate-pulse rounded bg-slate-100" />
            ) : (
              <p className="mt-1 text-2xl font-semibold text-slate-800">
                {card.value}
              </p>
            )}
          </div>
        ))}
      </section>

      <section className="mb-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-medium text-slate-800">Order balances</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Balances include recorded payments and earned early-payment
              discounts; this page loads at most 100 orders.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <div className="flex rounded-lg border border-slate-200 p-1">
              {(["ALL", "OUTSTANDING", "PAID"] as Filter[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setFilter(item)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium ${
                    filter === item
                      ? "bg-[#31a69c]/10 text-[#247d76]"
                      : "text-slate-500 hover:bg-slate-50"
                  }`}
                >
                  {item === "ALL"
                    ? "All orders"
                    : item === "OUTSTANDING"
                      ? "Outstanding"
                      : "Paid"}
                </button>
              ))}
            </div>
            <label className="relative block w-full sm:w-64">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search order or customer..."
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
              />
            </label>
          </div>
        </div>
        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-14 animate-pulse rounded-lg bg-slate-100"
              />
            ))}
          </div>
        ) : visibleOrders.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <CreditCard className="mx-auto mb-3 text-slate-300" size={38} />
            <h3 className="font-medium text-slate-700">
              {search ? "No matching orders" : "No orders in this view"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              {search
                ? "Try a different order or customer search."
                : "Orders with balances will appear here."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-190 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Payment terms / due</th>
                  <th className="px-4 py-3 text-right font-medium">
                    Order total
                  </th>
                  <th className="px-4 py-3 text-right font-medium">Paid</th>
                  <th className="px-4 py-3 text-right font-medium">Discount</th>
                  <th className="px-4 py-3 text-right font-medium">Balance</th>
                  <th className="px-4 py-3 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleOrders.map(({ order, paid, discount, balance }) => (
                  <tr key={order.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-4 font-medium text-slate-800">
                      {order.orderReference}
                    </td>
                    <td className="px-4 py-4">
                      <div className="font-medium text-slate-700">
                        {order.customer?.name || "Customer"}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {order.customer?.email || ""}
                      </div>
                    </td>
                    <td className="px-4 py-4 text-slate-600">
                      {order.paymentTerm ? (
                        <>
                          <div className="font-medium">
                            {order.paymentTerm.name} ·{" "}
                            {order.paymentTerm.netDays === 0
                              ? "Due on receipt"
                              : `Net ${order.paymentTerm.netDays}`}
                          </div>
                          {order.paymentDiscountPercent != null &&
                            order.paymentDiscountDays != null && (
                              <div className="mt-0.5 text-xs text-emerald-700">
                                {order.paymentDiscountPercent}% off if paid
                                within {order.paymentDiscountDays} days
                              </div>
                            )}
                          <div className="mt-0.5 text-xs text-slate-500">
                            Due{" "}
                            {order.paymentDueAt
                              ? new Date(
                                  order.paymentDueAt,
                                ).toLocaleDateString()
                              : "date unavailable"}
                          </div>
                        </>
                      ) : (
                        <span className="text-xs text-slate-500">
                          Payment before shipping
                        </span>
                      )}
                      {order.invoices
                        ?.filter(
                          (invoice) =>
                            !invoice.dueAt && invoice.status !== "PAID",
                        )
                        .map((invoice) => (
                          <div
                            className={`mt-2 rounded-md p-1 text-xs${notificationInvoiceId === invoice.id ? " ring-2 ring-teal-500 ring-offset-2 scroll-mt-24" : ""}`}
                            id={`invoice-${invoice.id}`}
                            key={invoice.id}
                            tabIndex={-1}
                          >
                            <span className="mr-2">
                              {invoice.invoiceNumber}: {invoice.label}
                            </span>
                            <button
                              type="button"
                              disabled={updatingInvoiceId === invoice.id}
                              onClick={() => void markInvoiceDue(invoice.id)}
                              className="font-semibold text-[#247d76] underline disabled:opacity-50"
                            >
                              {updatingInvoiceId === invoice.id
                                ? "Updating..."
                                : "Confirm milestone"}
                            </button>
                          </div>
                        ))}
                      {order.invoices
                        ?.filter(
                          (invoice) =>
                            invoice.discountPercent != null &&
                            invoice.discountDueAt != null &&
                            invoice.status !== "PAID",
                        )
                        .map((invoice) => (
                          <div
                            key={`${invoice.id}-discount`}
                            className="mt-1 text-xs text-emerald-700"
                          >
                            {invoice.label}: {invoice.discountPercent}%
                            early-payment discount until{" "}
                            {new Date(
                              invoice.discountDueAt!,
                            ).toLocaleDateString()}
                          </div>
                        ))}
                    </td>
                    <td className="px-4 py-4 text-right text-slate-700">
                      {amount(order.order_total, order.currency)}
                    </td>
                    <td className="px-4 py-4 text-right text-slate-700">
                      {amount(paid, order.currency)}
                    </td>
                    <td className="px-4 py-4 text-right text-emerald-700">
                      {amount(discount, order.currency)}
                    </td>
                    <td
                      className={`px-4 py-4 text-right font-semibold ${balance > 0.005 ? "text-amber-700" : "text-emerald-700"}`}
                    >
                      {amount(balance, order.currency)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {balance > 0.005 &&
                      (!order.invoices?.length ||
                        order.invoices.some(
                          (invoice) =>
                            invoice.dueAt !== null &&
                            invoice.status !== "PAID" &&
                            invoice.amount > invoice.paidTotal,
                        )) ? (
                        <button
                          type="button"
                          onClick={() => startRecording(order)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#31a69c] px-3 py-2 text-xs font-semibold text-white hover:bg-[#278c83]"
                        >
                          <Plus size={14} /> Record external payment
                        </button>
                      ) : (
                        <span className="text-xs font-medium text-slate-500">
                          {balance > 0.005
                            ? "No invoice currently due"
                            : "Paid in full"}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-4">
          <h2 className="font-medium text-slate-800">Payment ledger</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Most recent 500 payment records.
          </p>
        </div>
        {loading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className="h-12 animate-pulse rounded-lg bg-slate-100"
              />
            ))}
          </div>
        ) : payments.length === 0 ? (
          <div className="px-6 py-10 text-center text-sm text-slate-500">
            No payments recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-190 text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Date</th>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 font-medium">Customer</th>
                  <th className="px-4 py-3 font-medium">Method</th>
                  <th className="px-4 py-3 font-medium">Reference</th>
                  <th className="px-4 py-3 text-right font-medium">Amount</th>
                  <th className="px-4 py-3 text-right font-medium">Discount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((payment) => (
                  <tr key={payment.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 text-slate-600">
                      {new Date(payment.paidAt).toLocaleDateString()}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800">
                      {payment.order?.orderReference || "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-700">
                      {payment.order?.customer?.name || "Customer"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {payment.method.replaceAll("_", " ")}
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {payment.reference || "—"}
                    </td>
                    <td className="px-4 py-3 text-right font-semibold text-slate-800">
                      {amount(payment.amount, payment.order?.currency ?? null)}
                    </td>
                    <td className="px-4 py-3 text-right font-medium text-emerald-700">
                      {payment.discountAmount > 0
                        ? amount(
                            payment.discountAmount,
                            payment.order?.currency ?? null,
                          )
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {recordOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving)
              setRecordOrder(null);
          }}
        >
          <form
            onSubmit={recordPayment}
            role="dialog"
            aria-modal="true"
            aria-labelledby="record-payment-title"
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl"
          >
            <div className="mb-5 flex items-start justify-between">
              <div>
                <h2
                  id="record-payment-title"
                  className="text-lg font-semibold text-slate-800"
                >
                  Record external payment
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {recordOrder.orderReference} ·{" "}
                  {recordOrder.customer?.name || "Customer"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRecordOrder(null)}
                disabled={saving}
                aria-label="Close"
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={18} />
              </button>
            </div>
            {formError && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {formError}
              </div>
            )}
            <div className="grid gap-4 sm:grid-cols-2">
              {(recordOrder.invoices?.length ?? 0) > 0 && (
                <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
                  Invoice
                  <select
                    required
                    value={form.invoiceId}
                    onChange={(event) => {
                      const invoice = recordOrder.invoices?.find(
                        (item) => item.id === event.target.value,
                      );
                      setForm((current) => ({
                        ...current,
                        invoiceId: event.target.value,
                        amount: invoice
                          ? Math.max(
                              0,
                              invoice.amount - invoice.paidTotal,
                            ).toFixed(2)
                          : "",
                      }));
                    }}
                    className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm"
                  >
                    {recordOrder.invoices
                      ?.filter(
                        (invoice) =>
                          invoice.dueAt !== null &&
                          invoice.status !== "PAID" &&
                          invoice.amount > invoice.paidTotal,
                      )
                      .map((invoice) => (
                        <option key={invoice.id} value={invoice.id}>
                          {invoice.invoiceNumber} · {invoice.label} ·{" "}
                          {amount(
                            invoice.amount - invoice.paidTotal,
                            invoice.currency,
                          )}
                        </option>
                      ))}
                  </select>
                </label>
              )}
              <label className="block text-sm font-medium text-slate-700">
                Amount ({recordOrder.currency || "currency"})
                <input
                  required
                  type="number"
                  min="0.01"
                  max={Math.max(
                    0,
                    recordOrder.order_total -
                      Number(recordOrder.paidTotal || 0) -
                      Number(recordOrder.discountTotal || 0),
                  )}
                  step="0.01"
                  value={form.amount}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      amount: event.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Payment date
                <input
                  required
                  type="date"
                  value={form.paidAt}
                  onChange={(event) => {
                    const paidAt = event.target.value;
                    const credited =
                      Number(recordOrder.paidTotal || 0) +
                      Number(recordOrder.discountTotal || 0);
                    const remaining = Math.max(
                      0,
                      recordOrder.order_total - credited,
                    );
                    const discount = earlyPaymentDiscount(
                      recordOrder,
                      paidAt,
                      credited,
                    );
                    setForm((current) => ({
                      ...current,
                      paidAt,
                      amount: Math.max(0, remaining - discount).toFixed(2),
                    }));
                  }}
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                />
                {recordOrder.paymentDiscountPercent != null &&
                  recordOrder.paymentDiscountDays != null &&
                  (() => {
                    const credited =
                      Number(recordOrder.paidTotal || 0) +
                      Number(recordOrder.discountTotal || 0);
                    const discount = earlyPaymentDiscount(
                      recordOrder,
                      form.paidAt,
                      credited,
                    );
                    return (
                      discount > 0 &&
                      Math.abs(
                        credited +
                          Number(form.amount) +
                          discount -
                          recordOrder.order_total,
                      ) <= 0.005
                    );
                  })() && (
                    <p className="mt-1.5 text-xs text-emerald-700">
                      Early-payment discount available:{" "}
                      {amount(
                        earlyPaymentDiscount(
                          recordOrder,
                          form.paidAt,
                          Number(recordOrder.paidTotal || 0) +
                            Number(recordOrder.discountTotal || 0),
                        ),
                        recordOrder.currency,
                      )}{" "}
                      if this payment settles the order in the discount period.
                    </p>
                  )}
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Method
                <select
                  value={form.method}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      method: event.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                >
                  <option value="BANK_TRANSFER">Bank transfer</option>
                  <option value="CASH">Cash</option>
                  <option value="CHEQUE">Cheque</option>
                  <option value="CORPORATE_CREDIT">Corporate credit</option>
                  <option value="OTHER">Other</option>
                </select>
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Reference
                <input
                  required
                  maxLength={200}
                  value={form.reference}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      reference: event.target.value,
                    }))
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                  placeholder="Transaction ID or receipt number"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
                Notes
                <textarea
                  required
                  maxLength={1000}
                  rows={3}
                  value={form.notes}
                  onChange={(event) =>
                    setForm((current) => ({
                      ...current,
                      notes: event.target.value,
                    }))
                  }
                  className="mt-1.5 w-full resize-y rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                  placeholder="Additional payment details"
                />
              </label>
              <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
                Proof of payment
                <input
                  required
                  type="file"
                  accept="image/*,.pdf"
                  onChange={(event) =>
                    setProofFile(event.target.files?.[0] ?? null)
                  }
                  className="mt-1.5 block w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
                />
              </label>
            </div>
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRecordOrder(null)}
                disabled={saving}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278c83] disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save payment"}
              </button>
            </div>
          </form>
        </div>
      )}
    </main>
  );
}
