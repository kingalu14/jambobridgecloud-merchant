"use client";

import {
  Fragment,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ChevronDown,
  Eye,
  FileText,
  Plus,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import Swal from "sweetalert2";
import { apiFetch } from "../../api/client";
import { useLanguage } from "../../i18n/LanguageProvider";
import QuoteStatusFunnel from "../../components/Quotes/QuoteStatusFunnel";
import QuoteAnalytics from "../../components/Quotes/QuoteAnalytics";
import QuoteActions from "../../components/Quotes/QuoteActions";
import QuoteActivityMetrics from "../../components/Quotes/QuoteActivityMetrics";

type QuoteStatus = "DRAFT" | "PENDING" | "APPROVED" | "REJECTED" | "CONVERTED";
type SupplierPaymentTermsInput =
  | {
      model: "CREDIT_TERMS";
      creditTerms: {
        name: string;
        dueAfterDays: number;
        earlyPaymentDiscount: number | null;
        discountDays: number | null;
      };
      message: string;
    }
  | {
      model: "PAYMENT_SCHEDULE";
      structure: "FULL_PAYMENT" | "DEPOSIT_BALANCE" | "MILESTONE";
      tranches: Array<{
        label: string;
        percentage: number;
        milestone:
          | "ORDER_ACCEPTED"
          | "PRODUCTION_COMPLETE"
          | "BEFORE_SHIPMENT"
          | "BEFORE_DELIVERY";
        dueInDays: number;
      }>;
      message: string;
    };
type Quote = {
  id: string;
  companyId: string;
  storeId: string;
  customerId: string;
  status: QuoteStatus;
  currency: string;
  total: number;
  archived: boolean;
  validUntil?: string | null;
  sentAt?: string | null;
  createdAt?: string;
  customer?: { id: string; name: string; email: string };
  store?: { id: string; name: string };
  paymentTerms?: {
    status: "PENDING_BUYER_APPROVAL" | "NEGOTIATING" | "ACCEPTED" | "REJECTED";
    currentVersion: number;
    versions: Array<{
      version: number;
      model: "CREDIT_TERMS" | "PAYMENT_SCHEDULE";
      structure:
        | "FULL_PAYMENT"
        | "DEPOSIT_BALANCE"
        | "MILESTONE"
        | "CREDIT"
        | null;
      creditTermName: string | null;
      dueAfterDays: number | null;
      earlyPaymentDiscount: number | null;
      discountDays: number | null;
      proposer: "SUPPLIER" | "BUYER";
      tranches: Array<{
        label: string;
        percentage: number;
        milestone:
          | "ORDER_ACCEPTED"
          | "PRODUCTION_COMPLETE"
          | "BEFORE_SHIPMENT"
          | "BEFORE_DELIVERY";
        dueInDays: number;
      }>;
    }>;
  } | null;
  _count?: { items: number };
};
type QuoteItem = {
  productId: string;
  quantity: number;
  price: number;
  product?: { name: string; sku: string };
};
type QuoteItemsResponse = {
  items: QuoteItem[];
  totals: {
    currency: string;
    totalQty: number;
    subtotal: number;
    lineCount: number;
  };
};
type BuyerRequest = {
  id: string;
  status: string;
  archived: boolean;
  message: string | null;
  supplierMessage: string | null;
  quoteValidUntil: string | null;
  order: { id: string; orderReference: string } | null;
  createdAt: string;
  currency: string;
  buyerBusiness: { name: string; email: string; phone: string };
  requestedBy: { firstName: string; lastName: string; email: string };
  quoteVersions: Array<{
    id: string;
    version: number;
    supplierMessage: string | null;
    quoteValidUntil: string | null;
    createdAt: string;
    paymentTermsVersion?: {
      model: "CREDIT_TERMS" | "PAYMENT_SCHEDULE";
      structure:
        | "FULL_PAYMENT"
        | "DEPOSIT_BALANCE"
        | "MILESTONE"
        | "CREDIT"
        | null;
      paymentScheduleId: string | null;
      scheduleName: string | null;
      creditTermId: string | null;
      creditTermName: string | null;
      dueAfterDays: number | null;
      earlyPaymentDiscount: number | null;
      discountDays: number | null;
      tranches: Array<{
        label: string;
        percentage: number;
        milestone:
          | "ORDER_ACCEPTED"
          | "PRODUCTION_COMPLETE"
          | "BEFORE_SHIPMENT"
          | "BEFORE_DELIVERY";
        dueInDays: number;
        sequence: number;
      }>;
    } | null;
    items: Array<{
      id: string;
      requestItemId: string;
      productName: string;
      sku: string;
      quantity: number;
      unitPrice: number;
    }>;
  }>;
  revisionRequests: Array<{
    id: string;
    requestedPrice: number | null;
    message: string;
    createdAt: string;
    items: Array<{
      requestItemId: string;
      quantity: number;
      targetUnitPrice: number | null;
    }>;
  }>;
  negotiationVersions: Array<{
    id: string;
    version: number;
    type: "RFQ" | "SUPPLIER_QUOTE" | "BUYER_REVISION";
    senderRole: "BUYER" | "SUPPLIER" | "SYSTEM";
    message: string | null;
    status: string;
    respondsToVersionId: string | null;
    createdAt: string;
    items: Array<{
      requestItemId: string;
      productName: string;
      sku: string;
      quantity: number;
      unitPrice: number | null;
      targetUnitPrice: number | null;
    }>;
  }>;
  activities: Array<{ id: string; type: string; createdAt: string }>;
  items: Array<{
    id: string;
    productId: string;
    quantity: number;
    quotedUnitPrice: number | null;
    variation: {
      sku: string;
      price: number;
      salePrice: number | null;
      attributes: Array<{ name: string; value: string }>;
    } | null;
    product: {
      name: string;
      sku: string;
      basePrice: number;
      discountPrice: number | null;
      currency: string;
    };
    priceListSuggestion?: { price: number; currency: string } | null;
  }>;
};
type SupplierQuoteDraft = {
  prices: Record<string, string>;
  quantities: Record<string, string>;
  message: string;
  validUntil: string;
  paymentModel?: "CREDIT_TERMS" | "PAYMENT_SCHEDULE";
  creditTermId?: string;
  scheduleId?: string;
  customScheduleName?: string;
  customTranches?: Array<{
    label: string;
    percentage: string;
    milestone:
      | "ORDER_ACCEPTED"
      | "PRODUCTION_COMPLETE"
      | "BEFORE_SHIPMENT"
      | "BEFORE_DELIVERY";
  }>;
};
type SupplierCreditTerm = {
  id: string;
  name: string;
  netDays: number;
  discountPercent: number | null;
  discountDays: number | null;
};
type SupplierPaymentSchedule = {
  id: string;
  name: string;
  milestones: Array<{
    label: string;
    percentage: number;
    trigger:
      | "ORDER_ACCEPTED"
      | "PRODUCTION_COMPLETE"
      | "BEFORE_SHIPMENT"
      | "BEFORE_DELIVERY";
    sequence: number;
  }>;
};
type RfqPaymentTermsInput =
  | {
      model: "CREDIT_TERMS";
      creditTermId: string;
      message: string;
    }
  | {
      model: "PAYMENT_SCHEDULE";
      structure: "FULL_PAYMENT" | "DEPOSIT_BALANCE" | "MILESTONE";
      scheduleId?: string;
      scheduleName?: string;
      tranches?: Array<{
        label: string;
        percentage: number;
        milestone:
          | "ORDER_ACCEPTED"
          | "PRODUCTION_COMPLETE"
          | "BEFORE_SHIPMENT"
          | "BEFORE_DELIVERY";
        dueInDays: number;
      }>;
      message: string;
    };
type BuyerRequestStatus =
  | "SUBMITTED"
  | "REVIEWED"
  | "QUOTED"
  | "REVISION_REQUESTED"
  | "REVISED"
  | "ACCEPTED"
  | "DECLINED"
  | "CANCELLED"
  | "WITHDRAWN";
type InboxStatus = "ALL" | QuoteStatus | BuyerRequestStatus;
type RecordTypeFilter = "ALL" | "BUYER_RFQ" | "QUOTE";
type ArchiveFilter = "ACTIVE" | "ARCHIVED";
type QuoteDisplayStatus = QuoteStatus | "EXPIRED";
type InboxRow =
  | { kind: "QUOTE"; id: string; status: QuoteStatus; quote: Quote }
  | {
      kind: "BUYER_RFQ";
      id: string;
      status: BuyerRequestStatus;
      request: BuyerRequest;
    };

const PAGE_SIZE = 50;
const CUSTOM_SCHEDULE_OPTION = "__custom__";
const defaultCustomTranches = [
  {
    label: "Deposit",
    percentage: "50",
    milestone: "ORDER_ACCEPTED" as const,
  },
  {
    label: "Balance",
    percentage: "50",
    milestone: "BEFORE_DELIVERY" as const,
  },
];
const quoteStatuses = new Set<QuoteStatus>([
  "DRAFT",
  "PENDING",
  "APPROVED",
  "REJECTED",
  "CONVERTED",
]);
const buyerRequestStatuses = new Set<BuyerRequestStatus>([
  "SUBMITTED",
  "REVIEWED",
  "QUOTED",
  "REVISION_REQUESTED",
  "REVISED",
  "ACCEPTED",
  "DECLINED",
  "CANCELLED",
  "WITHDRAWN",
]);
const statuses: Array<QuoteStatus | BuyerRequestStatus> = [
  "DRAFT",
  "PENDING",
  "APPROVED",
  "REJECTED",
  "CONVERTED",
  "SUBMITTED",
  "REVIEWED",
  "QUOTED",
  "REVISION_REQUESTED",
  "REVISED",
  "ACCEPTED",
  "DECLINED",
  "CANCELLED",
  "WITHDRAWN",
];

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

function money(value: number, currency: string) {
  const amount = Number(value || 0);
  if (currency) {
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${currency} ${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
    }
  }
  return amount.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function responseList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (
    typeof data === "object" &&
    data !== null &&
    "data" in data &&
    Array.isArray(data.data)
  ) {
    return data.data as T[];
  }
  return [];
}

function currentUtcDate() {
  return new Date().toISOString().slice(0, 10);
}

function getRelativeTime(
  date: string | Date,
  t: (key: string) => string,
): string {
  try {
    const targetDate = typeof date === "string" ? new Date(date) : date;
    const now = new Date();
    const diffMs = now.getTime() - targetDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);
    const diffMonths = Math.floor(diffMs / 2592000000);

    if (diffMins < 60) {
      return `${diffMins}m`;
    }
    if (diffHours < 24) {
      return `${diffHours}${t("hoursAgo")}`.replace("hours ago", "h");
    }
    if (diffDays === 0) {
      return t("today");
    }
    if (diffDays === 1) {
      return t("yesterday");
    }
    if (diffDays < 30) {
      return `${diffDays}${t("daysAgo")}`.replace("days ago", "d");
    }
    if (diffMonths < 12) {
      return `${diffMonths}${t("monthsAgo")}`.replace("months ago", "mo");
    }
    return targetDate.toLocaleDateString();
  } catch {
    return "—";
  }
}

function getReceivedTimeAgo(date: string) {
  const receivedAt = new Date(date).getTime();
  if (!Number.isFinite(receivedAt)) return "—";

  const elapsedSeconds = Math.max(
    0,
    Math.floor((Date.now() - receivedAt) / 1000),
  );
  const relativeTime = new Intl.RelativeTimeFormat(undefined, {
    numeric: "auto",
  });

  if (elapsedSeconds < 60) {
    return relativeTime.format(-elapsedSeconds, "second");
  }
  const elapsedMinutes = Math.floor(elapsedSeconds / 60);
  if (elapsedMinutes < 60) {
    return relativeTime.format(-elapsedMinutes, "minute");
  }
  const elapsedHours = Math.floor(elapsedMinutes / 60);
  if (elapsedHours < 24) {
    return relativeTime.format(-elapsedHours, "hour");
  }
  const elapsedDays = Math.floor(elapsedHours / 24);
  if (elapsedDays < 30) {
    return relativeTime.format(-elapsedDays, "day");
  }
  const elapsedMonths = Math.floor(elapsedDays / 30);
  if (elapsedMonths < 12) {
    return relativeTime.format(-elapsedMonths, "month");
  }
  return relativeTime.format(-Math.floor(elapsedMonths / 12), "year");
}

function getExpirationStatus(
  expiresAt: string | null | undefined,
  t: (key: string) => string,
): { text: string; color: string; isExpired: boolean; daysLeft: number } {
  if (!expiresAt) {
    return {
      text: t("noExpiration"),
      color: "bg-slate-50 text-slate-600 border-slate-200",
      isExpired: false,
      daysLeft: 999,
    };
  }

  try {
    const expiryDate = new Date(expiresAt);
    const now = new Date();
    const diffMs = expiryDate.getTime() - now.getTime();
    const daysLeft = Math.ceil(diffMs / 86400000);

    if (daysLeft < 0) {
      // Expired
      const daysAgo = Math.abs(daysLeft);
      return {
        text: `🔴 ${t("expiredAgo")} ${daysAgo}${t("daysAgo")}`.replace(
          "days ago",
          "d",
        ),
        color: "bg-red-50 text-red-700 border-red-200",
        isExpired: true,
        daysLeft,
      };
    } else if (daysLeft === 0) {
      // Expires today
      return {
        text: `⏰ ${t("expiresTomorrow")}`.replace(
          "Expires tomorrow",
          "Expires today",
        ),
        color: "bg-orange-50 text-orange-700 border-orange-200",
        isExpired: false,
        daysLeft,
      };
    } else if (daysLeft === 1) {
      // Expires tomorrow
      return {
        text: `⏰ ${t("expiresTomorrow")}`,
        color: "bg-orange-50 text-orange-700 border-orange-200",
        isExpired: false,
        daysLeft,
      };
    } else if (daysLeft <= 7) {
      // Expires within a week
      return {
        text: `⏰ ${t("expiresIn")} ${daysLeft}${t("daysLeft")}`.replace(
          "days left",
          "d",
        ),
        color: "bg-yellow-50 text-yellow-700 border-yellow-200",
        isExpired: false,
        daysLeft,
      };
    } else {
      // Safe - expires later
      return {
        text: `⏰ ${t("expiresIn")} ${daysLeft}${t("daysLeft")}`.replace(
          "days left",
          "d",
        ),
        color: "bg-emerald-50 text-emerald-700 border-emerald-200",
        isExpired: false,
        daysLeft,
      };
    }
  } catch {
    return {
      text: "—",
      color: "bg-slate-50 text-slate-600 border-slate-200",
      isExpired: false,
      daysLeft: 999,
    };
  }
}

function getQuoteDisplayStatus(quote: Quote): QuoteDisplayStatus {
  if (
    quote.status === "PENDING" &&
    quote.validUntil &&
    new Date(quote.validUntil).getTime() < Date.now()
  ) {
    return "EXPIRED";
  }
  return quote.status;
}

function getStatusLabel(
  status: QuoteDisplayStatus | BuyerRequestStatus,
  t: (key: string) => string,
) {
  switch (status) {
    case "DRAFT":
      return t("quoteStatusDraft");
    case "PENDING":
      return t("quoteStatusSent");
    case "APPROVED":
      return t("quoteStatusAccepted");
    case "REJECTED":
      return t("quoteStatusRejected");
    case "CONVERTED":
      return t("quoteStatusConverted");
    case "EXPIRED":
      return t("quoteStatusExpired");
    case "REVISION_REQUESTED":
      return "Revision requested";
    case "REVISED":
      return "Revised";
    case "WITHDRAWN":
      return "Withdrawn";
    default:
      return status.toLowerCase();
  }
}

function StatusBadge({
  status,
  t,
}: {
  status: QuoteDisplayStatus | BuyerRequestStatus;
  t: (key: string) => string;
}) {
  const classes: Record<QuoteDisplayStatus | BuyerRequestStatus, string> = {
    DRAFT: "bg-slate-100 text-slate-700",
    PENDING: "bg-blue-100 text-blue-800",
    APPROVED: "bg-emerald-100 text-emerald-800",
    REJECTED: "bg-rose-100 text-rose-700",
    CONVERTED: "bg-sky-100 text-sky-800",
    EXPIRED: "bg-red-100 text-red-800",
    SUBMITTED: "bg-blue-100 text-blue-800",
    REVIEWED: "bg-amber-100 text-amber-800",
    QUOTED: "bg-violet-100 text-violet-800",
    REVISION_REQUESTED: "bg-orange-100 text-orange-800",
    REVISED: "bg-indigo-100 text-indigo-800",
    ACCEPTED: "bg-emerald-100 text-emerald-800",
    DECLINED: "bg-rose-100 text-rose-700",
    CANCELLED: "bg-slate-100 text-slate-600",
    WITHDRAWN: "bg-slate-200 text-slate-700",
  };
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${classes[status]}`}
    >
      {getStatusLabel(status, t)}
    </span>
  );
}

function RfqPaymentTermsFields({
  request,
  draft,
  creditTerms,
  paymentSchedules,
  loading,
  error,
  onChange,
}: {
  request: BuyerRequest;
  draft: SupplierQuoteDraft | undefined;
  creditTerms: SupplierCreditTerm[];
  paymentSchedules: SupplierPaymentSchedule[];
  loading: boolean;
  error: string | null;
  onChange: (update: Partial<SupplierQuoteDraft>) => void;
}) {
  const previousTerms = request.quoteVersions[0]?.paymentTermsVersion;
  const paymentModel =
    draft?.paymentModel ?? previousTerms?.model ?? "PAYMENT_SCHEDULE";
  const creditTermId =
    draft?.creditTermId ??
    previousTerms?.creditTermId ??
    creditTerms[0]?.id ??
    "";
  const previousIsCustomSchedule =
    previousTerms?.model === "PAYMENT_SCHEDULE" &&
    (!previousTerms.paymentScheduleId ||
      !paymentSchedules.some(
        (schedule) => schedule.id === previousTerms.paymentScheduleId,
      ));
  const scheduleId =
    draft?.scheduleId ??
    (previousTerms?.model === "PAYMENT_SCHEDULE"
      ? previousIsCustomSchedule
        ? CUSTOM_SCHEDULE_OPTION
        : (previousTerms.paymentScheduleId ?? CUSTOM_SCHEDULE_OPTION)
      : undefined) ??
    paymentSchedules[0]?.id ??
    CUSTOM_SCHEDULE_OPTION;
  const customTranches =
    draft?.customTranches ??
    (previousIsCustomSchedule && previousTerms
      ? previousTerms.tranches.map((tranche) => ({
          label: tranche.label,
          percentage: String(tranche.percentage),
          milestone: tranche.milestone,
        }))
      : defaultCustomTranches);

  return (
    <section className="mt-4 rounded-lg border border-teal-200 bg-teal-50/60 p-4">
      <h4 className="font-semibold text-slate-800">Payment arrangement</h4>
      <p className="mt-1 text-xs text-slate-600">
        The buyer will review and accept this arrangement with your quotation.
      </p>
      {loading ? (
        <p className="mt-3 text-sm text-slate-600">
          Loading your payment terms...
        </p>
      ) : error ? (
        <p role="alert" className="mt-3 text-sm text-red-700">
          Unable to load payment arrangements: {error}
        </p>
      ) : (
        <>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-sm font-medium text-slate-700">
              Payment model
              <select
                value={paymentModel}
                onChange={(event) =>
                  onChange({
                    paymentModel: event.target.value as
                      | "CREDIT_TERMS"
                      | "PAYMENT_SCHEDULE",
                  })
                }
                className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
              >
                <option value="CREDIT_TERMS" disabled={creditTerms.length === 0}>
                  Credit terms
                </option>
                <option value="PAYMENT_SCHEDULE">Payment schedule</option>
              </select>
            </label>
            {paymentModel === "CREDIT_TERMS" ? (
              <label className="text-sm font-medium text-slate-700">
                Credit term
                <select
                  required
                  value={creditTermId}
                  onChange={(event) =>
                    onChange({ creditTermId: event.target.value })
                  }
                  className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="" disabled>
                    Select a credit term
                  </option>
                  {creditTerms.map((term) => (
                    <option key={term.id} value={term.id}>
                      {term.name} · Net {term.netDays}
                      {term.discountPercent !== null
                        ? ` · ${term.discountPercent}% early discount`
                        : ""}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <label className="text-sm font-medium text-slate-700">
                Payment schedule
                <select
                  value={scheduleId}
                  onChange={(event) =>
                    onChange({ scheduleId: event.target.value })
                  }
                  className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                >
                  {paymentSchedules.map((schedule) => (
                    <option key={schedule.id} value={schedule.id}>
                      {schedule.name}
                    </option>
                  ))}
                  <option value={CUSTOM_SCHEDULE_OPTION}>Custom schedule</option>
                </select>
              </label>
            )}
          </div>
          {paymentModel === "PAYMENT_SCHEDULE" &&
            scheduleId === CUSTOM_SCHEDULE_OPTION && (
              <div className="mt-4 space-y-3">
                <label className="block text-sm font-medium text-slate-700">
                  Schedule name
                  <input
                    value={
                      draft?.customScheduleName ??
                      previousTerms?.scheduleName ??
                      "Custom payment schedule"
                    }
                    onChange={(event) =>
                      onChange({ customScheduleName: event.target.value })
                    }
                    maxLength={120}
                    required
                    className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                  />
                </label>
                {customTranches.map((tranche, index) => (
                  <div
                    key={index}
                    className="grid gap-3 rounded-md border border-teal-100 bg-white p-3 sm:grid-cols-3"
                  >
                    <label className="text-sm font-medium text-slate-700">
                      Milestone label
                      <input
                        value={tranche.label}
                        onChange={(event) =>
                          onChange({
                            customTranches: customTranches.map((item, i) =>
                              i === index
                                ? { ...item, label: event.target.value }
                                : item,
                            ),
                          })
                        }
                        maxLength={120}
                        required
                        className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                      Percentage
                      <input
                        type="number"
                        min="0.01"
                        max="100"
                        step="0.01"
                        value={tranche.percentage}
                        onChange={(event) =>
                          onChange({
                            customTranches: customTranches.map((item, i) =>
                              i === index
                                ? { ...item, percentage: event.target.value }
                                : item,
                            ),
                          })
                        }
                        required
                        className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
                      />
                    </label>
                    <label className="text-sm font-medium text-slate-700">
                      Trigger
                      <select
                        value={tranche.milestone}
                        onChange={(event) =>
                          onChange({
                            customTranches: customTranches.map((item, i) =>
                              i === index
                                ? {
                                    ...item,
                                    milestone: event.target.value as typeof item.milestone,
                                  }
                                : item,
                            ),
                          })
                        }
                        className="mt-1 block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm"
                      >
                        <option value="ORDER_ACCEPTED">Order accepted</option>
                        <option value="PRODUCTION_COMPLETE">
                          Production complete
                        </option>
                        <option value="BEFORE_SHIPMENT">Before shipment</option>
                        <option value="BEFORE_DELIVERY">Before delivery</option>
                      </select>
                    </label>
                    {customTranches.length > 1 && (
                      <button
                        type="button"
                        className="text-left text-xs font-semibold text-red-700"
                        onClick={() =>
                          onChange({
                            customTranches: customTranches.filter(
                              (_, i) => i !== index,
                            ),
                          })
                        }
                      >
                        Remove milestone
                      </button>
                    )}
                  </div>
                ))}
                <button
                  type="button"
                  className="text-sm font-semibold text-teal-800"
                  onClick={() =>
                    onChange({
                      customTranches: [
                        ...customTranches,
                        {
                          label: `Milestone ${customTranches.length + 1}`,
                          percentage: "",
                          milestone: "BEFORE_DELIVERY",
                        },
                      ],
                    })
                  }
                >
                  Add milestone
                </button>
              </div>
            )}
        </>
      )}
    </section>
  );
}

export default function QuotesPage() {
  const { t } = useLanguage();
  const searchParams = useSearchParams();
  const notificationRequestId =
    searchParams.get("kind") === "BUYER_RFQ" &&
    searchParams.get("action") === "respond"
      ? searchParams.get("referenceId")
      : null;
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const quotesRef = useRef<Quote[]>([]);
  const [status, setStatus] = useState<InboxStatus>("ALL");
  const [recordType, setRecordType] = useState<RecordTypeFilter>("ALL");
  const [archiveFilter, setArchiveFilter] = useState<ArchiveFilter>("ACTIVE");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const quotesLoadId = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const [workingId, setWorkingId] = useState<string | null>(null);
  const [selected, setSelected] = useState<Quote | null>(null);
  const [detail, setDetail] = useState<QuoteItemsResponse | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [convertQuote, setConvertQuote] = useState<Quote | null>(null);
  const [convertError, setConvertError] = useState<string | null>(null);
  const [buyerRequests, setBuyerRequests] = useState<BuyerRequest[]>([]);
  const [buyerRequestsLoading, setBuyerRequestsLoading] = useState(true);
  const [buyerRequestsError, setBuyerRequestsError] = useState<string | null>(
    null,
  );
  const [buyerRequestsNotice, setBuyerRequestsNotice] = useState<string | null>(
    null,
  );
  const buyerRequestsRef = useRef<BuyerRequest[]>([]);
  const buyerRequestsLoadId = useRef(0);
  const openedNotificationRequestId = useRef<string | null>(null);
  const [buyerRequestsHasMore, setBuyerRequestsHasMore] = useState(false);
  const [buyerRequestsLoadingMore, setBuyerRequestsLoadingMore] =
    useState(false);
  const [expandedRequestId, setExpandedRequestId] = useState<string | null>(
    null,
  );
  const [isExpandedRequestVisible, setIsExpandedRequestVisible] =
    useState(false);
  const expandedRequestDetailsRef = useRef<HTMLDivElement | null>(null);
  const [quoteDrafts, setQuoteDrafts] = useState<
    Record<string, SupplierQuoteDraft>
  >({});
  const [submittingQuoteId, setSubmittingQuoteId] = useState<string | null>(
    null,
  );
  const [creditTerms, setCreditTerms] = useState<SupplierCreditTerm[]>([]);
  const [paymentSchedules, setPaymentSchedules] = useState<
    SupplierPaymentSchedule[]
  >([]);
  const [paymentOptionsLoading, setPaymentOptionsLoading] = useState(true);
  const [paymentOptionsError, setPaymentOptionsError] = useState<string | null>(
    null,
  );

  useEffect(() => {
    let active = true;
    const loadPaymentOptions = async () => {
      try {
        const [creditResponse, scheduleResponse] = await Promise.all([
          apiFetch.get("/payment-terms?skip=0&take=100", {
            withCredentials: true,
          }),
          apiFetch.get("/payment-schedules", { withCredentials: true }),
        ]);
        if (!active) return;
        setCreditTerms(responseList<SupplierCreditTerm>(creditResponse.data));
        setPaymentSchedules(
          responseList<SupplierPaymentSchedule>(scheduleResponse.data),
        );
      } catch (loadError) {
        if (active) setPaymentOptionsError(errorMessage(loadError));
      } finally {
        if (active) setPaymentOptionsLoading(false);
      }
    };
    void loadPaymentOptions();
    return () => {
      active = false;
    };
  }, []);

  const loadBuyerRequests = useCallback(
    async (append = false) => {
      const loadId = ++buyerRequestsLoadId.current;
      if (
        recordType === "QUOTE" ||
        (status !== "ALL" && quoteStatuses.has(status as QuoteStatus))
      ) {
        buyerRequestsRef.current = [];
        setBuyerRequests([]);
        setBuyerRequestsHasMore(false);
        setBuyerRequestsError(null);
        setBuyerRequestsLoading(false);
        setBuyerRequestsLoadingMore(false);
        return;
      }
      const skip = append ? buyerRequestsRef.current.length : 0;
      if (append) setBuyerRequestsLoadingMore(true);
      else {
        setBuyerRequestsLoading(true);
        setBuyerRequestsError(null);
      }
      try {
        const query = new URLSearchParams({
          skip: String(skip),
          take: String(PAGE_SIZE),
          archived: String(archiveFilter === "ARCHIVED"),
        });
        const notificationParams = new URLSearchParams(window.location.search);
        const notificationRequestId =
          notificationParams.get("kind") === "BUYER_RFQ" &&
          notificationParams.get("action") === "respond"
            ? notificationParams.get("referenceId")
            : null;
        if (appliedSearch) query.set("search", appliedSearch);
        else if (!append && notificationRequestId) {
          query.set("search", notificationRequestId);
        }
        if (status !== "ALL") query.set("status", status);
        const response = await apiFetch.get(
          `/marketplace/supplier/requests?${query.toString()}`,
          { withCredentials: true },
        );
        if (loadId !== buyerRequestsLoadId.current) return;
        const batch: BuyerRequest[] = Array.isArray(response.data)
          ? response.data
          : [];
        setBuyerRequests((current) => {
          const next = append ? [...current, ...batch] : batch;
          buyerRequestsRef.current = next;
          return next;
        });
        setBuyerRequestsHasMore(batch.length === PAGE_SIZE);
      } catch (requestError) {
        if (loadId === buyerRequestsLoadId.current) {
          setBuyerRequestsError(errorMessage(requestError));
        }
      } finally {
        if (loadId === buyerRequestsLoadId.current) {
          setBuyerRequestsLoading(false);
          setBuyerRequestsLoadingMore(false);
        }
      }
    },
    [appliedSearch, archiveFilter, recordType, status],
  );

  const updateQuoteDraft = (
    requestId: string,
    update: Partial<SupplierQuoteDraft>,
  ) => {
    setQuoteDrafts((current) => ({
      ...current,
      [requestId]: {
        prices: update.prices ?? current[requestId]?.prices ?? {},
        quantities: update.quantities ?? current[requestId]?.quantities ?? {},
        message: update.message ?? current[requestId]?.message ?? "",
        validUntil: update.validUntil ?? current[requestId]?.validUntil ?? "",
        paymentModel:
          update.paymentModel ?? current[requestId]?.paymentModel,
        creditTermId:
          update.creditTermId ?? current[requestId]?.creditTermId,
        scheduleId: update.scheduleId ?? current[requestId]?.scheduleId,
        customScheduleName:
          update.customScheduleName ??
          current[requestId]?.customScheduleName,
        customTranches:
          update.customTranches ?? current[requestId]?.customTranches,
      },
    }));
  };

  const submitBuyerQuote = async (request: BuyerRequest) => {
    const previousTerms = request.quoteVersions[0]?.paymentTermsVersion;
    const draft = quoteDrafts[request.id] ?? {
      prices: {},
      quantities: {},
      message: "",
      validUntil: "",
    };
    const paymentModel =
      draft.paymentModel ?? previousTerms?.model ?? "PAYMENT_SCHEDULE";
    const creditTermId =
      draft.creditTermId ?? previousTerms?.creditTermId ?? creditTerms[0]?.id ?? "";
    const previousIsCustomSchedule =
      previousTerms?.model === "PAYMENT_SCHEDULE" &&
      (!previousTerms.paymentScheduleId ||
        !paymentSchedules.some(
          (schedule) => schedule.id === previousTerms.paymentScheduleId,
        ));
    const scheduleId =
      draft.scheduleId ??
      (previousTerms?.model === "PAYMENT_SCHEDULE"
        ? previousIsCustomSchedule
          ? CUSTOM_SCHEDULE_OPTION
          : (previousTerms.paymentScheduleId ?? CUSTOM_SCHEDULE_OPTION)
        : undefined) ??
      paymentSchedules[0]?.id ??
      CUSTOM_SCHEDULE_OPTION;
    const customTranches =
      draft.customTranches ??
      (previousIsCustomSchedule && previousTerms
        ? previousTerms.tranches.map((tranche) => ({
            label: tranche.label,
            percentage: String(tranche.percentage),
            milestone: tranche.milestone,
          }))
        : defaultCustomTranches);
    if (draft.validUntil && draft.validUntil < currentUtcDate()) {
      setBuyerRequestsError(
        "The quotation validity date has passed. Choose today or a future date.",
      );
      return;
    }
    if (paymentOptionsLoading) {
      setBuyerRequestsError("Payment arrangements are still loading.");
      return;
    }
    if (paymentOptionsError) {
      setBuyerRequestsError(paymentOptionsError);
      return;
    }
    const items = request.items.map((item) => ({
      requestItemId: item.id,
      quantity: Number(
        draft.quantities[item.id] ??
          (request.status === "REVISION_REQUESTED"
            ? (request.revisionRequests[
                request.revisionRequests.length - 1
              ]?.items.find(
                (revisionItem) => revisionItem.requestItemId === item.id,
              )?.quantity ??
              request.quoteVersions[0]?.items.find(
                (quoteItem) => quoteItem.requestItemId === item.id,
              )?.quantity ??
              item.quantity)
            : item.quantity),
      ),
      unitPrice: Number(draft.prices[item.id]),
    }));
    if (
      items.some(
        (item) =>
          draft.prices[item.requestItemId] === undefined ||
          draft.prices[item.requestItemId].trim() === "" ||
          !Number.isFinite(item.unitPrice) ||
          item.unitPrice < 0 ||
          !Number.isInteger(item.quantity) ||
          item.quantity < 1 ||
          item.quantity > 1000000,
      )
    ) {
      setBuyerRequestsError(
        "Enter a valid unit price for every requested item before sending the quotation.",
      );
      return;
    }

    let terms: RfqPaymentTermsInput;
    if (paymentModel === "CREDIT_TERMS") {
      if (!creditTerms.some((term) => term.id === creditTermId)) {
        setBuyerRequestsError("Select one of your saved credit terms.");
        return;
      }
      terms = {
        model: "CREDIT_TERMS",
        creditTermId,
        message: "Merchant proposed payment terms.",
      };
    } else if (scheduleId !== CUSTOM_SCHEDULE_OPTION) {
      if (!paymentSchedules.some((schedule) => schedule.id === scheduleId)) {
        setBuyerRequestsError("Select one of your saved payment schedules.");
        return;
      }
      const savedSchedule = paymentSchedules.find(
        (schedule) => schedule.id === scheduleId,
      )!;
      const structure =
        savedSchedule.milestones.length === 1
          ? "FULL_PAYMENT"
          : savedSchedule.milestones.length === 2
            ? "DEPOSIT_BALANCE"
            : "MILESTONE";
      terms = {
        model: "PAYMENT_SCHEDULE",
        structure,
        scheduleId,
        message: "Merchant proposed payment terms.",
      };
    } else {
      const tranches = customTranches.map((tranche) => ({
        label: tranche.label.trim(),
        percentage: Number(tranche.percentage),
        milestone: tranche.milestone,
        dueInDays: 0,
      }));
      if (
        tranches.length < 1 ||
        tranches.some(
          (tranche) =>
            !tranche.label ||
            !Number.isFinite(tranche.percentage) ||
            tranche.percentage <= 0,
        ) ||
        Math.abs(
          tranches.reduce((total, tranche) => total + tranche.percentage, 0) -
            100,
        ) > 0.000001
      ) {
        setBuyerRequestsError(
          "Custom payment milestones need labels, positive percentages, and a 100% total.",
        );
        return;
      }
      terms = {
        model: "PAYMENT_SCHEDULE",
        structure:
          tranches.length === 1
            ? "FULL_PAYMENT"
            : tranches.length === 2
              ? "DEPOSIT_BALANCE"
              : "MILESTONE",
        scheduleName:
          draft.customScheduleName?.trim() || "Custom payment schedule",
        tranches,
        message: "Merchant proposed payment terms.",
      };
    }

    setSubmittingQuoteId(request.id);
    setBuyerRequestsError(null);
    setBuyerRequestsNotice(null);
    try {
      await apiFetch.post(
        `/marketplace/supplier/requests/${request.id}/quote`,
        {
          items,
          message: draft.message,
          terms,
          ...(draft.validUntil ? { validUntil: draft.validUntil } : {}),
        },
        { withCredentials: true },
      );
      setExpandedRequestId(null);
      setBuyerRequestsNotice(
        request.status === "REVISION_REQUESTED"
          ? "Revised quotation sent to the buyer successfully."
          : "Quotation sent to the buyer successfully.",
      );
      await loadBuyerRequests();
    } catch (submitError) {
      setBuyerRequestsError(errorMessage(submitError));
    } finally {
      setSubmittingQuoteId(null);
    }
  };

  const withdrawBuyerQuote = async (request: BuyerRequest) => {
    const confirmation = await Swal.fire({
      icon: "warning",
      title: "Withdraw this quotation?",
      text: "The buyer will no longer be able to accept this quotation.",
      showCancelButton: true,
      confirmButtonText: "Withdraw quotation",
      cancelButtonText: "Keep quotation",
      confirmButtonColor: "#b42318",
    });
    if (!confirmation.isConfirmed) return;

    setWorkingId(request.id);
    setBuyerRequestsError(null);
    try {
      await apiFetch.post(
        `/marketplace/supplier/requests/${request.id}/withdraw`,
        {},
        { withCredentials: true },
      );
      setBuyerRequestsNotice("Quotation withdrawn.");
      setExpandedRequestId(null);
      await loadBuyerRequests();
    } catch (withdrawError) {
      setBuyerRequestsError(errorMessage(withdrawError));
    } finally {
      setWorkingId(null);
    }
  };

  const loadQuotes = useCallback(
    async (append = false) => {
      const loadId = ++quotesLoadId.current;
      if (
        recordType === "BUYER_RFQ" ||
        (status !== "ALL" &&
          buyerRequestStatuses.has(status as BuyerRequestStatus))
      ) {
        quotesRef.current = [];
        setQuotes([]);
        setHasMore(false);
        setError(null);
        setLoading(false);
        setLoadingMore(false);
        return;
      }
      const skip = append ? quotesRef.current.length : 0;
      if (append) setLoadingMore(true);
      else {
        setLoading(true);
        setError(null);
      }
      try {
        const query = new URLSearchParams({
          skip: String(skip),
          take: String(PAGE_SIZE),
          archived: String(archiveFilter === "ARCHIVED"),
        });
        if (appliedSearch) query.set("search", appliedSearch);
        if (status !== "ALL") query.set("status", status);
        const response = await apiFetch.get(`/quotes?${query.toString()}`, {
          withCredentials: true,
        });
        if (loadId !== quotesLoadId.current) return;
        const batch: Quote[] = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.data)
            ? response.data.data
            : [];
        setQuotes((current) => {
          const next = append ? [...current, ...batch] : batch;
          quotesRef.current = next;
          return next;
        });
        setHasMore(batch.length === PAGE_SIZE);
      } catch (loadError) {
        if (loadId === quotesLoadId.current) setError(errorMessage(loadError));
      } finally {
        if (loadId === quotesLoadId.current) {
          setLoading(false);
          setLoadingMore(false);
        }
      }
    },
    [appliedSearch, archiveFilter, recordType, status],
  );

  const respondToPaymentTerms = async (quote: Quote) => {
    const latest = quote.paymentTerms?.versions[0];
    if (!latest || quote.paymentTerms?.status !== "NEGOTIATING") return;
    let terms: SupplierPaymentTermsInput;
    if (latest.model === "CREDIT_TERMS") {
      const proposal = await Swal.fire({
        title: "Counter-propose credit terms",
        text: "Enter due days, early-payment discount percent, and discount window days, separated by commas. Leave both discount values blank for no discount.",
        input: "text",
        inputValue: [
          latest.dueAfterDays ?? 30,
          latest.earlyPaymentDiscount ?? "",
          latest.discountDays ?? "",
        ].join(","),
        showCancelButton: true,
        confirmButtonText: "Send counter-proposal",
        confirmButtonColor: "#31a69c",
      });
      if (!proposal.isConfirmed) return;
      const [dueText, discountText, discountDaysText] = String(proposal.value)
        .split(",")
        .map((value) => value.trim());
      const dueAfterDays = Number(dueText);
      const earlyPaymentDiscount =
        discountText === "" ? null : Number(discountText);
      const discountDays =
        discountDaysText === "" ? null : Number(discountDaysText);
      if (
        !Number.isInteger(dueAfterDays) ||
        dueAfterDays < 0 ||
        (earlyPaymentDiscount !== null &&
          (!Number.isFinite(earlyPaymentDiscount) ||
            earlyPaymentDiscount <= 0 ||
            earlyPaymentDiscount > 100)) ||
        (earlyPaymentDiscount === null) !== (discountDays === null) ||
        (discountDays !== null &&
          (!Number.isInteger(discountDays) ||
            discountDays < 1 ||
            discountDays >= dueAfterDays))
      ) {
        await Swal.fire(
          "Invalid payment terms",
          "Enter a valid credit period and optional discount.",
          "error",
        );
        return;
      }
      terms = {
        model: "CREDIT_TERMS",
        creditTerms: {
          name: latest.creditTermName ?? "Credit terms",
          dueAfterDays,
          earlyPaymentDiscount,
          discountDays,
        },
        message: "Merchant proposed revised credit terms.",
      };
    } else {
      const proposal = await Swal.fire({
        title: "Counter-propose payment schedule",
        text: "Enter percentages separated by commas in the same order as the buyer's proposal.",
        input: "text",
        inputValue: latest.tranches
          .map((tranche) => tranche.percentage)
          .join(","),
        showCancelButton: true,
        confirmButtonText: "Send counter-proposal",
        confirmButtonColor: "#31a69c",
      });
      if (!proposal.isConfirmed) return;
      const values = String(proposal.value)
        .split(",")
        .map((value) => Number(value.trim()));
      if (
        values.length !== latest.tranches.length ||
        values.some((value) => !Number.isFinite(value) || value <= 0) ||
        Math.abs(values.reduce((sum, value) => sum + value, 0) - 100) > 0.000001
      ) {
        await Swal.fire(
          "Invalid payment terms",
          "Use positive values and make the percentage total 100%.",
          "error",
        );
        return;
      }
      const structure =
        latest.structure === "FULL_PAYMENT" ||
        latest.structure === "DEPOSIT_BALANCE" ||
        latest.structure === "MILESTONE"
          ? latest.structure
          : latest.tranches.length === 1
            ? "FULL_PAYMENT"
            : latest.tranches.length === 2
              ? "DEPOSIT_BALANCE"
              : "MILESTONE";
      terms = {
        model: "PAYMENT_SCHEDULE",
        structure,
        message: "Merchant proposed a revised payment schedule.",
        tranches: latest.tranches.map((tranche, index) => ({
          label: tranche.label,
          percentage: values[index],
          milestone: tranche.milestone,
          dueInDays: tranche.dueInDays,
        })),
      };
    }

    setWorkingId(quote.id);
    try {
      await apiFetch.post(`/quotes/${quote.id}/payment-terms`, terms, {
        withCredentials: true,
      });
      await loadQuotes();
    } catch (submitError) {
      setError(errorMessage(submitError));
    } finally {
      setWorkingId(null);
    }
  };

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setAppliedSearch(search.trim());
    }, 300);
    return () => window.clearTimeout(timeout);
  }, [search]);

  useEffect(() => {
    void loadQuotes();
  }, [loadQuotes]);

  useEffect(() => {
    void loadBuyerRequests();
  }, [loadBuyerRequests]);

  useEffect(() => {
    const openRequest = (event: Event) => {
      const requestId = (
        event as CustomEvent<{ requestId?: string }>
      ).detail?.requestId;
      if (!requestId) return;
      if (buyerRequests.some((request) => request.id === requestId)) {
        openedNotificationRequestId.current = requestId;
        setExpandedRequestId(requestId);
      } else {
        setSearch(requestId);
        setAppliedSearch(requestId);
      }
    };
    window.addEventListener("merchant-open-rfq", openRequest);
    return () => window.removeEventListener("merchant-open-rfq", openRequest);
  }, [buyerRequests]);

  useEffect(() => {
    if (
      !notificationRequestId ||
      openedNotificationRequestId.current === notificationRequestId ||
      !buyerRequests.some((request) => request.id === notificationRequestId)
    ) {
      return;
    }
    openedNotificationRequestId.current = notificationRequestId;
    setExpandedRequestId(notificationRequestId);
  }, [buyerRequests, notificationRequestId]);

  useEffect(() => {
    if (!expandedRequestId) return;

    void apiFetch
      .patch(
        `/marketplace/supplier/requests/${expandedRequestId}/notifications/read`,
        {},
        { withCredentials: true },
      )
      .then(() => {
        window.dispatchEvent(new Event("merchant-notifications-updated"));
      })
      .catch((readError) => {
        setBuyerRequestsError(errorMessage(readError));
      });

    const params = new URLSearchParams(window.location.search);
    if (
      params.get("action") === "respond" &&
      params.get("referenceId") === expandedRequestId
    ) {
      document
        .getElementById(`buyer-quote-form-${expandedRequestId}`)
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, [expandedRequestId]);

  useEffect(() => {
    const detailsElement = expandedRequestDetailsRef.current;
    if (!expandedRequestId || !detailsElement) {
      setIsExpandedRequestVisible(false);
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      setIsExpandedRequestVisible(entry.isIntersecting);
    });
    observer.observe(detailsElement);

    return () => observer.disconnect();
  }, [buyerRequests, expandedRequestId]);

  const showDetail = async (quote: Quote) => {
    setSelected(quote);
    setDetail(null);
    setDetailLoading(true);
    try {
      const response = await apiFetch.get(`/quotes/${quote.id}/items`, {
        withCredentials: true,
      });
      setDetail(response.data);

      // Log view activity in background
      apiFetch
        .post(
          `/quotes/${quote.id}/activity`,
          { type: "VIEW" },
          { withCredentials: true },
        )
        .catch((error) => console.error("Failed to log view activity:", error));
    } catch (loadError) {
      Swal.fire("Could not load quote", errorMessage(loadError), "error");
    } finally {
      setDetailLoading(false);
    }
  };

  const openConvert = (quote: Quote) => {
    setConvertQuote(quote);
    setConvertError(null);
  };

  const convert = async () => {
    if (!convertQuote) return;
    setWorkingId(convertQuote.id);
    setConvertError(null);
    try {
      await apiFetch.post(
        `/quotes/${convertQuote.id}/convert`,
        {},
        { withCredentials: true },
      );
      setConvertQuote(null);
      await loadQuotes();
      Swal.fire(
        "Quote converted",
        "An order was created from this quote.",
        "success",
      );
    } catch (actionError) {
      setConvertError(errorMessage(actionError));
    } finally {
      setWorkingId(null);
    }
  };

  const inboxRows = useMemo<InboxRow[]>(() => {
    const rows: InboxRow[] = [
      ...buyerRequests.map((request) => ({
        kind: "BUYER_RFQ" as const,
        id: request.id,
        status: request.status as BuyerRequestStatus,
        request,
      })),
      ...quotes.map((quote) => ({
        kind: "QUOTE" as const,
        id: quote.id,
        status: quote.status,
        quote,
      })),
    ];
    return rows.sort((a, b) => {
      if (a.kind === "BUYER_RFQ" && b.kind === "BUYER_RFQ") {
        return (
          new Date(b.request.createdAt).getTime() -
          new Date(a.request.createdAt).getTime()
        );
      }
      if (a.kind !== b.kind) return a.kind === "BUYER_RFQ" ? -1 : 1;
      return b.id.localeCompare(a.id);
    });
  }, [buyerRequests, quotes]);

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase();
    return inboxRows.filter((row) => {
      if (recordType !== "ALL" && row.kind !== recordType) return false;
      if (status !== "ALL" && row.status !== status) return false;
      if (!term) return true;
      const searchable =
        row.kind === "BUYER_RFQ"
          ? [
              row.id,
              row.request.buyerBusiness.name,
              row.request.buyerBusiness.email,
              row.request.requestedBy.firstName,
              row.request.requestedBy.lastName,
              row.request.requestedBy.email,
            ]
          : [
              row.id,
              row.quote.customer?.name,
              row.quote.customer?.email,
              row.quote.store?.name,
            ];
      return searchable.some((value) =>
        String(value ?? "")
          .toLowerCase()
          .includes(term),
      );
    });
  }, [inboxRows, recordType, search, status]);

  const refreshInbox = async () => {
    await Promise.all([loadQuotes(), loadBuyerRequests()]);
  };

  const loadMoreInbox = async () => {
    const tasks: Promise<void>[] = [];
    if (hasMore) tasks.push(loadQuotes(true));
    if (buyerRequestsHasMore) tasks.push(loadBuyerRequests(true));
    await Promise.all(tasks);
  };

  return (
    <main className="mx-auto max-w-7xl p-5 md:p-8">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 text-sm font-medium text-[#31a69c]">Sales</p>
          <h1 className="text-2xl font-semibold text-slate-800">
            {t("quotesTitle")}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("quotesPageDescription")}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => void refreshInbox()}
            disabled={loading || buyerRequestsLoading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw
              size={16}
              className={loading || buyerRequestsLoading ? "animate-spin" : ""}
            />
            {t("refresh")}
          </button>
          <Link
            href="/orders/quotes/new"
            className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-[#278c83]"
          >
            <Plus size={16} />
            Create sales quote
          </Link>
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
            onClick={() => void loadQuotes()}
          >
            Try again
          </button>
        </div>
      )}
      {buyerRequestsError && (
        <div
          role="alert"
          className="mb-5 flex items-center justify-between gap-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{buyerRequestsError}</span>
          <button
            type="button"
            className="shrink-0 font-medium underline"
            onClick={() => void loadBuyerRequests()}
          >
            Try again
          </button>
        </div>
      )}
      {buyerRequestsNotice && (
        <div
          role="status"
          className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800"
        >
          {buyerRequestsNotice}
        </div>
      )}

      {/* Quote Analytics */}
      <div className="mb-7">
        <QuoteAnalytics
          quotes={quotesRef.current}
          buyerRequests={buyerRequestsRef.current}
        />
      </div>

      {/* Quote Status Funnel */}
      <div className="mb-7">
        <QuoteStatusFunnel
          quotes={[
            ...quotesRef.current,
            ...buyerRequestsRef.current.map((req) => ({
              status: req.status,
              total: req.items.reduce(
                (sum, item) =>
                  sum + (item.quotedUnitPrice || 0) * item.quantity,
                0,
              ),
              createdAt: req.createdAt,
              quoteValidUntil: req.quoteValidUntil,
            })),
          ]}
        />
      </div>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-medium text-slate-800">
              Quotes & buyer requests
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {filteredRows.length} matching records · {inboxRows.length} loaded
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-[minmax(12rem,1fr)_10rem_10rem_10rem]">
            <label className="relative block w-full">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search buyer, email or full ID..."
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
              />
            </label>
            <select
              value={recordType}
              onChange={(event) =>
                setRecordType(event.target.value as RecordTypeFilter)
              }
              aria-label="Filter record type"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="ALL">All types</option>
              <option value="BUYER_RFQ">Buyer RFQs</option>
              <option value="QUOTE">Sales quotes</option>
            </select>
            <select
              value={archiveFilter}
              onChange={(event) =>
                setArchiveFilter(event.target.value as ArchiveFilter)
              }
              aria-label={t("quoteArchiveFilter")}
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="ACTIVE">{t("active")}</option>
              <option value="ARCHIVED">{t("archived")}</option>
            </select>
            <select
              value={status}
              onChange={(event) => setStatus(event.target.value as InboxStatus)}
              aria-label="Filter status"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm"
            >
              <option value="ALL">All statuses</option>
              {statuses.map((item) => (
                <option value={item} key={item}>
                  {getStatusLabel(item, t)}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading || buyerRequestsLoading ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-14 animate-pulse rounded-lg bg-slate-100"
              />
            ))}
          </div>
        ) : filteredRows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <FileText className="mx-auto mb-3 text-slate-300" size={38} />
            <h3 className="font-medium text-slate-700">
              {search ||
              status !== "ALL" ||
              recordType !== "ALL" ||
              archiveFilter !== "ACTIVE"
                ? "No matching records"
                : "No quotes or buyer RFQs found"}
            </h3>
            <p className="mt-1 text-sm text-slate-500">
              Adjust your search or filters, or refresh the inbox.
            </p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-220 text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-4 py-3 font-medium">Reference</th>
                    <th className="px-4 py-3 font-medium">Buyer / customer</th>
                    <th className="px-4 py-3 font-medium">Store / received</th>
                    <th className="px-4 py-3 text-right font-medium">Items</th>
                    <th className="px-4 py-3 text-right font-medium">Total</th>
                    <th className="px-4 py-3 font-medium">Type</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">{t("expiration")}</th>
                    <th className="px-4 py-3 font-medium">
                      {t("lastActivity")}
                    </th>
                    <th className="px-4 py-3 text-right font-medium">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.map((row) =>
                    row.kind === "BUYER_RFQ" ? (
                      <Fragment key={`rfq-${row.id}`}>
                        <tr className="hover:bg-slate-50/70">
                          <td
                            className="px-4 py-4 font-medium text-slate-800"
                            title={row.id}
                          >
                            {row.id.slice(0, 8).toUpperCase()}
                          </td>
                          <td className="px-4 py-4">
                            <div className="font-medium text-slate-700">
                              {row.request.buyerBusiness.name}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-500">
                              {row.request.buyerBusiness.email}
                            </div>
                          </td>
                          <td className="px-4 py-4 text-slate-500">
                            {new Date(
                              row.request.createdAt,
                            ).toLocaleDateString()}
                          </td>
                          <td className="px-4 py-4 text-right text-slate-600">
                            {row.request.items.length}
                          </td>
                          <td className="px-4 py-4 text-right font-semibold text-slate-800">
                            {row.request.items.some(
                              (item) => item.quotedUnitPrice !== null,
                            )
                              ? money(
                                  row.request.items.reduce(
                                    (sum, item) =>
                                      sum +
                                      item.quantity *
                                        (item.quotedUnitPrice ?? 0),
                                    0,
                                  ),
                                  row.request.currency,
                                )
                              : "—"}
                          </td>
                          <td className="px-4 py-4">
                            <span className="rounded-full bg-violet-50 px-2.5 py-1 text-xs font-semibold text-violet-700">
                              Buyer RFQ
                            </span>
                          </td>
                          <td className="px-4 py-4">
                            <StatusBadge status={row.status} t={t} />
                          </td>
                          <td className="px-4 py-4">
                            {(() => {
                              const expStatus = getExpirationStatus(
                                row.request.quoteValidUntil,
                                t,
                              );
                              return (
                                <div
                                  className={`rounded border px-2.5 py-1 text-xs font-medium ${expStatus.color}`}
                                >
                                  {expStatus.text}
                                </div>
                              );
                            })()}
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-600">
                            <div className="text-xs text-slate-500">
                              {t("quoteSent")}
                            </div>
                            <div className="mt-0.5 font-medium text-slate-700">
                              {getRelativeTime(row.request.createdAt, t)}
                            </div>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedRequestId(
                                    expandedRequestId === row.id
                                      ? null
                                      : row.id,
                                  )
                                }
                                className="rounded-lg bg-[#31a69c] px-3 py-2 text-xs font-semibold text-white hover:bg-[#278c83]"
                              >
                                {expandedRequestId === row.id
                                  ? "Close"
                                  : row.status === "SUBMITTED" ||
                                      row.status === "REVIEWED"
                                    ? "Respond"
                                    : row.status === "REVISION_REQUESTED"
                                      ? "Revise quote"
                                      : "View"}
                              </button>
                              <QuoteActions
                                quote={row.request}
                                type="BUYER_RFQ"
                                onAction={() => void loadBuyerRequests()}
                              />
                            </div>
                          </td>
                        </tr>
                        {expandedRequestId === row.id && (
                          <tr className="bg-slate-50/70">
                            <td colSpan={10} className="px-4 py-5">
                              <div
                                ref={expandedRequestDetailsRef}
                                className={`mx-auto max-w-5xl space-y-4 lg:pb-24${notificationRequestId === row.id ? " rounded-xl p-2 ring-2 ring-teal-500 ring-offset-2 scroll-mt-24" : ""}`}
                              >
                                {row.status === "REVISION_REQUESTED" && (
                                  <section className="rounded-xl border border-orange-200 bg-orange-50 p-4 shadow-sm">
                                    <h3 className="font-bold text-orange-900">
                                      Responding to buyer revision #
                                      {row.request.revisionRequests.length}
                                    </h3>
                                    <p className="mt-1 text-sm text-orange-800">
                                      Review the buyer&apos;s latest request
                                      below and send a revised quotation.
                                    </p>
                                    {row.request.revisionRequests[
                                      row.request.revisionRequests.length - 1
                                    ] && (
                                      <blockquote className="mt-3 whitespace-pre-wrap rounded-lg bg-white/80 p-3 text-sm text-slate-800">
                                        {
                                          row.request.revisionRequests[
                                            row.request.revisionRequests
                                              .length - 1
                                          ].message
                                        }
                                      </blockquote>
                                    )}
                                    <div className="mt-3 grid gap-2 sm:grid-cols-2">
                                      {row.request.items.map((item) => {
                                        const latestRevision =
                                          row.request.revisionRequests[
                                            row.request.revisionRequests
                                              .length - 1
                                          ];
                                        const revisionItem =
                                          latestRevision?.items.find(
                                            (entry) =>
                                              entry.requestItemId === item.id,
                                          );
                                        const latestQuoteItem =
                                          row.request.quoteVersions[0]?.items.find(
                                            (entry) =>
                                              entry.requestItemId === item.id,
                                          );
                                        const targetUnitPrice =
                                          revisionItem?.targetUnitPrice ??
                                          (latestRevision?.items.length
                                            ? null
                                            : latestRevision?.requestedPrice);
                                        return (
                                          <div
                                            key={item.id}
                                            className="rounded-lg bg-white/80 px-3 py-2 text-sm text-orange-950"
                                          >
                                            <strong>{item.product.name}</strong>
                                            <div>
                                              Requested quantity:{" "}
                                              {revisionItem?.quantity ??
                                                latestQuoteItem?.quantity ??
                                                item.quantity}
                                            </div>
                                            {targetUnitPrice !== null &&
                                              targetUnitPrice !== undefined && (
                                                <div>
                                                  Target unit price:{" "}
                                                  <strong>
                                                    {money(
                                                      targetUnitPrice,
                                                      row.request.currency,
                                                    )}
                                                  </strong>
                                                </div>
                                              )}
                                          </div>
                                        );
                                      })}
                                    </div>
                                  </section>
                                )}
                                <div
                                  className={`flex items-center justify-between gap-4 rounded-xl border px-4 py-3 shadow-sm sm:px-5 ${
                                    row.status === "SUBMITTED"
                                      ? "border-blue-200 bg-blue-50"
                                      : row.status === "REVISION_REQUESTED"
                                        ? "border-orange-200 bg-orange-50"
                                        : "border-slate-200 bg-slate-50"
                                  }`}
                                >
                                  <div className="flex items-start gap-3">
                                    <span
                                      className={`mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full ${
                                        row.status === "SUBMITTED"
                                          ? "bg-blue-500"
                                          : row.status === "REVISION_REQUESTED"
                                            ? "bg-orange-500"
                                            : "bg-slate-400"
                                      }`}
                                    />
                                    <div>
                                      <h3
                                        className={`text-sm font-bold ${
                                          row.status === "SUBMITTED"
                                            ? "text-blue-900"
                                            : row.status ===
                                                "REVISION_REQUESTED"
                                              ? "text-orange-900"
                                              : "text-slate-800"
                                        }`}
                                      >
                                        {row.status === "SUBMITTED"
                                          ? t("newRfq")
                                          : row.status === "REVISION_REQUESTED"
                                            ? "Revision requested"
                                            : getStatusLabel(row.status, t)}
                                      </h3>
                                      <p className="mt-0.5 text-sm text-slate-600">
                                        {t("received")}{" "}
                                        {getReceivedTimeAgo(
                                          row.request.createdAt,
                                        )}
                                      </p>
                                    </div>
                                  </div>
                                  <span
                                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${
                                      row.status === "SUBMITTED"
                                        ? "bg-blue-100 text-blue-800"
                                        : row.status === "REVISION_REQUESTED"
                                          ? "bg-orange-100 text-orange-800"
                                          : "bg-slate-100 text-slate-700"
                                    }`}
                                  >
                                    {getStatusLabel(row.status, t)}
                                  </span>
                                </div>
                                <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                                  <div className="mb-4 border-b border-slate-100 pb-3">
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                      Request details
                                    </h3>
                                  </div>
                                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                                    <div>
                                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                                        Buyer
                                      </p>
                                      <p className="mt-1 font-semibold text-slate-800">
                                        {row.request.buyerBusiness.name}
                                      </p>
                                      <p className="text-sm text-slate-500">
                                        {row.request.buyerBusiness.email}
                                      </p>
                                      {row.request.buyerBusiness.phone && (
                                        <p className="text-sm text-slate-500">
                                          {row.request.buyerBusiness.phone}
                                        </p>
                                      )}
                                    </div>
                                    <div>
                                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                                        Submitted
                                      </p>
                                      <p className="mt-1 font-medium text-slate-800">
                                        {new Date(
                                          row.request.createdAt,
                                        ).toLocaleDateString(undefined, {
                                          day: "numeric",
                                          month: "short",
                                          year: "numeric",
                                        })}
                                      </p>
                                    </div>
                                    <div>
                                      <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                                        Submitted by
                                      </p>
                                      <p className="mt-1 font-medium text-slate-800">
                                        {row.request.requestedBy.firstName}{" "}
                                        {row.request.requestedBy.lastName}
                                      </p>
                                      <p className="text-sm text-slate-500">
                                        {row.request.requestedBy.email}
                                      </p>
                                    </div>
                                  </div>
                                </section>

                                {row.request.message?.trim() && (
                                  <section className="overflow-hidden rounded-xl border border-amber-200 bg-amber-50/80 shadow-sm">
                                    <div className="border-b border-amber-200/70 px-4 py-3 sm:px-5">
                                      <h3 className="text-xs font-bold uppercase tracking-wider text-amber-900">
                                        Customer Request
                                      </h3>
                                    </div>
                                    <blockquote className="whitespace-pre-wrap break-words px-4 py-4 text-base leading-7 text-slate-800 sm:px-5">
                                      {row.request.message.trim()}
                                    </blockquote>
                                  </section>
                                )}

                                <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                                  <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                      Requested items
                                    </h3>
                                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                                      {row.request.items.length}{" "}
                                      {row.request.items.length === 1
                                        ? "item"
                                        : "items"}
                                    </span>
                                  </div>
                                  <div className="space-y-3">
                                    {row.request.items.map((item) => {
                                      const latestRevision =
                                        row.request.revisionRequests[
                                          row.request.revisionRequests.length -
                                            1
                                        ];
                                      const revisionItem =
                                        latestRevision?.items.find(
                                          (entry) =>
                                            entry.requestItemId === item.id,
                                        );
                                      const latestQuoteItem =
                                        row.request.quoteVersions[0]?.items.find(
                                          (entry) =>
                                            entry.requestItemId === item.id,
                                        );
                                      const displayedQuantity =
                                        row.status === "REVISION_REQUESTED"
                                          ? (revisionItem?.quantity ??
                                            latestQuoteItem?.quantity ??
                                            item.quantity)
                                          : item.quantity;
                                      const referencePrice = item.variation
                                        ? (item.variation.salePrice ??
                                          item.variation.price)
                                        : (item.product.discountPrice ??
                                          item.product.basePrice);
                                      const referenceCurrency =
                                        item.product.currency ||
                                        row.request.currency;
                                      const attributes =
                                        item.variation?.attributes ?? [];

                                      return (
                                        <div
                                          key={item.id}
                                          className="rounded-lg border border-slate-200 p-3 sm:p-4"
                                        >
                                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                            <div>
                                              <h4 className="font-semibold text-slate-800">
                                                {item.product.name}
                                              </h4>
                                              <p className="mt-1 text-sm text-slate-500">
                                                SKU:{" "}
                                                {item.variation?.sku ??
                                                  item.product.sku}
                                                {attributes.length > 0 &&
                                                  ` · ${attributes
                                                    .map(
                                                      (attribute) =>
                                                        `${attribute.name}: ${attribute.value}`,
                                                    )
                                                    .join(", ")}`}
                                              </p>
                                            </div>
                                            <div className="grid grid-cols-2 gap-6 sm:min-w-64">
                                              <div>
                                                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                                                  Quantity
                                                </p>
                                                <p className="mt-1 font-semibold text-slate-800">
                                                  {displayedQuantity}
                                                </p>
                                              </div>
                                              <div>
                                                <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                                                  Reference price
                                                </p>
                                                <p className="mt-1 font-semibold text-slate-800">
                                                  {money(
                                                    referencePrice,
                                                    referenceCurrency,
                                                  )}
                                                  <span className="ml-1 text-xs font-normal text-slate-500">
                                                    / unit
                                                  </span>
                                                </p>
                                                {!item.variation &&
                                                  item.product.discountPrice !==
                                                    null && (
                                                    <p className="text-xs text-slate-400 line-through">
                                                      {money(
                                                        item.product.basePrice,
                                                        referenceCurrency,
                                                      )}
                                                    </p>
                                                  )}
                                              </div>
                                            </div>
                                          </div>
                                          {item.priceListSuggestion && (
                                            <p className="mt-3 rounded-md bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                                              Customer price-list suggestion:{" "}
                                              <strong>
                                                {money(
                                                  item.priceListSuggestion
                                                    .price,
                                                  item.priceListSuggestion
                                                    .currency,
                                                )}
                                              </strong>
                                              {" · "}
                                              prefilled in your quotation
                                            </p>
                                          )}
                                          {item.quotedUnitPrice !== null && (
                                            <p className="mt-2 text-sm text-slate-600">
                                              Previous offer:{" "}
                                              <strong>
                                                {money(
                                                  item.quotedUnitPrice,
                                                  row.request.currency,
                                                )}
                                              </strong>{" "}
                                              per unit
                                            </p>
                                          )}
                                        </div>
                                      );
                                    })}
                                  </div>
                                </section>

                                {row.request.quoteVersions.length > 0 && (
                                  <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                      Quotation versions
                                    </h3>
                                    <div className="mt-3 space-y-3">
                                      {row.request.quoteVersions.map(
                                        (version) => (
                                          <div
                                            key={version.id}
                                            className="rounded-lg border border-slate-200 p-3"
                                          >
                                            <div className="flex flex-wrap justify-between gap-2">
                                              <strong>
                                                Version {version.version}
                                              </strong>
                                              <time className="text-sm text-slate-500">
                                                {new Date(
                                                  version.createdAt,
                                                ).toLocaleString()}
                                              </time>
                                            </div>
                                            <div className="mt-2 space-y-1">
                                              {version.items.map((item) => (
                                                <p
                                                  key={item.id}
                                                  className="text-sm text-slate-700"
                                                >
                                                  {item.productName} ({item.sku}
                                                  ) · Qty {item.quantity} ·{" "}
                                                  {money(
                                                    item.unitPrice,
                                                    row.request.currency,
                                                  )}
                                                </p>
                                              ))}
                                            </div>
                                            {version.supplierMessage && (
                                              <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">
                                                {version.supplierMessage}
                                              </p>
                                            )}
                                          </div>
                                        ),
                                      )}
                                    </div>
                                  </section>
                                )}

                                {row.request.revisionRequests.length > 0 && (
                                  <section className="rounded-xl border border-orange-200 bg-orange-50/60 p-4 shadow-sm sm:p-5">
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-orange-900">
                                      Revision request history
                                    </h3>
                                    <div className="mt-3 space-y-3">
                                      {row.request.revisionRequests.map(
                                        (revision) => (
                                          <div
                                            key={revision.id}
                                            className="rounded-lg border border-orange-200 bg-white p-3"
                                          >
                                            <p className="whitespace-pre-wrap text-sm text-slate-800">
                                              {revision.message}
                                            </p>
                                            {revision.requestedPrice !==
                                              null && (
                                              <p className="mt-1 text-sm font-medium text-slate-700">
                                                Requested unit price:{" "}
                                                {money(
                                                  revision.requestedPrice,
                                                  row.request.currency,
                                                )}
                                              </p>
                                            )}
                                            <time className="mt-1 block text-xs text-slate-500">
                                              {new Date(
                                                revision.createdAt,
                                              ).toLocaleString()}
                                            </time>
                                          </div>
                                        ),
                                      )}
                                    </div>
                                  </section>
                                )}

                                {row.request.negotiationVersions.length > 0 && (
                                  <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
                                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                                      Negotiation timeline
                                    </h3>
                                    <div className="mt-3 space-y-3">
                                      {row.request.negotiationVersions.map(
                                        (version, index) => {
                                          const hasReply =
                                            row.request.negotiationVersions.some(
                                              (entry) =>
                                                entry.respondsToVersionId ===
                                                version.id,
                                            );
                                          const statusLabel = hasReply
                                            ? "Responded"
                                            : version.status.replace(/_/g, " ");
                                          const title =
                                            version.type === "RFQ"
                                              ? "Buyer RFQ"
                                              : version.type ===
                                                  "BUYER_REVISION"
                                                ? "Buyer revision request"
                                                : "Merchant quotation";
                                          return (
                                            <article
                                              key={version.id}
                                              className="rounded-lg border border-slate-200 p-3"
                                            >
                                              <div className="flex flex-wrap items-center justify-between gap-2">
                                                <strong>
                                                  Version {index + 1} · {title}
                                                </strong>
                                                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                                                  {statusLabel}
                                                </span>
                                              </div>
                                              <p className="mt-1 text-xs text-slate-500">
                                                {version.senderRole === "BUYER"
                                                  ? "Buyer"
                                                  : "Merchant"}{" "}
                                                ·{" "}
                                                {new Date(
                                                  version.createdAt,
                                                ).toLocaleString()}
                                              </p>
                                              <div className="mt-2 space-y-1">
                                                {version.items.map((item) => (
                                                  <p
                                                    key={`${version.id}-${item.requestItemId}`}
                                                    className="text-sm text-slate-700"
                                                  >
                                                    {item.productName} (
                                                    {item.sku}){" · Qty "}
                                                    {item.quantity}
                                                    {item.unitPrice !== null &&
                                                      ` · Unit price ${money(item.unitPrice, row.request.currency)}`}
                                                    {item.targetUnitPrice !==
                                                      null &&
                                                      ` · Target ${money(item.targetUnitPrice, row.request.currency)}`}
                                                  </p>
                                                ))}
                                              </div>
                                              {version.message && (
                                                <p className="mt-2 whitespace-pre-wrap text-sm text-slate-700">
                                                  {version.message}
                                                </p>
                                              )}
                                            </article>
                                          );
                                        },
                                      )}
                                      {row.request.activities
                                        .filter(
                                          (activity) =>
                                            activity.type === "ORDER_CREATED",
                                        )
                                        .map((activity) => (
                                          <article
                                            key={activity.id}
                                            className="rounded-lg border border-emerald-200 bg-emerald-50 p-3"
                                          >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                              <strong>Order created</strong>
                                              <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                                                Completed
                                              </span>
                                            </div>
                                            <p className="mt-1 text-xs text-slate-500">
                                              System ·{" "}
                                              {new Date(
                                                activity.createdAt,
                                              ).toLocaleString()}
                                            </p>
                                          </article>
                                        ))}
                                    </div>
                                  </section>
                                )}

                                {[
                                  "SUBMITTED",
                                  "REVIEWED",
                                  "REVISION_REQUESTED",
                                ].includes(row.status) && (
                                  <form
                                    id={`buyer-quote-form-${row.id}`}
                                    className={`rounded-xl border border-[#31a69c]/30 bg-white p-4 shadow-sm sm:p-5${notificationRequestId === row.id ? " ring-2 ring-teal-500 ring-offset-2" : ""}`}
                                    onSubmit={(event) => {
                                      event.preventDefault();
                                      void submitBuyerQuote(row.request);
                                    }}
                                  >
                                    <div className="mb-4 border-b border-slate-100 pb-3">
                                      <h3 className="text-xs font-bold uppercase tracking-wider text-[#218d83]">
                                        Your quotation
                                      </h3>
                                      <p className="mt-1 text-sm text-slate-500">
                                        Enter the unit price you are offering
                                        for each requested item.
                                      </p>
                                    </div>
                                    <div className="space-y-3">
                                      {row.request.items.map((item) => {
                                        const priceInputId = `quote-price-${row.id}-${item.id}`;
                                        const quantityInputId = `quote-quantity-${row.id}-${item.id}`;
                                        const attributes =
                                          item.variation?.attributes ?? [];
                                        const latestRevision =
                                          row.request.revisionRequests[
                                            row.request.revisionRequests
                                              .length - 1
                                          ];
                                        const revisionItem =
                                          latestRevision?.items.find(
                                            (entry) =>
                                              entry.requestItemId === item.id,
                                          );
                                        const latestQuoteItem =
                                          row.request.quoteVersions[0]?.items.find(
                                            (entry) =>
                                              entry.requestItemId === item.id,
                                          );
                                        const quantityValue =
                                          quoteDrafts[row.id]?.quantities[
                                            item.id
                                          ] ??
                                          String(
                                            row.status === "REVISION_REQUESTED"
                                              ? (revisionItem?.quantity ??
                                                  latestQuoteItem?.quantity ??
                                                  item.quantity)
                                              : item.quantity,
                                          );
                                        const numericQuantity =
                                          Number(quantityValue);
                                        const suggestedPrice =
                                          item.priceListSuggestion?.currency.toUpperCase() ===
                                          row.request.currency.toUpperCase()
                                            ? String(
                                                item.priceListSuggestion.price,
                                              )
                                            : "";
                                        const unitPriceValue =
                                          quoteDrafts[row.id]?.prices[
                                            item.id
                                          ] ??
                                          (row.status === "REVISION_REQUESTED"
                                            ? ""
                                            : suggestedPrice);
                                        const numericUnitPrice =
                                          unitPriceValue.trim() === ""
                                            ? Number.NaN
                                            : Number(unitPriceValue);
                                        const lineTotal =
                                          Number.isFinite(numericUnitPrice) &&
                                          numericUnitPrice >= 0 &&
                                          Number.isInteger(numericQuantity) &&
                                          numericQuantity > 0
                                            ? numericUnitPrice * numericQuantity
                                            : null;
                                        return (
                                          <div
                                            key={item.id}
                                            className="flex flex-col gap-3 rounded-lg bg-slate-50 p-3 sm:flex-row sm:items-start sm:justify-between"
                                          >
                                            <div>
                                              <p className="font-medium text-slate-800">
                                                {item.product.name}
                                              </p>
                                              <p className="text-sm text-slate-500">
                                                {item.variation?.sku ??
                                                  item.product.sku}
                                                {attributes.length > 0 &&
                                                  ` · ${attributes
                                                    .map(
                                                      (attribute) =>
                                                        `${attribute.name}: ${attribute.value}`,
                                                    )
                                                    .join(", ")}`}
                                              </p>
                                              <p className="mt-1 text-sm text-slate-600">
                                                Quantity:{" "}
                                                <span className="font-semibold text-slate-800">
                                                  {quantityValue}
                                                </span>
                                              </p>
                                            </div>
                                            <div className="grid w-full gap-3 sm:max-w-lg sm:grid-cols-2">
                                              <div>
                                                <label
                                                  htmlFor={quantityInputId}
                                                  className="mb-1 block text-xs font-medium text-slate-600"
                                                >
                                                  Quantity
                                                </label>
                                                <input
                                                  id={quantityInputId}
                                                  type="number"
                                                  min="1"
                                                  max="1000000"
                                                  step="1"
                                                  required
                                                  value={quantityValue}
                                                  onChange={(event) =>
                                                    updateQuoteDraft(row.id, {
                                                      quantities: {
                                                        ...(quoteDrafts[row.id]
                                                          ?.quantities ?? {}),
                                                        [item.id]:
                                                          event.target.value,
                                                      },
                                                    })
                                                  }
                                                  className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                                                />
                                              </div>
                                              <div>
                                                <label
                                                  htmlFor={priceInputId}
                                                  className="mb-1 block text-xs font-medium text-slate-600"
                                                >
                                                  Unit price (
                                                  {row.request.currency})
                                                </label>
                                                <input
                                                  id={priceInputId}
                                                  type="number"
                                                  min="0"
                                                  step="0.01"
                                                  required
                                                  value={unitPriceValue}
                                                  onChange={(event) =>
                                                    updateQuoteDraft(row.id, {
                                                      prices: {
                                                        ...(quoteDrafts[row.id]
                                                          ?.prices ?? {}),
                                                        [item.id]:
                                                          event.target.value,
                                                      },
                                                    })
                                                  }
                                                  className="block w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                                                  placeholder="Enter unit price"
                                                />
                                                <div
                                                  aria-live="polite"
                                                  aria-atomic="true"
                                                  className="mt-2 flex items-center justify-between rounded-md border border-emerald-100 bg-emerald-50 px-3 py-2"
                                                >
                                                  <span className="text-xs font-medium text-emerald-800">
                                                    Quote total
                                                  </span>
                                                  <span className="text-sm font-bold text-emerald-900">
                                                    {lineTotal === null
                                                      ? "—"
                                                      : money(
                                                          lineTotal,
                                                          row.request.currency,
                                                        )}
                                                  </span>
                                                </div>
                                              </div>
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>
                                    <RfqPaymentTermsFields
                                      request={row.request}
                                      draft={quoteDrafts[row.id]}
                                      creditTerms={creditTerms}
                                      paymentSchedules={paymentSchedules}
                                      loading={paymentOptionsLoading}
                                      error={paymentOptionsError}
                                      onChange={(update) =>
                                        updateQuoteDraft(row.id, update)
                                      }
                                    />
                                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                                      <label className="text-sm font-medium text-slate-700">
                                        Message to buyer
                                        <textarea
                                          maxLength={2000}
                                          rows={3}
                                          value={
                                            quoteDrafts[row.id]?.message ?? ""
                                          }
                                          onChange={(event) =>
                                            updateQuoteDraft(row.id, {
                                              message: event.target.value,
                                            })
                                          }
                                          className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 font-normal outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                                          placeholder="Add an optional message"
                                        />
                                      </label>
                                      <label className="text-sm font-medium text-slate-700">
                                        Valid until (optional)
                                        <input
                                          type="date"
                                          min={currentUtcDate()}
                                          value={
                                            quoteDrafts[row.id]?.validUntil ??
                                            (row.status === "REVISION_REQUESTED"
                                              ? (row.request.quoteValidUntil?.slice(
                                                  0,
                                                  10,
                                                ) ?? "")
                                              : "")
                                          }
                                          onChange={(event) =>
                                            updateQuoteDraft(row.id, {
                                              validUntil: event.target.value,
                                            })
                                          }
                                          className="mt-1 block w-full rounded-md border border-slate-300 px-3 py-2 font-normal outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                                        />
                                      </label>
                                    </div>
                                    <button
                                      type="submit"
                                      disabled={submittingQuoteId === row.id}
                                      className="mt-5 cursor-pointer rounded-lg bg-[#218d83] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#18786f] disabled:cursor-not-allowed disabled:opacity-60 lg:hidden"
                                    >
                                      {submittingQuoteId === row.id
                                        ? "Sending..."
                                        : row.status === "REVISION_REQUESTED"
                                          ? "Send revised quotation"
                                          : "Send quotation"}
                                    </button>
                                  </form>
                                )}
                                {(row.status === "QUOTED" ||
                                  row.status === "REVISED" ||
                                  row.status === "REVISION_REQUESTED") && (
                                  <button
                                    type="button"
                                    disabled={workingId === row.id}
                                    onClick={() =>
                                      void withdrawBuyerQuote(row.request)
                                    }
                                    className="rounded-lg border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
                                  >
                                    {workingId === row.id
                                      ? "Withdrawing..."
                                      : "Withdraw quotation"}
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    ) : (
                      <tr
                        key={`quote-${row.id}`}
                        className="hover:bg-slate-50/70"
                      >
                        <td
                          className="px-4 py-4 font-medium text-slate-800"
                          title={row.quote.id}
                        >
                          {row.quote.id.slice(0, 8).toUpperCase()}
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-medium text-slate-700">
                            {row.quote.customer?.name || "Customer"}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {row.quote.customer?.email || ""}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-slate-600">
                          {row.quote.store?.name || "Store"}
                        </td>
                        <td className="px-4 py-4 text-right text-slate-600">
                          {row.quote._count?.items ?? "—"}
                        </td>
                        <td className="px-4 py-4 text-right font-semibold text-slate-800">
                          {money(row.quote.total, row.quote.currency)}
                        </td>
                        <td className="px-4 py-4">
                          <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">
                            Sales quote
                          </span>
                        </td>
                        <td className="px-4 py-4">
                          <StatusBadge
                            status={getQuoteDisplayStatus(row.quote)}
                            t={t}
                          />
                        </td>
                        <td className="px-4 py-4">
                          {(() => {
                            const expStatus = getExpirationStatus(
                              row.quote.validUntil,
                              t,
                            );
                            return (
                              <div
                                className={`rounded border px-2.5 py-1 text-xs font-medium ${expStatus.color}`}
                              >
                                {expStatus.text}
                              </div>
                            );
                          })()}
                        </td>
                        <td className="px-4 py-4 text-sm text-slate-600">
                          <div className="text-xs text-slate-500">
                            {row.quote.status === "PENDING"
                              ? t("quoteStatusSent")
                              : row.quote.status === "APPROVED"
                                ? t("quoteAccepted")
                                : row.quote.status === "DRAFT"
                                  ? t("quoteStatusDraft")
                                  : t("quoteSent")}
                          </div>
                          <div className="mt-0.5 font-medium text-slate-700">
                            {getRelativeTime(
                              row.quote.sentAt ??
                                row.quote.createdAt ??
                                new Date().toISOString(),
                              t,
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              title="View quote"
                              onClick={() => void showDetail(row.quote)}
                              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                            >
                              <Eye size={16} />
                            </button>
                            {row.quote.status === "PENDING" &&
                              row.quote.paymentTerms?.status ===
                                "NEGOTIATING" && (
                                <button
                                  type="button"
                                  disabled={workingId === row.quote.id}
                                  onClick={() =>
                                    void respondToPaymentTerms(row.quote)
                                  }
                                  className="rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-2 text-xs font-semibold text-amber-800 disabled:opacity-60"
                                >
                                  {workingId === row.quote.id
                                    ? "Sending..."
                                    : "Counter-propose terms"}
                                </button>
                              )}
                            {row.quote.status === "PENDING" &&
                              row.quote.paymentTerms?.status ===
                                "PENDING_BUYER_APPROVAL" && (
                                <span className="text-xs text-slate-500">
                                  Awaiting buyer
                                </span>
                              )}
                            {row.quote.status === "APPROVED" && (
                              <button
                                type="button"
                                disabled={workingId === row.quote.id}
                                onClick={() => void openConvert(row.quote)}
                                className="inline-flex items-center gap-1 rounded-lg bg-[#31a69c] px-2.5 py-2 text-xs font-semibold text-white hover:bg-[#278c83] disabled:opacity-60"
                              >
                                Convert
                              </button>
                            )}
                            <QuoteActions
                              quote={row.quote}
                              type="SALES_QUOTE"
                              onAction={() => void loadQuotes()}
                            />
                          </div>
                        </td>
                      </tr>
                    ),
                  )}
                </tbody>
              </table>
            </div>
            {(hasMore || buyerRequestsHasMore) && (
              <div className="border-t border-slate-100 p-4 text-center">
                <button
                  type="button"
                  onClick={() => void loadMoreInbox()}
                  disabled={loadingMore || buyerRequestsLoadingMore}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  {loadingMore || buyerRequestsLoadingMore ? (
                    "Loading..."
                  ) : (
                    <>
                      Load more records <ChevronDown size={16} />
                    </>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </section>

      {expandedRequestId && isExpandedRequestVisible && (
        <div className="fixed inset-x-0 bottom-0 z-40 hidden border-t border-slate-200 bg-white/95 p-4 shadow-[0_-4px_16px_rgba(15,23,42,0.12)] backdrop-blur lg:block">
          <div className="mx-auto flex max-w-5xl items-center justify-between gap-4">
            <p className="text-sm font-medium text-slate-700">Your quotation</p>
            <button
              type="submit"
              form={`buyer-quote-form-${expandedRequestId}`}
              disabled={submittingQuoteId === expandedRequestId}
              className="cursor-pointer rounded-lg bg-[#218d83] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#18786f] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submittingQuoteId === expandedRequestId
                ? "Sending..."
                : "Send quotation"}
            </button>
          </div>
        </div>
      )}

      {selected && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="quote-detail-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white shadow-xl"
          >
            <header className="flex items-start justify-between border-b border-slate-100 p-5">
              <div>
                <h2
                  id="quote-detail-title"
                  className="text-lg font-semibold text-slate-800"
                >
                  Quote details
                </h2>
                <p className="mt-1 break-all text-xs text-slate-500">
                  {selected.id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close details"
              >
                <X size={18} />
              </button>
            </header>
            {detailLoading ? (
              <div className="space-y-3 p-5">
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    className="h-12 animate-pulse rounded bg-slate-100"
                  />
                ))}
              </div>
            ) : detail ? (
              <>
                <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <StatusBadge status={getQuoteDisplayStatus(selected)} t={t} />
                  <span className="text-sm font-semibold text-slate-800">
                    {money(detail.totals.subtotal, detail.totals.currency)}
                  </span>
                </div>

                {/* Activity Metrics */}
                <div className="border-b border-slate-100 px-5 py-4">
                  <QuoteActivityMetrics
                    quoteId={selected.id}
                    type="SALES_QUOTE"
                  />
                </div>

                {detail.items.length ? (
                  <div className="overflow-x-auto px-5 pb-5">
                    <table className="w-full min-w-120 text-left text-sm">
                      <thead className="text-xs uppercase text-slate-500">
                        <tr>
                          <th className="py-2 pr-3 font-medium">Product</th>
                          <th className="py-2 px-3 text-right font-medium">
                            Qty
                          </th>
                          <th className="py-2 px-3 text-right font-medium">
                            Price
                          </th>
                          <th className="py-2 pl-3 text-right font-medium">
                            Subtotal
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {detail.items.map((item) => (
                          <tr key={item.productId}>
                            <td className="py-3 pr-3">
                              <div className="font-medium text-slate-700">
                                {item.product?.name || "Product"}
                              </div>
                              <div className="text-xs text-slate-500">
                                {item.product?.sku || item.productId}
                              </div>
                            </td>
                            <td className="px-3 py-3 text-right">
                              {item.quantity}
                            </td>
                            <td className="px-3 py-3 text-right">
                              {money(item.price, detail.totals.currency)}
                            </td>
                            <td className="py-3 pl-3 text-right font-medium">
                              {money(
                                item.quantity * item.price,
                                detail.totals.currency,
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="px-5 pb-6 text-sm text-slate-500">
                    This quote has no items.
                  </p>
                )}
              </>
            ) : null}
          </section>
        </div>
      )}

      {convertQuote && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setConvertQuote(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="convert-title"
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-xl"
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2
                  id="convert-title"
                  className="text-lg font-semibold text-slate-800"
                >
                  Convert quote to order
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  This order will be recorded as a JamboBridge Direct sale for{" "}
                  {convertQuote.store?.name || "this store"}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setConvertQuote(null)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                aria-label="Close conversion"
              >
                <X size={18} />
              </button>
            </div>
            {convertError && (
              <div
                role="alert"
                className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
              >
                {convertError}
              </div>
            )}
            <div className="mt-6 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConvertQuote(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void convert()}
                disabled={workingId === convertQuote.id}
                className="rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278c83] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {workingId === convertQuote.id
                  ? "Converting..."
                  : "Create order"}
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
