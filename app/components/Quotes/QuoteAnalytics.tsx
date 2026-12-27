"use client";

import { useMemo } from "react";
import { TrendingUp, Send, CheckCircle, DollarSign, TrendingUpIcon } from "lucide-react";
import { useLanguage } from "../../i18n/LanguageProvider";

type Quote = {
  status: string;
  total?: number;
  currency?: string;
};

type BuyerRequest = {
  status: string;
  currency?: string;
  items?: Array<{ 
    quotedUnitPrice?: number | null; 
    quantity?: number;
    [key: string]: any;
  }>;
  [key: string]: any;
};

type AnalyticsData = {
  quotes: Quote[];
  buyerRequests?: BuyerRequest[];
};

function money(value: number, currency: string): string {
  if (!currency) return value.toFixed(2);
  
  const formatted = new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: currency.toUpperCase(),
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);

  return formatted;
}

const normalizeStatus = (status: string): string => {
  const normalized = status?.toUpperCase() || "";
  
  const statusMap: Record<string, string> = {
    DRAFT: "DRAFT",
    PENDING: "PENDING",
    APPROVED: "APPROVED",
    ACCEPTED: "APPROVED",
    REJECTED: "REJECTED",
    CONVERTED: "CONVERTED",
    SUBMITTED: "DRAFT",
    REVIEWED: "PENDING",
    QUOTED: "PENDING",
    DECLINED: "REJECTED",
    CANCELLED: "REJECTED",
  };
  
  return statusMap[normalized] || normalized;
};

export default function QuoteAnalytics({ quotes, buyerRequests = [] }: AnalyticsData) {
  const { t } = useLanguage();

  const analytics = useMemo(() => {
    const allItems = [
      ...quotes.map((q) => ({
        type: "quote" as const,
        status: normalizeStatus(q.status),
        total: q.total || 0,
        currency: q.currency || "TZS",
      })),
      ...buyerRequests.map((br) => ({
        type: "request" as const,
        status: normalizeStatus(br.status),
        total: br.items
          ?.reduce(
            (sum, item) => sum + ((item.quotedUnitPrice || 0) * (item.quantity || 0)),
            0
          ) || 0,
        currency: br.currency || "TZS",
      })),
    ];

    const totalQuotesSent = allItems.length;
    
    const acceptedCount = allItems.filter(
      (item) => item.status === "APPROVED" || item.status === "CONVERTED",
    ).length;
    
    const acceptedRate =
      totalQuotesSent > 0 ? ((acceptedCount / totalQuotesSent) * 100).toFixed(0) : "0";

    // Pending value: quotes in DRAFT, PENDING, or APPROVED status
    let pendingValue = 0;
    let pendingCurrency = "TZS";
    allItems
      .filter(
        (item) =>
          item.status === "DRAFT" || item.status === "PENDING" || item.status === "APPROVED",
      )
      .forEach((item) => {
        pendingValue += item.total;
        if (item.total > 0) pendingCurrency = item.currency;
      });

    // Converted revenue: only CONVERTED status quotes
    let convertedRevenue = 0;
    let convertedCurrency = "TZS";
    allItems
      .filter((item) => item.status === "CONVERTED")
      .forEach((item) => {
        convertedRevenue += item.total;
        if (item.total > 0) convertedCurrency = item.currency;
      });

    return {
      totalQuotesSent,
      acceptedRate,
      pendingValue,
      pendingCurrency,
      convertedRevenue,
      convertedCurrency,
    };
  }, [quotes, buyerRequests]);

  return (
    <div className="mb-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {/* Quotes Sent */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-600">{t("quotesSent")}</p>
            <p className="mt-2 text-3xl font-bold text-slate-800">
              {analytics.totalQuotesSent}
            </p>
          </div>
          <div className="rounded-lg bg-blue-50 p-3">
            <Send size={24} className="text-blue-600" />
          </div>
        </div>
      </div>

      {/* Accepted Rate */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-600">{t("acceptedRate")}</p>
            <p className="mt-2 text-3xl font-bold text-slate-800">
              {analytics.acceptedRate}%
            </p>
          </div>
          <div className="rounded-lg bg-emerald-50 p-3">
            <CheckCircle size={24} className="text-emerald-600" />
          </div>
        </div>
      </div>

      {/* Pending Value */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-600">{t("pendingValue")}</p>
            <p className="mt-2 text-2xl font-bold text-slate-800">
              {money(analytics.pendingValue, analytics.pendingCurrency)}
            </p>
          </div>
          <div className="rounded-lg bg-amber-50 p-3">
            <TrendingUp size={24} className="text-amber-600" />
          </div>
        </div>
      </div>

      {/* Converted Revenue */}
      <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-600">{t("convertedRevenue")}</p>
            <p className="mt-2 text-2xl font-bold text-slate-800">
              {money(analytics.convertedRevenue, analytics.convertedCurrency)}
            </p>
          </div>
          <div className="rounded-lg bg-green-50 p-3">
            <TrendingUpIcon size={24} className="text-green-600" />
          </div>
        </div>
      </div>
    </div>
  );
}
