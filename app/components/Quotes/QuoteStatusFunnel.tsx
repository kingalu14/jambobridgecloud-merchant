"use client";

import { useMemo } from "react";
import { TrendingUp, Flame, Zap, Clock } from "lucide-react";
import { useLanguage } from "../../i18n/LanguageProvider";

type QuoteStatus = "DRAFT" | "PENDING" | "APPROVED" | "REJECTED" | "CONVERTED";

type QuoteFunnelProps = {
  quotes: Array<{
    status: string | QuoteStatus; // Accept both uppercase and lowercase
    total?: number;
    createdAt?: string;
    quoteValidUntil?: string | null;
  }>;
};

type PriorityQuote = {
  id: string;
  total?: number;
  status: QuoteStatus;
  daysLeft?: number;
  priority: "high_value" | "awaiting_response" | "expiring_soon";
};

// Normalize status to uppercase format
const normalizeStatus = (status: string): QuoteStatus | null => {
  const normalized = status?.toUpperCase() || "";
  
  // Map various status names to our enum values
  const statusMap: Record<string, QuoteStatus> = {
    // Quote statuses
    DRAFT: "DRAFT",
    PENDING: "PENDING",
    APPROVED: "APPROVED",
    ACCEPTED: "APPROVED", // Map "accepted" to "APPROVED"
    REJECTED: "REJECTED",
    CONVERTED: "CONVERTED",
    
    // Buyer request statuses mapped to quote equivalents
    SUBMITTED: "DRAFT",      // New buyer request = draft quote
    REVIEWED: "PENDING",     // Reviewed = quote sent to customer
    QUOTED: "PENDING",       // Quoted = pending response
    DECLINED: "REJECTED",    // Buyer declined = rejected quote
    CANCELLED: "REJECTED",   // Cancelled = rejected quote
  };
  
  return statusMap[normalized] || null;
};

const statusTKeys: Record<QuoteStatus, string> = {
  DRAFT: "quoteStatusDraft",
  PENDING: "quoteStatusSent",
  APPROVED: "quoteStatusAccepted",
  REJECTED: "quoteStatusRejected",
  CONVERTED: "quoteStatusConverted",
};

const statusColors: Record<
  QuoteStatus,
  { bg: string; text: string; border: string; gradient: string }
> = {
  DRAFT: {
    bg: "bg-slate-50",
    text: "text-slate-700",
    border: "border-slate-300",
    gradient: "from-slate-400 to-slate-600",
  },
  PENDING: {
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-300",
    gradient: "from-amber-400 to-amber-600",
  },
  APPROVED: {
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-300",
    gradient: "from-emerald-400 to-emerald-600",
  },
  REJECTED: {
    bg: "bg-rose-50",
    text: "text-rose-700",
    border: "border-rose-300",
    gradient: "from-rose-400 to-rose-600",
  },
  CONVERTED: {
    bg: "bg-sky-50",
    text: "text-sky-700",
    border: "border-sky-300",
    gradient: "from-sky-400 to-sky-600",
  },
};

const funnelOrder: QuoteStatus[] = ["DRAFT", "PENDING", "APPROVED", "CONVERTED"];

export default function QuoteStatusFunnel({ quotes }: QuoteFunnelProps) {
  const { t } = useLanguage();
  const counts = useMemo(() => {
    const result: Record<QuoteStatus, number> = {
      DRAFT: 0,
      PENDING: 0,
      APPROVED: 0,
      REJECTED: 0,
      CONVERTED: 0,
    };

    quotes.forEach((quote) => {
      const normalizedStatus = normalizeStatus(quote.status);
      if (normalizedStatus) {
        result[normalizedStatus]++;
      }
    });

    return result;
  }, [quotes]);

  const priorityQuotes = useMemo(() => {
    const priorityMap = new Map<string, PriorityQuote>();
    const minThreshold = 500000; // Minimum value to be considered "high value"

    quotes.forEach((quote, index) => {
      const normalizedStatus = normalizeStatus(quote.status);
      if (!normalizedStatus || normalizedStatus === "REJECTED" || normalizedStatus === "CONVERTED") return;

      const total = quote.total || 0;
      const id = `quote-${index}`;
      let priority: "high_value" | "awaiting_response" | "expiring_soon" | null = null;

      // High value: total > threshold
      if (total > minThreshold) {
        priority = "high_value";
      }

      // Expiring soon: check quoteValidUntil date
      if (quote.quoteValidUntil) {
        const expiryDate = new Date(quote.quoteValidUntil);
        const now = new Date();
        const daysLeft = Math.ceil((expiryDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));

        if (daysLeft <= 2 && daysLeft > 0) {
          priority = "expiring_soon";
        }
      }

      // Awaiting response: PENDING status
      if (normalizedStatus === "PENDING" && !priority) {
        priority = "awaiting_response";
      }

      if (priority) {
        priorityMap.set(id, {
          id,
          total,
          status: normalizedStatus,
          daysLeft: quote.quoteValidUntil
            ? Math.ceil(
                (new Date(quote.quoteValidUntil).getTime() - new Date().getTime()) /
                  (1000 * 60 * 60 * 24)
              )
            : undefined,
          priority,
        });
      }
    });

    return Array.from(priorityMap.values()).slice(0, 3);
  }, [quotes]);

  const totalValue = quotes.length;
  const maxCount = Math.max(...Object.values(counts));

  const conversionRate = totalValue > 0 ? ((counts.CONVERTED / totalValue) * 100).toFixed(1) : "0";
  const activePipeline = counts.DRAFT + counts.PENDING + counts.APPROVED;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-lg font-semibold text-slate-800">{t("quotePipeline")}</h2>
            <TrendingUp size={20} className="text-emerald-600" />
          </div>
          <p className="mt-1 text-sm text-slate-500">
            {t("quotePipelineDescription")}
          </p>
        </div>
        <div className="rounded-lg bg-emerald-50 px-4 py-3 text-right">
          <div className="text-xs font-medium text-emerald-600">{t("conversionRate")}</div>
          <div className="text-2xl font-bold text-emerald-700">{conversionRate}%</div>
        </div>
      </div>

      {/* Priority Indicator */}
      {priorityQuotes.length > 0 && (
        <div className="mb-8 rounded-lg border-2 border-amber-200 bg-amber-50 p-4">
          <div className="mb-4 flex items-center gap-2">
            <Clock size={18} className="text-amber-600" />
            <h3 className="font-semibold text-amber-900">{t("priorityIndicator")}</h3>
          </div>
          <div className="space-y-3">
            {priorityQuotes.map((quote) => {
              if (quote.priority === "high_value") {
                return (
                  <div
                    key={quote.id}
                    className="flex items-center justify-between rounded-lg bg-white p-3 border-l-4 border-orange-500"
                  >
                    <div className="flex items-center gap-3">
                      <Flame size={20} className="text-orange-500" />
                      <div>
                        <div className="font-medium text-slate-800">{t("highValue")}</div>
                        <div className="text-sm text-slate-600">
                          {quote.total?.toLocaleString() || "N/A"}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              } else if (quote.priority === "awaiting_response") {
                return (
                  <div
                    key={quote.id}
                    className="flex items-center justify-between rounded-lg bg-white p-3 border-l-4 border-blue-500"
                  >
                    <div className="flex items-center gap-3">
                      <Zap size={20} className="text-blue-500" />
                      <div>
                        <div className="font-medium text-slate-800">
                          {t("awaitingResponse")}
                        </div>
                        <div className="text-sm text-slate-600">
                          Pending response from customer
                        </div>
                      </div>
                    </div>
                  </div>
                );
              } else if (quote.priority === "expiring_soon") {
                const daysLeft = quote.daysLeft || 0;
                return (
                  <div
                    key={quote.id}
                    className="flex items-center justify-between rounded-lg bg-white p-3 border-l-4 border-red-500"
                  >
                    <div className="flex items-center gap-3">
                      <Clock size={20} className="text-red-500" />
                      <div>
                        <div className="font-medium text-slate-800">
                          {t("expiringSoon")}
                        </div>
                        <div className="text-sm text-slate-600">
                          {daysLeft === 0
                            ? t("expiresTomorrow")
                            : `${daysLeft} ${t("daysLeft")}`}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }
            })}
          </div>
        </div>
      )}

      {/* Main Funnel */}
      <div className="mb-8 space-y-4">
        {funnelOrder.map((status, index) => {
          const count = counts[status];
          const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
          const colors = statusColors[status];
          const label = t(statusTKeys[status]);

          return (
            <div key={status} className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="font-medium text-slate-700">{label}</span>
                <span className="text-sm font-semibold text-slate-600">{count}</span>
              </div>
              <div className="relative h-10 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                <div
                  className={`h-full rounded-lg bg-gradient-to-r ${colors.gradient} transition-all duration-500 ease-out`}
                  style={{
                    width: `${percentage}%`,
                  }}
                />
                {count > 0 && percentage > 15 && (
                  <div className="absolute inset-0 flex items-center px-3 text-sm font-semibold text-white drop-shadow-sm">
                    {count} quote{count !== 1 ? "s" : ""}
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary Stats */}
      <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-medium text-slate-600">{t("inActivePipeline")}</p>
          <p className="mt-2 text-2xl font-bold text-slate-800">{activePipeline}</p>
          <p className="mt-1 text-xs text-slate-500">
            {((activePipeline / totalValue) * 100).toFixed(0)}% of total quotes
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-600">{t("wonConverted")}</p>
          <p className="mt-2 text-2xl font-bold text-emerald-600">{counts.CONVERTED}</p>
          <p className="mt-1 text-xs text-slate-500">
            {counts.CONVERTED > 0 ? `From ${totalValue} total` : "No conversions yet"}
          </p>
        </div>
        {counts.REJECTED > 0 && (
          <>
            <div>
              <p className="text-xs font-medium text-slate-600">{t("rejectedQuotes")}</p>
              <p className="mt-2 text-2xl font-bold text-rose-600">{counts.REJECTED}</p>
              <p className="mt-1 text-xs text-slate-500">
                {((counts.REJECTED / totalValue) * 100).toFixed(0)}% loss rate
              </p>
            </div>
          </>
        )}
        <div>
          <p className="text-xs font-medium text-slate-600">{t("totalQuotes")}</p>
          <p className="mt-2 text-2xl font-bold text-slate-800">{totalValue}</p>
          <p className="mt-1 text-xs text-slate-500">
            All time
          </p>
        </div>
      </div>

      {/* Rejected Status - shown separately */}
      {counts.REJECTED > 0 && (
        <div className="mt-6 border-t border-slate-200 pt-6">
          <div className="space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="font-medium text-slate-700">
                {t(statusTKeys.REJECTED)}
              </span>
              <span className="text-sm font-semibold text-slate-600">{counts.REJECTED}</span>
            </div>
            <div className="relative h-10 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
              <div
                className={`h-full rounded-lg bg-gradient-to-r ${statusColors.REJECTED.gradient} transition-all duration-500 ease-out`}
                style={{
                  width: `${(counts.REJECTED / (maxCount > 0 ? maxCount : 1)) * 100}%`,
                }}
              />
              {counts.REJECTED > 0 && (
                <div className="absolute inset-0 flex items-center px-3 text-sm font-semibold text-white drop-shadow-sm">
                  {counts.REJECTED} quote{counts.REJECTED !== 1 ? "s" : ""}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {totalValue === 0 && (
        <div className="rounded-lg bg-slate-50 p-8 text-center">
          <p className="text-sm text-slate-500">No quotes yet. Start by creating your first quote!</p>
        </div>
      )}
    </section>
  );
}
