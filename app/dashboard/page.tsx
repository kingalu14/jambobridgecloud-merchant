"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CreditCard,
  Package,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Users,
} from "lucide-react";
import {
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
import { apiFetch } from "../api/client";
import { useLanguage } from "../i18n/LanguageProvider";

ChartJS.register(
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
);

type CurrencyTotal = { currency: string | null; total: number };
type OverviewData = {
  metrics: {
    orderCount: number;
    productCount: number;
    customerCount: number;
    lowStockCount: number;
  };
  orderTotals: CurrencyTotal[];
  outstandingTotals: CurrencyTotal[];
  lowStockProducts: Array<{
    id: string;
    name: string;
    sku: string;
    stockQuantity: number;
    lowStock: number;
  }>;
  orders: Array<{
    id: string;
    orderReference: string;
    order_total: number;
    currency: string | null;
    customer: { name: string } | null;
    _count: { items: number };
  }>;
  monthlyPayments: Array<{
    month: string;
    currency: string | null;
    total: number;
  }>;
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
  return error instanceof Error ? error.message : "Unable to load overview.";
}

function formatAmount(value: number, currency: string | null) {
  const amount = Number(value || 0);
  if (currency) {
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${currency} ${amount.toLocaleString(undefined, {
        maximumFractionDigits: 2,
      })}`;
    }
  }
  return amount.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function formatTotals(rows: CurrencyTotal[]) {
  if (!rows.length) return "0";
  return rows
    .map((row) => formatAmount(row.total, row.currency))
    .join(" · ");
}

function monthKey(date: Date) {
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(key: string) {
  const [year, month] = key.split("-").map(Number);
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
  }).format(new Date(year, month - 1, 1));
}

export default function Dashboard() {
  const { t } = useLanguage();
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [chartCurrency, setChartCurrency] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch.get("/dashboard/overview", {
        withCredentials: true,
      });
      setOverview(response.data as OverviewData);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const chart = useMemo(() => {
    if (!overview) return { labels: [], datasets: [] };
    const monthDates = Array.from({ length: 6 }, (_, index) => {
      const date = new Date();
      date.setDate(1);
      date.setHours(0, 0, 0, 0);
      date.setMonth(date.getMonth() - 5 + index);
      return date;
    });
    const keys = monthDates.map(monthKey);
    const currencies = Array.from(
      new Set(
        overview.monthlyPayments.map((payment) => payment.currency || "Other"),
      ),
    ).sort();
    const selectedCurrency = currencies.includes(chartCurrency)
      ? chartCurrency
      : currencies[0];

    return {
      labels: keys.map(monthLabel),
      datasets: currencies
        .filter((currency) => currency === selectedCurrency)
        .map((currency, index) => {
        const values = new Map<string, number>();
        overview.monthlyPayments.forEach((payment) => {
          const key = monthKey(new Date(payment.month));
          if ((payment.currency || "Other") === currency) {
            values.set(key, (values.get(key) ?? 0) + payment.total);
          }
        });
        return {
          label: currency,
          data: keys.map((key) => values.get(key) ?? 0),
          borderColor: ["#15998d", "#3478c6", "#d69019", "#7b61a8"][
            index % 4
          ],
          backgroundColor: [
            "rgba(21, 153, 141, 0.12)",
            "rgba(52, 120, 198, 0.12)",
            "rgba(214, 144, 25, 0.12)",
            "rgba(123, 97, 168, 0.12)",
          ][index % 4],
          tension: 0.35,
          fill: false,
          pointRadius: 3,
        };
        }),
    };
  }, [chartCurrency, overview]);

  const chartCurrencies = useMemo(
    () =>
      Array.from(
        new Set(
          overview?.monthlyPayments.map(
            (payment) => payment.currency || "Other",
          ) ?? [],
        ),
      ).sort(),
    [overview],
  );

  const metricCards = overview
    ? [
        {
          label: t("orderCount"),
          value: overview.metrics.orderCount.toLocaleString(),
          icon: ShoppingCart,
          color: "bg-blue-50 text-blue-700",
          href: "/orders",
        },
        {
          label: t("productCount"),
          value: overview.metrics.productCount.toLocaleString(),
          icon: Package,
          color: "bg-violet-50 text-violet-700",
          href: "/products",
        },
        {
          label: t("customerCount"),
          value: overview.metrics.customerCount.toLocaleString(),
          icon: Users,
          color: "bg-emerald-50 text-emerald-700",
          href: "/customers",
        },
        {
          label: t("lowStockProducts"),
          value: overview.metrics.lowStockCount.toLocaleString(),
          icon: AlertTriangle,
          color:
            overview.metrics.lowStockCount > 0
              ? "bg-amber-50 text-amber-700"
              : "bg-slate-100 text-slate-600",
          href: "/products",
        },
      ]
    : [];

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <header className="flex flex-col gap-4 rounded-2xl bg-gradient-to-r from-[#123b48] to-[#1b6d70] p-6 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between md:p-8">
        <div>
          <p className="text-sm font-medium text-teal-100">{t("overview")}</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight md:text-3xl">
            {t("businessAtGlance")}
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-teal-50/90">
            {t("overviewDescription")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadOverview()}
          disabled={loading}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg border border-white/25 bg-white/10 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/20 disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          {t("refreshData")}
        </button>
      </header>

      {error && (
        <div
          role="alert"
          className="flex items-center justify-between gap-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            className="shrink-0 font-medium underline"
            onClick={() => void loadOverview()}
          >
            {t("tryAgain")}
          </button>
        </div>
      )}

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading && !overview
          ? [1, 2, 3, 4].map((item) => (
              <div
                key={item}
                className="h-28 animate-pulse rounded-xl border border-slate-200 bg-white"
              />
            ))
          : metricCards.map((metric) => {
              const Icon = metric.icon;
              return (
                <Link
                  key={metric.label}
                  href={metric.href}
                  className="group rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-500">
                        {metric.label}
                      </p>
                      <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
                        {metric.value}
                      </p>
                    </div>
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${metric.color}`}
                    >
                      <Icon size={19} />
                    </span>
                  </div>
                  <span className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-slate-500 group-hover:text-[#15998d]">
                    {t("viewDetails")} <ArrowRight size={13} />
                  </span>
                </Link>
              );
            })}
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
              <ShoppingBag size={19} />
            </span>
            <div>
              <p className="text-sm text-slate-500">{t("orderValue")}</p>
              {loading && !overview ? (
                <div className="mt-1 h-6 w-32 animate-pulse rounded bg-slate-100" />
              ) : (
                <p className="text-lg font-semibold text-slate-900">
                  {formatTotals(overview?.orderTotals ?? [])}
                </p>
              )}
            </div>
          </div>
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <CreditCard size={19} />
            </span>
            <div>
              <p className="text-sm text-slate-500">
                {t("outstandingBalance")}
              </p>
              {loading && !overview ? (
                <div className="mt-1 h-6 w-32 animate-pulse rounded bg-slate-100" />
              ) : (
                <p className="text-lg font-semibold text-slate-900">
                  {formatTotals(overview?.outstandingTotals ?? [])}
                </p>
              )}
            </div>
          </div>
        </article>
      </section>

      <section className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1.6fr)_minmax(320px,1fr)]">
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-5 flex items-start justify-between gap-4">
            <div className="flex w-full items-start justify-between gap-3">
              <div>
                <h2 className="font-semibold text-slate-900">
                  {t("paymentCollections")}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {t("paymentTrendDescription")}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3">
                {chartCurrencies.length > 1 && (
                  <label>
                    <span className="sr-only">Chart currency</span>
                    <select
                      value={
                        chartCurrencies.includes(chartCurrency)
                          ? chartCurrency
                          : chartCurrencies[0]
                      }
                      onChange={(event) => setChartCurrency(event.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-700"
                    >
                      {chartCurrencies.map((currency) => (
                        <option key={currency} value={currency}>
                          {currency}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <Link
                  href="/payments"
                  className="inline-flex items-center gap-1 text-sm font-medium text-[#13877e] hover:underline"
                >
                  {t("paymentsLink")} <ArrowRight size={14} />
                </Link>
              </div>
            </div>
          </div>
          {loading && !overview ? (
            <div className="h-64 animate-pulse rounded-lg bg-slate-50" />
          ) : chart.datasets.length ? (
            <div className="h-64">
              <Line
                data={chart}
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
            <div className="flex h-64 items-center justify-center rounded-lg bg-slate-50 text-sm text-slate-500">
              {t("noPaymentsLastSixMonths")}
            </div>
          )}
        </article>

        <article className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex items-start justify-between gap-3 border-b border-slate-100 p-5">
            <div>
              <h2 className="font-semibold text-slate-900">{t("stockAlerts")}</h2>
              <p className="mt-1 text-sm text-slate-500">
                {t("stockAlertsDescription")}
              </p>
            </div>
            <Link
              href="/products"
              aria-label="View products"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-[#13877e]"
            >
              <ArrowRight size={18} />
            </Link>
          </div>
          {loading && !overview ? (
            <div className="space-y-3 p-5">
              {[1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-12 animate-pulse rounded bg-slate-100"
                />
              ))}
            </div>
          ) : overview?.lowStockProducts.length ? (
            <ul className="divide-y divide-slate-100">
              {overview.lowStockProducts.map((product) => (
                <li
                  key={product.id}
                  className="flex items-center justify-between gap-4 px-5 py-3"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-800">
                      {product.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      SKU {product.sku}
                    </p>
                  </div>
                  <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                    {product.stockQuantity} · {t("alertAt")} {product.lowStock}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <div className="flex min-h-40 items-center justify-center px-5 text-sm text-slate-500">
              {t("noStockAlerts")}
            </div>
          )}
          {overview && overview.metrics.lowStockCount > 6 && (
            <Link
              href="/products"
              className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-sm font-medium text-[#13877e] hover:bg-slate-50"
            >
              {t("viewAllStockAlerts")} ({overview.metrics.lowStockCount})
              <ArrowRight size={15} />
            </Link>
          )}
        </article>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center justify-between gap-4 border-b border-slate-100 p-5">
          <div>
            <h2 className="font-semibold text-slate-900">{t("latestOrders")}</h2>
            <p className="mt-1 text-sm text-slate-500">
              {t("ordersSnapshotDescription")}
            </p>
          </div>
          <Link
            href="/orders"
            className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-[#13877e] hover:underline"
          >
            {t("allOrders")} <ArrowRight size={14} />
          </Link>
        </div>
        {loading && !overview ? (
          <div className="h-40 animate-pulse bg-slate-50" />
        ) : overview?.orders.length ? (
          <>
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-155 text-left text-sm">
                <thead className="bg-slate-50/80 text-[11px] uppercase tracking-[0.08em] text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5 font-semibold">{t("order")}</th>
                    <th className="px-6 py-3.5 font-semibold">{t("customer")}</th>
                    <th className="px-6 py-3.5 text-center font-semibold">{t("items")}</th>
                    <th className="px-6 py-3.5 text-right font-semibold">{t("total")}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {overview.orders.map((order) => {
                    const customerName = order.customer?.name ?? "Customer";
                    const initials = customerName
                      .split(/\s+/)
                      .filter(Boolean)
                      .slice(0, 2)
                      .map((part) => part[0]?.toLocaleUpperCase())
                      .join("");
                    return (
                      <tr
                        key={order.id}
                        className="text-slate-600 transition-colors hover:bg-slate-50/70"
                      >
                        <td className="px-6 py-4">
                          <span
                            className="inline-flex max-w-56 items-center rounded-md bg-slate-100 px-2.5 py-1.5 font-mono text-xs font-semibold text-slate-700"
                            title={order.orderReference}
                            aria-label={`Order ${order.orderReference}`}
                          >
                            <span className="truncate">{order.orderReference}</span>
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              aria-hidden="true"
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-bold text-teal-800"
                            >
                              {initials || "C"}
                            </span>
                            <span className="truncate font-medium text-slate-800">
                              {customerName}
                            </span>
                          </div>
                        </td>
                        <td className="px-6 py-4 text-center">
                          <span className="inline-flex min-w-8 justify-center rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                            {order._count.items}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-right font-semibold text-slate-900">
                          {formatAmount(order.order_total, order.currency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <ul className="divide-y divide-slate-100 md:hidden">
              {overview.orders.map((order) => {
                const customerName = order.customer?.name ?? "Customer";
                const initials = customerName
                  .split(/\s+/)
                  .filter(Boolean)
                  .slice(0, 2)
                  .map((part) => part[0]?.toLocaleUpperCase())
                  .join("");
                return (
                  <li key={order.id} className="space-y-3 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          aria-hidden="true"
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-xs font-bold text-teal-800"
                        >
                          {initials || "C"}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {customerName}
                          </p>
                          <p
                            className="mt-0.5 truncate font-mono text-xs text-slate-500"
                            title={order.orderReference}
                          >
                            {order.orderReference}
                          </p>
                        </div>
                      </div>
                      <p className="shrink-0 text-sm font-semibold text-slate-900">
                        {formatAmount(order.order_total, order.currency)}
                      </p>
                    </div>
                    <div className="flex items-center justify-between border-t border-slate-100 pt-2 text-xs text-slate-500">
                      <span>{t("items")}</span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                        {order._count.items}
                      </span>
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <div className="flex min-h-40 flex-col items-center justify-center px-5 text-center">
            <ShoppingCart size={25} className="mb-2 text-slate-300" />
            <p className="text-sm text-slate-600">{t("noOrders")}</p>
          </div>
        )}
      </section>

      <div className="flex items-center justify-between border-t border-slate-200 pt-4 text-xs text-slate-500">
        <span>{t("overviewCompanyScope")}</span>
        <Link
          href="/reports"
          className="inline-flex items-center gap-1 font-medium text-[#13877e] hover:underline"
        >
          {t("openReports")} <BarChart3 size={13} />
        </Link>
      </div>
    </div>
  );
}
