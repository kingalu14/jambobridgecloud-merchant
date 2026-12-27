"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArcElement,
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Line } from "react-chartjs-2";
import { Download, RefreshCw } from "lucide-react";
import { apiFetch } from "../../api/client";

ChartJS.register(
  ArcElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
);

type OrderBalance = {
  id: string;
  orderReference: string;
  customerId: string;
  currency: string | null;
  order_total: number;
  paidTotal: number;
  customer?: { id: string; name: string; email: string };
};

type Payment = {
  id: string;
  orderId: string;
  amount: number;
  paidAt: string;
  method: string;
  reference: string | null;
  order?: {
    orderReference: string;
    currency: string | null;
    customer?: { name: string };
  };
};

type DateRange = "30d" | "90d" | "12m" | "all";

const PAGE_SIZE = 200;

function getRows<T>(payload: unknown): T[] {
  if (Array.isArray(payload)) return payload as T[];
  if (
    typeof payload === "object" &&
    payload !== null &&
    "data" in payload &&
    Array.isArray(payload.data)
  ) {
    return payload.data as T[];
  }
  throw new Error("The report data response was not in the expected format.");
}

async function loadAllPages<T>(path: string): Promise<T[]> {
  const rows: T[] = [];
  while (true) {
    const response = await apiFetch.get(
      `${path}?skip=${rows.length}&take=${PAGE_SIZE}`,
      { withCredentials: true },
    );
    const batch = getRows<T>(response.data);
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) return rows;
  }
}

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
  return error instanceof Error ? error.message : "Unable to load report data.";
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
      return `${currency} ${numericValue.toLocaleString(undefined, {
        maximumFractionDigits: 2,
      })}`;
    }
  }
  return numericValue.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function currencyTotals(
  entries: Array<{ amount: number; currency: string | null }>,
) {
  const totals = new Map<string, number>();
  entries.forEach(({ amount: value, currency }) => {
    const code = currency || "Other";
    totals.set(code, (totals.get(code) ?? 0) + Number(value || 0));
  });
  return Array.from(totals, ([currency, total]) =>
    currency === "Other"
      ? amount(total, null)
      : amount(total, currency),
  ).join(" · ") || "0";
}

function rangeStart(range: DateRange) {
  if (range === "all") return null;
  const start = new Date();
  if (range === "30d") start.setDate(start.getDate() - 29);
  else if (range === "90d") start.setDate(start.getDate() - 89);
  else start.setMonth(start.getMonth() - 11, 1);
  start.setHours(0, 0, 0, 0);
  return start;
}

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string) {
  const [year, month] = key.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    year: "numeric",
  }).format(new Date(year, month - 1, 1));
}

export default function ReportGenerator() {
  const [orders, setOrders] = useState<OrderBalance[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [range, setRange] = useState<DateRange>("12m");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadReport = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [orderRows, paymentRows] = await Promise.all([
        loadAllPages<OrderBalance>("/payments/balances"),
        loadAllPages<Payment>("/payments"),
      ]);
      setOrders(orderRows);
      setPayments(paymentRows);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const start = useMemo(() => rangeStart(range), [range]);
  const filteredPayments = useMemo(
    () =>
      payments.filter((payment) => {
        const paidAt = new Date(payment.paidAt);
        return (
          !Number.isNaN(paidAt.getTime()) && (!start || paidAt >= start)
        );
      }),
    [payments, start],
  );

  const orderValue = currencyTotals(
    orders.map((order) => ({
      amount: order.order_total,
      currency: order.currency,
    })),
  );
  const collected = currencyTotals(
    filteredPayments.map((payment) => ({
      amount: payment.amount,
      currency: payment.order?.currency ?? null,
    })),
  );
  const outstanding = currencyTotals(
    orders.map((order) => ({
      amount: Math.max(0, Number(order.order_total || 0) - Number(order.paidTotal || 0)),
      currency: order.currency,
    })),
  );

  const monthlyCollections = useMemo(() => {
    const totals = new Map<string, Map<string, number>>();
    filteredPayments.forEach((payment) => {
      const paidAt = new Date(payment.paidAt);
      const key = monthKey(paidAt);
      const currency = payment.order?.currency || "Other";
      const monthTotals = totals.get(key) ?? new Map<string, number>();
      monthTotals.set(
        currency,
        (monthTotals.get(currency) ?? 0) + Number(payment.amount || 0),
      );
      totals.set(key, monthTotals);
    });
    return Array.from(totals).sort(([a], [b]) => a.localeCompare(b));
  }, [filteredPayments]);

  const customerSales = useMemo(() => {
    const customers = new Map<
      string,
      { name: string; orderCount: number; totals: Map<string, number> }
    >();
    orders.forEach((order) => {
      const customerId = order.customer?.id ?? order.customerId;
      const current = customers.get(customerId) ?? {
        name: order.customer?.name || "Customer",
        orderCount: 0,
        totals: new Map<string, number>(),
      };
      const currency = order.currency || "Other";
      current.orderCount += 1;
      current.totals.set(
        currency,
        (current.totals.get(currency) ?? 0) + Number(order.order_total || 0),
      );
      customers.set(customerId, current);
    });
    return Array.from(customers.values())
      .map((customer) => ({
        ...customer,
        total: Array.from(customer.totals, ([currency, value]) =>
          currency === "Other" ? amount(value, null) : amount(value, currency),
        ).join(" · "),
      }))
      .sort((a, b) => b.orderCount - a.orderCount)
      .slice(0, 10);
  }, [orders]);

  const currencies = useMemo(
    () =>
      Array.from(
        new Set(
          filteredPayments.map(
            (payment) => payment.order?.currency || "Other",
          ),
        ),
      ).sort(),
    [filteredPayments],
  );
  const chartData = useMemo(
    () => ({
      labels: monthlyCollections.map(([key]) => monthLabel(key)),
      datasets: currencies.map((currency, index) => ({
        label: currency,
        data: monthlyCollections.map(
          ([, totals]) => totals.get(currency) ?? 0,
        ),
        borderColor: ["#15998d", "#3176c5", "#d58a18", "#7c5cc4"][index % 4],
        backgroundColor: [
          "rgba(21, 153, 141, 0.12)",
          "rgba(49, 118, 197, 0.12)",
          "rgba(213, 138, 24, 0.12)",
          "rgba(124, 92, 196, 0.12)",
        ][index % 4],
        tension: 0.3,
        fill: false,
      })),
    }),
    [currencies, monthlyCollections],
  );

  const exportPayments = () => {
    const rows = [
      ["Paid at", "Order", "Customer", "Method", "Reference", "Currency", "Amount"],
      ...filteredPayments.map((payment) => [
        new Date(payment.paidAt).toISOString(),
        payment.order?.orderReference ?? "",
        payment.order?.customer?.name ?? "",
        payment.method,
        payment.reference ?? "",
        payment.order?.currency ?? "",
        String(payment.amount),
      ]),
    ];
    const csv = rows
      .map((row) =>
        row
          .map((value) => `"${value.replaceAll('"', '""')}"`)
          .join(","),
      )
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = `payment-collections-${range}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const cards = [
    { label: "Orders", value: orders.length.toLocaleString() },
    { label: "Order value · all time", value: orderValue },
    {
      label: `Payments collected · ${range === "all" ? "all time" : range === "12m" ? "12 months" : `last ${range.slice(0, -1)} days`}`,
      value: collected,
    },
    { label: "Outstanding balance", value: outstanding },
  ];

  return (
    <main className="mx-auto max-w-7xl p-5 md:p-8">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 text-sm font-medium text-[#31a69c]">Analytics</p>
          <h1 className="text-2xl font-semibold text-slate-800">Reports</h1>
          <p className="mt-1 text-sm text-slate-500">
            Review order value, outstanding balances, and customer payment
            collections.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <label className="sr-only" htmlFor="report-date-range">
            Payment collection date range
          </label>
          <select
            id="report-date-range"
            value={range}
            onChange={(event) => setRange(event.target.value as DateRange)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
          >
            <option value="30d">Last 30 days</option>
            <option value="90d">Last 90 days</option>
            <option value="12m">Last 12 months</option>
            <option value="all">All time</option>
          </select>
          <button
            type="button"
            onClick={exportPayments}
            disabled={loading || filteredPayments.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Download size={16} />
            Export payments
          </button>
          <button
            type="button"
            onClick={() => void loadReport()}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg bg-[#15998d] px-3 py-2 text-sm font-medium text-white hover:bg-[#117f76] disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            Refresh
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
            onClick={() => void loadReport()}
          >
            Try again
          </button>
        </div>
      )}

      <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((card) => (
          <article
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-slate-500">{card.label}</p>
            {loading ? (
              <div className="mt-3 h-7 w-32 animate-pulse rounded bg-slate-100" />
            ) : (
              <p className="mt-2 break-words text-xl font-semibold text-slate-800">
                {card.value}
              </p>
            )}
          </article>
        ))}
      </section>

      <p className="mb-6 rounded-lg border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-900">
        Order value and outstanding balances cover all orders. The selected
        date range applies to payment collections; orders do not currently
        record a creation date.
      </p>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5">
            <h2 className="font-semibold text-slate-800">
              Payment collections over time
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Recorded payment amounts grouped by month and currency.
            </p>
          </div>
          {loading ? (
            <div className="h-72 animate-pulse rounded-lg bg-slate-50" />
          ) : monthlyCollections.length ? (
            <div className="h-72">
              <Line
                data={chartData}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  interaction: { mode: "index", intersect: false },
                  plugins: { legend: { position: "bottom" } },
                  scales: {
                    y: {
                      beginAtZero: true,
                      ticks: {
                        callback: (value) =>
                          Number(value).toLocaleString(undefined, {
                            maximumFractionDigits: 0,
                          }),
                      },
                    },
                  },
                }}
              />
            </div>
          ) : (
            <div className="flex h-72 items-center justify-center rounded-lg bg-slate-50 text-sm text-slate-500">
              No payment collections in this period.
            </div>
          )}
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 p-5">
            <h2 className="font-semibold text-slate-800">
              Top customers by order count
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              All-time order totals are shown separately by currency.
            </p>
          </div>
          {loading ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3, 4].map((row) => (
                <div
                  key={row}
                  className="h-10 animate-pulse rounded bg-slate-100"
                />
              ))}
            </div>
          ) : customerSales.length ? (
            <ol className="divide-y divide-slate-100">
              {customerSales.map((customer, index) => (
                <li
                  key={`${customer.name}-${index}`}
                  className="flex items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {customer.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {customer.orderCount}{" "}
                      {customer.orderCount === 1 ? "order" : "orders"}
                    </p>
                  </div>
                  <p className="text-right text-sm font-semibold text-slate-700">
                    {customer.total}
                  </p>
                </li>
              ))}
            </ol>
          ) : (
            <p className="p-5 text-sm text-slate-500">No orders to report.</p>
          )}
        </section>
      </div>

      <section className="mt-6 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5">
          <h2 className="font-semibold text-slate-800">
            Recent payment collections
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {filteredPayments.length.toLocaleString()} payments in the selected
            date range.
          </p>
        </div>
        {loading ? (
          <div className="h-40 animate-pulse bg-slate-50" />
        ) : filteredPayments.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">Paid at</th>
                  <th className="px-5 py-3 font-medium">Order</th>
                  <th className="px-5 py-3 font-medium">Customer</th>
                  <th className="px-5 py-3 font-medium">Method</th>
                  <th className="px-5 py-3 text-right font-medium">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredPayments.slice(0, 100).map((payment) => (
                  <tr key={payment.id} className="text-slate-700">
                    <td className="whitespace-nowrap px-5 py-3">
                      {new Intl.DateTimeFormat(undefined, {
                        dateStyle: "medium",
                      }).format(new Date(payment.paidAt))}
                    </td>
                    <td className="px-5 py-3 font-medium text-slate-800">
                      {payment.order?.orderReference ?? "—"}
                    </td>
                    <td className="px-5 py-3">
                      {payment.order?.customer?.name ?? "—"}
                    </td>
                    <td className="px-5 py-3">{payment.method}</td>
                    <td className="whitespace-nowrap px-5 py-3 text-right font-medium">
                      {amount(payment.amount, payment.order?.currency ?? null)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredPayments.length > 100 && (
              <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
                Showing the latest 100 payments. Export to download all{" "}
                {filteredPayments.length.toLocaleString()} records.
              </p>
            )}
          </div>
        ) : (
          <p className="p-5 text-sm text-slate-500">
            No payment collections in this period.
          </p>
        )}
      </section>
    </main>
  );
}
