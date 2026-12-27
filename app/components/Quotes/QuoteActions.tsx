"use client";

import { useState, useRef, useEffect } from "react";
import {
  Calendar,
  Copy,
  Edit,
  RotateCw,
  Send,
  Trash2,
  Archive,
  ChevronDown,
  Loader,
} from "lucide-react";
import { useLanguage } from "../../i18n/LanguageProvider";
import { useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { apiFetch } from "../../api/client";

type Quote = {
  id: string;
  status: string;
  currency: string;
  total: number;
  archived: boolean;
  customerId?: string;
  storeId?: string;
  customer?: { id: string; name: string; email: string };
  store?: { id: string; name: string };
  _count?: { items: number };
};

type BuyerRequest = {
  id: string;
  status: string;
  archived: boolean;
  quoteValidUntil: string | null;
  currency: string;
  buyerBusiness: { name: string; email: string };
  items: Array<{ id: string; quantity: number; quotedUnitPrice: number | null }>;
};

interface QuoteActionsProps {
  quote: Quote | BuyerRequest;
  type: "SALES_QUOTE" | "BUYER_RFQ";
  onAction?: () => void | Promise<void>;
  disabled?: boolean;
}

export default function QuoteActions({
  quote,
  type,
  onAction,
  disabled = false,
}: QuoteActionsProps) {
  const { t } = useLanguage();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  // Keep the action menu aligned with available API operations.
  const getAvailableActions = () => {
    if (quote.archived) {
      return {
        canExtend: false,
        canSend: false,
        canDuplicate: false,
        canEdit: false,
        canDelete: false,
        canArchive: false,
        canRestore: true,
      };
    }

    const status = quote.status?.toUpperCase() || "";
    
    if (type === "BUYER_RFQ") {
      return {
        canExtend: status !== "ACCEPTED" && status !== "DECLINED" && status !== "CANCELLED",
        canSend: false,
        canDuplicate: false,
        canEdit: false,
        canDelete: false,
        canArchive: (status === "ACCEPTED" || status === "DECLINED" || status === "CANCELLED"),
        canRestore: false,
      };
    }

    return {
      canExtend: status !== "CONVERTED" && status !== "DECLINED" && status !== "REJECTED" && status !== "CANCELLED",
      canSend: status === "DRAFT",
      canDuplicate: (status === "QUOTED" || status === "REJECTED" || status === "DECLINED" || status === "DRAFT" || status === "PENDING" || status === "APPROVED"),
      canEdit: status === "DRAFT",
      canDelete: status === "DRAFT",
      canArchive: (status === "CONVERTED" || status === "REJECTED" || status === "DECLINED" || status === "CANCELLED"),
      canRestore: false,
    };
  };

  const availableActions = getAvailableActions();
  const hasAnyAction =
    availableActions.canExtend ||
    availableActions.canSend ||
    availableActions.canDuplicate ||
    availableActions.canEdit ||
    availableActions.canDelete ||
    availableActions.canArchive ||
    availableActions.canRestore;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        menuRef.current &&
        !menuRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      return () =>
        document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [isOpen]);

  const handleExtendExpiry = async () => {
    const { value: newDate } = await Swal.fire({
      title: t("extendExpiry"),
      input: "date",
      inputValue: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
      showCancelButton: true,
      confirmButtonText: t("extend"),
      cancelButtonText: t("cancel"),
    });

    if (newDate) {
      setIsLoading(true);
      try {
        if (type === "BUYER_RFQ") {
          await apiFetch.patch(`/marketplace/supplier/requests/${quote.id}`, {
            quoteValidUntil: newDate,
          });
        } else {
          await apiFetch.patch(`/quotes/${quote.id}`, {
            validUntil: newDate,
          });
        }

        await Swal.fire(
          t("success"),
          t("expiryExtendedSuccess"),
          "success",
        );
        onAction?.();
        setIsOpen(false);
      } catch {
        await Swal.fire(
          t("error"),
          t("expiryExtendedError"),
          "error",
        );
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleSendQuote = async () => {
    const confirmed = await Swal.fire({
      title: t("sendQuote"),
      text: t("sendQuoteConfirm"),
      icon: "question",
      showCancelButton: true,
      confirmButtonText: t("sendQuote"),
      cancelButtonText: t("cancel"),
    });

    if (!confirmed.isConfirmed) return;

    setIsLoading(true);
    try {
      await apiFetch.patch(`/quotes/${quote.id}/status`, {
        status: "PENDING",
      });
      await Swal.fire(t("success"), t("quoteSentSuccess"), "success");
      await onAction?.();
      setIsOpen(false);
    } catch {
      await Swal.fire(t("error"), t("quoteSentError"), "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleEditDraft = () => {
    router.push(`/orders/quotes/new?edit=${encodeURIComponent(quote.id)}`);
    setIsOpen(false);
  };

  const handleDeleteDraft = async () => {
    const confirmed = await Swal.fire({
      title: t("deleteDraft"),
      text: t("deleteDraftConfirm"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("delete"),
      cancelButtonText: t("cancel"),
      confirmButtonColor: "#ef4444",
    });

    if (!confirmed.isConfirmed) return;

    setIsLoading(true);
    try {
      await apiFetch.delete(`/quotes/${quote.id}`);
      await Swal.fire(t("success"), t("draftDeletedSuccess"), "success");
      await onAction?.();
      setIsOpen(false);
    } catch {
      await Swal.fire(t("error"), t("draftDeletedError"), "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleDuplicateQuote = async () => {
    setIsLoading(true);
    try {
      const response = await apiFetch.post<{ id: string }>(
        `/quotes/${quote.id}/duplicate`,
      );

      await Swal.fire(t("success"), t("quoteDuplicatedSuccess"), "success");
      await onAction?.();
      setIsOpen(false);
      router.push(
        `/orders/quotes/new?edit=${encodeURIComponent(response.data.id)}`,
      );
    } catch {
      await Swal.fire(
        t("error"),
        t("quoteDuplicatedError"),
        "error",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleArchiveQuote = async () => {
    const confirmed = await Swal.fire({
      title: t("archiveQuote"),
      text: t("archiveQuoteConfirm"),
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: t("archive"),
      cancelButtonText: t("cancel"),
      confirmButtonColor: "#ef4444",
    });

    if (confirmed.isConfirmed) {
      setIsLoading(true);
      try {
        if (type === "BUYER_RFQ") {
          await apiFetch.patch(`/marketplace/supplier/requests/${quote.id}`, {
            archived: true,
          });
        } else {
          await apiFetch.patch(`/quotes/${quote.id}`, {
            archived: true,
          });
        }

        await Swal.fire(
          t("success"),
          t("quoteArchivedSuccess"),
          "success",
        );
        onAction?.();
        setIsOpen(false);
      } catch {
        await Swal.fire(
          t("error"),
          t("quoteArchivedError"),
          "error",
        );
      } finally {
        setIsLoading(false);
      }
    }
  };

  const handleRestoreQuote = async () => {
    const confirmed = await Swal.fire({
      title: t("restoreQuote"),
      text: t("restoreQuoteConfirm"),
      icon: "question",
      showCancelButton: true,
      confirmButtonText: t("restore"),
      cancelButtonText: t("cancel"),
      confirmButtonColor: "#31a69c",
    });

    if (!confirmed.isConfirmed) return;

    setIsLoading(true);
    try {
      if (type === "BUYER_RFQ") {
        await apiFetch.patch(`/marketplace/supplier/requests/${quote.id}`, {
          archived: false,
        });
      } else {
        await apiFetch.patch(`/quotes/${quote.id}`, {
          archived: false,
        });
      }

      await Swal.fire(
        t("success"),
        t("quoteRestoredSuccess"),
        "success",
      );
      await onAction?.();
      setIsOpen(false);
    } catch {
      await Swal.fire(
        t("error"),
        t("quoteRestoredError"),
        "error",
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className={`relative ${isOpen ? "z-50" : ""}`} ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled || isLoading || !hasAnyAction}
        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
        title={!hasAnyAction ? t("noActionsAvailable") : t("actions")}
      >
        {isLoading ? (
          <Loader size={16} className="animate-spin" />
        ) : (
          <>
            <span className="hidden sm:inline">{t("actions")}</span>
            <ChevronDown size={16} />
          </>
        )}
      </button>

      {isOpen && !isLoading && hasAnyAction && (
        <div className="absolute right-0 z-50 mt-2 w-56 rounded-lg border border-slate-200 bg-white shadow-lg">
          <div className="py-1">
            {availableActions.canExtend && (
              <button
                onClick={handleExtendExpiry}
                className="flex w-full items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                <Calendar size={16} className="text-blue-600" />
                <div className="text-left">
                  <div className="font-medium">{t("extendExpiry")}</div>
                  <div className="text-xs text-slate-500">
                    {t("extendExpiryDesc")}
                  </div>
                </div>
              </button>
            )}

            {availableActions.canSend && (
              <button
                onClick={handleSendQuote}
                className="flex w-full items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                <Send size={16} className="text-green-600" />
                <div className="text-left">
                  <div className="font-medium">{t("sendQuote")}</div>
                </div>
              </button>
            )}

            {availableActions.canEdit && (
              <button
                onClick={handleEditDraft}
                className="flex w-full items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                <Edit size={16} className="text-blue-600" />
                <span className="font-medium">{t("editDraft")}</span>
              </button>
            )}

            {availableActions.canDuplicate && (
              <button
                onClick={handleDuplicateQuote}
                className="flex w-full items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                <Copy size={16} className="text-purple-600" />
                <div className="text-left">
                  <div className="font-medium">{t("duplicateQuote")}</div>
                  <div className="text-xs text-slate-500">
                    {t("duplicateQuoteDesc")}
                  </div>
                </div>
              </button>
            )}

            {availableActions.canDelete && (
              <button
                onClick={handleDeleteDraft}
                className="flex w-full items-center gap-3 px-4 py-2 text-sm text-red-700 hover:bg-red-50"
              >
                <Trash2 size={16} />
                <span className="font-medium">{t("deleteDraft")}</span>
              </button>
            )}

            {availableActions.canArchive && (
              <button
                onClick={handleArchiveQuote}
                className="flex w-full items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                <Archive size={16} className="text-red-600" />
                <div className="text-left">
                  <div className="font-medium">{t("archiveQuote")}</div>
                  <div className="text-xs text-slate-500">
                    {t("archiveQuoteDesc")}
                  </div>
                </div>
              </button>
            )}

            {availableActions.canRestore && (
              <button
                onClick={handleRestoreQuote}
                className="flex w-full items-center gap-3 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                <RotateCw size={16} className="text-emerald-600" />
                <div className="text-left">
                  <div className="font-medium">{t("restoreQuote")}</div>
                  <div className="text-xs text-slate-500">
                    {t("restoreQuoteDesc")}
                  </div>
                </div>
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
