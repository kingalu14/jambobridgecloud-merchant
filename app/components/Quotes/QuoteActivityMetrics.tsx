"use client";

import { useEffect, useState } from "react";
import { Eye, TrendingUp } from "lucide-react";
import { apiFetch } from "../../api/client";
import { useLanguage } from "../../i18n/LanguageProvider";

interface ActivityMetrics {
  viewCount: number;
  lastViewedAt: Date | null;
  conversionProbability: "High" | "Medium" | "Low";
  statusReason: string;
}

interface QuoteActivityMetricsProps {
  quoteId: string;
  type: "SALES_QUOTE" | "BUYER_RFQ";
}

export default function QuoteActivityMetrics({
  quoteId,
  type,
}: QuoteActivityMetricsProps) {
  const { t } = useLanguage();
  const [metrics, setMetrics] = useState<ActivityMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadMetrics = async () => {
      try {
        const response = await apiFetch.get(`/quotes/${quoteId}/metrics`, {
          withCredentials: true,
        });
        if (response.data) {
          setMetrics(response.data);
        }
      } catch (error) {
        console.error("Failed to load quote metrics:", error);
      } finally {
        setLoading(false);
      }
    };

    loadMetrics();
  }, [quoteId]);

  if (loading || !metrics) {
    return null;
  }

  const probabilityColors: Record<"High" | "Medium" | "Low", string> = {
    High: "bg-emerald-50 text-emerald-700 border-emerald-200",
    Medium: "bg-amber-50 text-amber-700 border-amber-200",
    Low: "bg-slate-50 text-slate-700 border-slate-200",
  };

  const getLastViewedText = () => {
    if (!metrics.lastViewedAt) {
      return "No views yet";
    }
    try {
      const lastViewed = new Date(metrics.lastViewedAt);
      const now = new Date();
      const diffMs = now.getTime() - lastViewed.getTime();
      const diffHours = Math.floor(diffMs / 3600000);
      const diffDays = Math.floor(diffMs / 86400000);

      if (diffHours < 1) {
        return "Just now";
      } else if (diffHours < 24) {
        return `${diffHours}h ago`;
      } else if (diffDays === 1) {
        return "Yesterday";
      } else if (diffDays < 30) {
        return `${diffDays}d ago`;
      } else {
        return lastViewed.toLocaleDateString();
      }
    } catch {
      return "—";
    }
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className="mb-4 flex items-center gap-2">
        <TrendingUp size={18} className="text-[#31a69c]" />
        <h3 className="text-sm font-semibold text-slate-900">
          Conversion Probability
        </h3>
      </div>

      <div className="space-y-3">
        {/* Probability Badge */}
        <div className="flex items-center justify-between">
          <span className="text-sm text-slate-600">Probability</span>
          <span
            className={`inline-flex rounded-full px-3 py-1 text-sm font-semibold ${probabilityColors[metrics.conversionProbability]}`}
          >
            {metrics.conversionProbability}
          </span>
        </div>

        {/* View Count */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Eye size={14} className="text-slate-500" />
            <span className="text-sm text-slate-600">Customer viewed</span>
          </div>
          <span className="text-sm font-medium text-slate-900">
            {metrics.viewCount} {metrics.viewCount === 1 ? "time" : "times"}
          </span>
        </div>

        {/* Last Viewed */}
        {metrics.viewCount > 0 && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-slate-600">Last viewed</span>
            <span className="text-sm font-medium text-slate-900">
              {getLastViewedText()}
            </span>
          </div>
        )}

        {/* Status Reason */}
        <div className="border-t border-slate-200 pt-3">
          <p className="text-xs text-slate-600">
            <span className="font-medium">{metrics.statusReason}</span>
          </p>
          {metrics.conversionProbability === "High" && (
            <p className="mt-1 text-xs text-emerald-700">
              💡 Customer has shown strong interest. Consider following up!
            </p>
          )}
          {metrics.conversionProbability === "Medium" && (
            <p className="mt-1 text-xs text-amber-700">
              💡 Customer has shown some interest. Keep the quote visible.
            </p>
          )}
          {metrics.conversionProbability === "Low" && (
            <p className="mt-1 text-xs text-slate-600">
              💡 No customer engagement yet. Consider resending or following up.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
