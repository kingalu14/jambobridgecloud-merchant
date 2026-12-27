"use client";
import { Search, Bell, User, Menu, X, RefreshCw } from "lucide-react";
import { useState, useEffect, useCallback } from "react";
import { MobileMenu } from "./Menu/MobileMenu";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { useLanguage } from "../i18n/LanguageProvider";
import { languageConfig } from "../i18n/config";
import Link from "next/link";
import { apiFetch } from "../api/client";

type RequestNotification = {
  id: string;
  createdAt: string;
  updatedAt: string;
  status:
    | "SUBMITTED"
    | "REVISION_REQUESTED"
    | "ACCEPTED"
    | "DECLINED"
    | "WITHDRAWN";
  unread: boolean;
  buyerBusiness: { name: string };
  _count: { items: number };
};

type MilestoneNotification = {
  id: string;
  invoiceNumber: string;
  label: string;
  createdAt: string;
  order: {
    orderReference: string;
    customer: { name: string };
  };
};

type VerificationScanNotification = {
  id: string;
  documentType: string;
  scanStatus:
    | "INFECTED"
    | "FAILED"
    | "CORRECTION_REQUIRED"
    | "APPLICATION_REJECTED";
  scannedAt: string | null;
  unread: boolean;
  message: string;
};

function requestNotificationLabel(
  status: RequestNotification["status"],
  t: (key: string) => string,
) {
  switch (status) {
    case "SUBMITTED":
      return t("newBuyerRFQ");
    case "REVISION_REQUESTED":
      return t("revisionRequested");
    case "ACCEPTED":
      return t("quotationAccepted");
    case "DECLINED":
      return t("quotationDeclined");
    case "WITHDRAWN":
      return t("quotationWithdrawn");
  }
}

function notificationErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { message?: string | string[] } } }
    ).response;
    if (response?.data?.message) {
      return Array.isArray(response.data.message)
        ? response.data.message.join(", ")
        : response.data.message;
    }
  }
  return error instanceof Error
    ? error.message
    : fallback;
}

export default function Header() {
  const { t, language } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [notificationCount, setNotificationCount] = useState(0);
  const [requestNotifications, setRequestNotifications] = useState<
    RequestNotification[]
  >([]);
  const [milestoneNotifications, setMilestoneNotifications] = useState<
    MilestoneNotification[]
  >([]);
  const [verificationNotifications, setVerificationNotifications] = useState<
    VerificationScanNotification[]
  >([]);
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [notificationError, setNotificationError] = useState<string | null>(
    null,
  );

  const loadNotifications = useCallback(async () => {
    setNotificationsLoading(true);
    try {
      const [response, verificationResult] = await Promise.all([
        apiFetch.get("/marketplace/supplier/requests/notifications", {
          withCredentials: true,
        }),
        apiFetch
          .get("/verifications/notifications", { withCredentials: true })
          .catch(() => null),
      ]);
      const payload = response.data;
      const verificationPayload = verificationResult?.data;
      if (
        typeof payload?.count !== "number" ||
        !Array.isArray(payload.requests) ||
        !Array.isArray(payload.milestones)
      ) {
        throw new Error(t("invalidNotificationsResponse"));
      }
      const scanNotifications = Array.isArray(
        verificationPayload?.notifications,
      )
        ? verificationPayload.notifications
        : [];
      setNotificationCount(payload.count + scanNotifications.length);
      setRequestNotifications(payload.requests);
      setMilestoneNotifications(payload.milestones);
      setVerificationNotifications(scanNotifications);
      setNotificationError(null);
    } catch (error) {
      setNotificationError(
        notificationErrorMessage(error, t("unableToLoadNotifications")),
      );
    } finally {
      setNotificationsLoading(false);
    }
  }, [t]);

  useEffect(() => {
    document.body.style.overflow = isOpen || searchOpen ? "hidden" : "";
  }, [isOpen, searchOpen]);

  useEffect(() => {
    void loadNotifications();
    const refreshNotifications = () => {
      if (!document.hidden) void loadNotifications();
    };
    const interval = window.setInterval(refreshNotifications, 15_000);
    window.addEventListener("focus", refreshNotifications);
    window.addEventListener(
      "merchant-notifications-updated",
      refreshNotifications,
    );
    document.addEventListener("visibilitychange", refreshNotifications);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshNotifications);
      window.removeEventListener(
        "merchant-notifications-updated",
        refreshNotifications,
      );
      document.removeEventListener("visibilitychange", refreshNotifications);
    };
  }, [loadNotifications]);

  return (
    <div className="relative w-full">
      <header className="h-16 bg-white shadow-md flex items-center px-4 md:px-6 relative w-full">
        {/* Mobile hamburger */}
        <button
          className="md:hidden p-2 rounded-md hover:bg-slate-100"
          onClick={() => setIsOpen(true)}
          aria-label={t("overview")}
        >
          <Menu className="w-6 h-6 text-[#174254]" />
        </button>

        {/* Right zone */}
        <div className="ml-auto flex items-center gap-2 sm:gap-4">
          <LanguageSwitcher />
          <button
            onClick={() => setSearchOpen(true)}
            className="p-2 rounded-md hover:bg-slate-100 cursor-pointer"
            aria-label={t("search")}
          >
            <Search className="w-5 h-5 text-slate-500 hover:text-[#3aa498]" />
          </button>

          <div className="relative">
            <button
              type="button"
              className="relative rounded-md p-2 hover:bg-slate-100"
              aria-label={
                notificationCount
                  ? `${notificationCount} ${t("unreadSupplierNotifications")}`
                  : t("Notifications")
              }
              aria-expanded={notificationsOpen}
              aria-haspopup="dialog"
              onClick={() => {
                const open = !notificationsOpen;
                setNotificationsOpen(open);
                if (open) void loadNotifications();
              }}
            >
              <Bell className="h-5 w-5 text-slate-500 hover:text-[#3aa498]" />
              {notificationCount > 0 && (
                <span className="absolute right-0.5 top-0.5 rounded-full bg-[#f3c42e] px-1 text-xs text-[#174254]">
                  {notificationCount > 99 ? "99+" : notificationCount}
                </span>
              )}
            </button>
            {notificationsOpen && (
              <section
                role="dialog"
                aria-label={t("Notifications")}
                className="absolute right-0 top-full z-40 mt-2 w-[min(24rem,calc(100vw-1rem))] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl"
              >
                <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                  <div>
                    <h2 className="font-semibold text-slate-800">
                      {t("Notifications")}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {notificationCount} {t("unreadUpdates")}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void loadNotifications()}
                    disabled={notificationsLoading}
                    className="rounded-md p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
                    aria-label={t("refreshNotifications")}
                  >
                    <RefreshCw
                      className={`h-4 w-4 ${notificationsLoading ? "animate-spin" : ""}`}
                    />
                  </button>
                </div>

                {notificationError ? (
                  <p role="alert" className="px-4 py-5 text-sm text-red-700">
                    {notificationError}
                  </p>
                ) : notificationsLoading &&
                  requestNotifications.length === 0 &&
                  milestoneNotifications.length === 0 &&
                  verificationNotifications.length === 0 ? (
                  <p className="px-4 py-5 text-sm text-slate-500">
                    {t("loadingNotifications")}
                  </p>
                ) : requestNotifications.length ||
                  milestoneNotifications.length ||
                  verificationNotifications.length ? (
                  <ul className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                    {verificationNotifications.map((notification) => (
                      <li key={`verification-${notification.id}`}>
                        <Link
                          href="/settings/verification"
                          onClick={() => setNotificationsOpen(false)}
                          className="block bg-red-50 px-4 py-3 hover:bg-red-100"
                        >
                          <span className="block text-sm font-medium text-slate-800">
                            <span
                              aria-label={t("unread")}
                              className="mr-2 inline-block h-2 w-2 rounded-full bg-red-600"
                            />
                            {notification.scanStatus === "CORRECTION_REQUIRED"
                              ? "Verification correction required"
                              : notification.scanStatus === "APPLICATION_REJECTED"
                                ? "Verification application rejected"
                                : `Verification document ${notification.scanStatus}`}
                          </span>
                          <span className="mt-1 block text-xs text-slate-600">
                            {notification.documentType
                              ? `${notification.documentType.replaceAll("_", " ")} · `
                              : ""}
                            {notification.message}
                          </span>
                        </Link>
                      </li>
                    ))}
                    {requestNotifications.map((request) => (
                      <li key={request.id}>
                        <Link
                          href={`/orders/quotes?kind=BUYER_RFQ&referenceId=${encodeURIComponent(request.id)}&action=respond`}
                          onClick={() => {
                            setNotificationsOpen(false);
                            window.dispatchEvent(
                              new CustomEvent("merchant-open-rfq", {
                                detail: { requestId: request.id },
                              }),
                            );
                          }}
                          className={`block px-4 py-3 hover:bg-slate-50 ${
                            request.unread ? "bg-teal-50/60" : ""
                          }`}
                        >
                          <span className="block text-sm font-medium text-slate-800">
                            {request.unread && (
                              <span
                                aria-label={t("unread")}
                                className="mr-2 inline-block h-2 w-2 rounded-full bg-teal-600"
                              />
                            )}
                            {requestNotificationLabel(request.status, t)} ·{" "}
                            {request.buyerBusiness.name}
                          </span>
                          <span className="mt-1 block text-xs text-slate-500">
                            RFQ {request.id.slice(0, 8).toUpperCase()} ·{" "}
                            {request._count.items}{" "}
                            {t(request._count.items === 1 ? "item" : "items")} ·{" "}
                            {new Date(request.updatedAt).toLocaleDateString(
                              languageConfig[language].tag,
                            )}
                          </span>
                        </Link>
                      </li>
                    ))}
                    {milestoneNotifications.map((invoice) => (
                      <li key={`milestone-${invoice.id}`}>
                        <Link
                          href={`/payments?invoiceId=${encodeURIComponent(invoice.id)}`}
                          onClick={() => setNotificationsOpen(false)}
                          className="block bg-teal-50/60 px-4 py-3 hover:bg-slate-50"
                        >
                          <span className="block text-sm font-medium text-slate-800">
                            <span
                              aria-label={t("unread")}
                              className="mr-2 inline-block h-2 w-2 rounded-full bg-teal-600"
                            />
                            {t("Milestone confirmation needed")} ·{" "}
                            {invoice.invoiceNumber}
                          </span>
                          <span className="mt-1 block text-xs text-slate-500">
                            {invoice.order.orderReference} ·{" "}
                            {invoice.order.customer.name} · {invoice.label}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="px-4 py-5 text-sm text-slate-500">
                    {t("No recent updates.")}
                  </p>
                )}

                <Link
                  href="/orders/quotes"
                  onClick={() => setNotificationsOpen(false)}
                  className="block border-t border-slate-100 px-4 py-3 text-center text-sm font-semibold text-[#258b83] hover:bg-slate-50"
                >
                  {t("viewAllQuotesAndRFQs")}
                </Link>
              </section>
            )}
          </div>

          <Link
            href="/profile"
            className="w-8 h-8 bg-slate-200 rounded-full p-1 cursor-pointer hover:ring-2 hover:ring-[#3aa498]"
            aria-label={t("profile")}
            title={t("profile")}
          >
            <User className="w-6 h-6 text-[#174254]" />
          </Link>
        </div>

        {/* Mobile Drawer */}
        {isOpen && <MobileMenu onClose={() => setIsOpen(false)} />}

        {/* Search Overlay */}
        {searchOpen && (
          <div className="fixed inset-0 z-50 flex items-center bg-white shadow-lg transition-transform duration-300 ease-in-out">
            <div className="flex items-center w-full px-4">
              <input
                type="text"
                placeholder={t("searchPlaceholder")}
                className="flex-1 border border-slate-300 rounded-md px-3 py-2 focus:outline-none focus:ring-2 focus:ring-[#3aa498]"
              />
              <button
                onClick={() => setSearchOpen(false)}
                className="ml-3 p-2 rounded-md hover:bg-slate-100 cursor-pointer"
                aria-label={t("cancel")}
              >
                <X className="w-6 h-6 text-slate-700" />
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Gradient accent strip under header */}
      <div className="h-1 bg-gradient-to-r from-[#3aa498] via-[#f3c42e] to-[#174254]" />
    </div>
  );
}
