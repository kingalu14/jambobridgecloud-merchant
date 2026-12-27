"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FileClock, RefreshCw, Search } from "lucide-react";
import { apiFetch } from "../../api/client";
import { useLanguage } from "../../i18n/LanguageProvider";

type PublicApiLog = {
  id: string;
  request_uuid: string;
  company_uuid: string;
  user_uuid: string;
  method: string;
  url: string;
  createdAt: string;
};

const PAGE_SIZE = 100;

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
  return error instanceof Error ? error.message : "Unable to load logs.";
}

function logRows(payload: unknown): PublicApiLog[] {
  if (Array.isArray(payload)) return payload as PublicApiLog[];
  if (
    typeof payload === "object" &&
    payload !== null &&
    "data" in payload &&
    Array.isArray(payload.data)
  ) {
    return payload.data as PublicApiLog[];
  }
  throw new Error("The logs response was not in the expected format.");
}

export default function LogsPage() {
  const { t } = useLanguage();
  const [logs, setLogs] = useState<PublicApiLog[]>([]);
  const logsRef = useRef<PublicApiLog[]>([]);
  const [search, setSearch] = useState("");
  const [methodFilter, setMethodFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadLogs = useCallback(async (append = false) => {
    const skip = append ? logsRef.current.length : 0;
    if (append) setLoadingMore(true);
    else {
      setLoading(true);
      setError(null);
    }
    try {
      const response = await apiFetch.get(
        `/public-api-logs?skip=${skip}&take=${PAGE_SIZE}`,
        { withCredentials: true },
      );
      const batch = logRows(response.data);
      const next = append ? [...logsRef.current, ...batch] : batch;
      logsRef.current = next;
      setLogs(next);
      setHasMore(batch.length === PAGE_SIZE);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  const methods = useMemo(
    () => Array.from(new Set(logs.map((log) => log.method.toUpperCase()))).sort(),
    [logs],
  );
  const visibleLogs = useMemo(() => {
    const term = search.trim().toLowerCase();
    return logs.filter((log) => {
      if (methodFilter && log.method.toUpperCase() !== methodFilter) {
        return false;
      }
      if (!term) return true;
      return [log.request_uuid, log.method, log.url]
        .filter(Boolean)
        .some((value) => value.toLowerCase().includes(term));
    });
  }, [logs, methodFilter, search]);

  return (
    <main className="mx-auto max-w-7xl p-5 md:p-8">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 text-sm font-medium text-[#31a69c]">{t("analytics")}</p>
          <h1 className="text-2xl font-semibold text-slate-800">{t("logs")}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("requestLogs")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadLogs()}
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
            onClick={() => void loadLogs()}
          >
            {t("tryAgain")}
          </button>
        </div>
      )}

      <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">{t("requestLogsLoaded")}</p>
          {loading ? (
            <div className="mt-3 h-7 w-20 animate-pulse rounded bg-slate-100" />
          ) : (
            <p className="mt-2 text-2xl font-semibold text-slate-800">
              {logs.length.toLocaleString()}
            </p>
          )}
        </article>
        <article className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <p className="text-sm text-slate-500">{t("httpMethods")}</p>
          {loading ? (
            <div className="mt-3 h-7 w-20 animate-pulse rounded bg-slate-100" />
          ) : (
            <p className="mt-2 text-2xl font-semibold text-slate-800">
              {methods.length.toLocaleString()}
            </p>
          )}
        </article>
      </section>

      <p className="mb-5 rounded-lg border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-900">
        {t("requestLogDetails")}
      </p>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-medium text-slate-800">{t("apiRequestLog")}</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {visibleLogs.length.toLocaleString()} {t("matchingRecords")}{" "}
              {logs.length.toLocaleString()} {t("loaded")}.
            </p>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="relative">
              <span className="sr-only">{t("searchRequestPlaceholder")}</span>
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("searchRequestPlaceholder")}
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/15 sm:w-72"
              />
            </label>
            <label>
              <span className="sr-only">{t("method")}</span>
              <select
                value={methodFilter}
                onChange={(event) => setMethodFilter(event.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 sm:w-40"
              >
                <option value="">{t("allMethods")}</option>
                {methods.map((method) => (
                  <option key={method} value={method}>
                    {method}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {loading && logs.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-sm text-slate-500">
            Loading request logs…
          </div>
        ) : visibleLogs.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">{t("recordedAt")}</th>
                  <th className="px-5 py-3 font-medium">{t("requestId")}</th>
                  <th className="px-5 py-3 font-medium">{t("method")}</th>
                  <th className="px-5 py-3 font-medium">{t("requestUrl")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleLogs.map((log) => (
                  <tr key={log.id} className="text-slate-700">
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600">
                      {Number.isNaN(new Date(log.createdAt).getTime())
                        ? "—"
                        : new Intl.DateTimeFormat(undefined, {
                            dateStyle: "medium",
                            timeStyle: "short",
                          }).format(new Date(log.createdAt))}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 font-mono text-xs text-slate-500">
                      {log.request_uuid}
                    </td>
                    <td className="px-5 py-3">
                      <span className="inline-flex rounded-md bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-700">
                        {log.method.toUpperCase()}
                      </span>
                    </td>
                    <td className="max-w-[520px] break-all px-5 py-3 font-mono text-xs text-slate-700">
                      {log.url}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex min-h-56 flex-col items-center justify-center px-6 text-center">
            <FileClock size={28} className="mb-3 text-slate-300" />
            <p className="font-medium text-slate-700">
              {logs.length ? t("noMatchingLogs") : t("noRequestLogs")}
            </p>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              {logs.length
                ? t("logFilterHelp")
                : t("requestLogsEmptyHelp")}
            </p>
          </div>
        )}

        {hasMore && (
          <div className="border-t border-slate-100 p-4 text-center">
            <button
              type="button"
              onClick={() => void loadLogs(true)}
              disabled={loadingMore}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {loadingMore ? t("loading") : `${t("loadMore")} ${t("logs")}`}
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
