"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Activity, RefreshCw, Search } from "lucide-react";
import { apiFetch } from "../../api/client";
import { useLanguage } from "../../i18n/LanguageProvider";

type ActivityRecord = {
  id: string;
  activity_uuid: string;
  companyId: string;
  source: string;
  source_id: number;
  destination: string;
  destination_id: number;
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
  return error instanceof Error ? error.message : "Unable to load activities.";
}

function activityRows(payload: unknown): ActivityRecord[] {
  if (Array.isArray(payload)) return payload as ActivityRecord[];
  if (
    typeof payload === "object" &&
    payload !== null &&
    "data" in payload &&
    Array.isArray(payload.data)
  ) {
    return payload.data as ActivityRecord[];
  }
  throw new Error("The activities response was not in the expected format.");
}

export default function ActivitiesPage() {
  const { t } = useLanguage();
  const [activities, setActivities] = useState<ActivityRecord[]>([]);
  const activitiesRef = useRef<ActivityRecord[]>([]);
  const [search, setSearch] = useState("");
  const [sourceFilter, setSourceFilter] = useState("");
  const [destinationFilter, setDestinationFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadActivities = useCallback(async (append = false) => {
    const skip = append ? activitiesRef.current.length : 0;
    if (append) setLoadingMore(true);
    else {
      setLoading(true);
      setError(null);
    }
    try {
      const response = await apiFetch.get(
        `/activities?skip=${skip}&take=${PAGE_SIZE}`,
        { withCredentials: true },
      );
      const batch = activityRows(response.data);
      const next = append ? [...activitiesRef.current, ...batch] : batch;
      activitiesRef.current = next;
      setActivities(next);
      setHasMore(batch.length === PAGE_SIZE);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    void loadActivities();
  }, [loadActivities]);

  const sourceTypes = useMemo(
    () => Array.from(new Set(activities.map((item) => item.source))).sort(),
    [activities],
  );
  const destinationTypes = useMemo(
    () =>
      Array.from(new Set(activities.map((item) => item.destination))).sort(),
    [activities],
  );
  const visibleActivities = useMemo(() => {
    const term = search.trim().toLowerCase();
    return activities.filter((item) => {
      if (sourceFilter && item.source !== sourceFilter) return false;
      if (destinationFilter && item.destination !== destinationFilter) {
        return false;
      }
      if (!term) return true;
      return [
        item.activity_uuid,
        item.source,
        item.source_id,
        item.destination,
        item.destination_id,
      ]
        .map(String)
        .some((value) => value.toLowerCase().includes(term));
    });
  }, [activities, destinationFilter, search, sourceFilter]);

  return (
    <main className="mx-auto max-w-7xl p-5 md:p-8">
      <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="mb-1 text-sm font-medium text-[#31a69c]">{t("analytics")}</p>
          <h1 className="text-2xl font-semibold text-slate-800">{t("activities")}</h1>
          <p className="mt-1 text-sm text-slate-500">
            {t("reviewCompanyActivities")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadActivities()}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
          {t("refresh")}
        </button>
      </header>

      <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {[
          { label: t("activitiesLoaded"), value: activities.length },
          { label: t("sourceRecordTypes"), value: sourceTypes.length },
          { label: t("destinationRecordTypes"), value: destinationTypes.length },
        ].map((card) => (
          <article
            key={card.label}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
          >
            <p className="text-sm text-slate-500">{card.label}</p>
            {loading ? (
              <div className="mt-3 h-7 w-20 animate-pulse rounded bg-slate-100" />
            ) : (
              <p className="mt-2 text-2xl font-semibold text-slate-800">
                {card.value.toLocaleString()}
              </p>
            )}
          </article>
        ))}
      </section>

      {error && (
        <div
          role="alert"
          className="mb-5 flex items-center justify-between gap-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span>{error}</span>
          <button
            type="button"
            className="shrink-0 font-medium underline"
            onClick={() => void loadActivities()}
          >
            {t("tryAgain")}
          </button>
        </div>
      )}

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        <div className="flex flex-col gap-3 border-b border-slate-100 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-medium text-slate-800">{t("activityRecords")}</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {visibleActivities.length.toLocaleString()} {t("matchingRecords")}{" "}
              {activities.length.toLocaleString()} {t("loaded")}.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            <label className="relative">
              <span className="sr-only">{t("searchActivities")}</span>
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={t("searchActivityPlaceholder")}
                className="w-full rounded-lg border border-slate-200 py-2 pl-9 pr-3 text-sm outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/15"
              />
            </label>
            <label>
              <span className="sr-only">{t("sourceRecordTypes")}</span>
              <select
                value={sourceFilter}
                onChange={(event) => setSourceFilter(event.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
              >
                <option value="">{t("allSourceTypes")}</option>
                {sourceTypes.map((source) => (
                  <option key={source} value={source}>
                    {source}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className="sr-only">{t("destinationRecordTypes")}</span>
              <select
                value={destinationFilter}
                onChange={(event) => setDestinationFilter(event.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
              >
                <option value="">{t("allDestinationTypes")}</option>
                {destinationTypes.map((destination) => (
                  <option key={destination} value={destination}>
                    {destination}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {loading && activities.length === 0 ? (
          <div className="flex h-48 items-center justify-center text-sm text-slate-500">
            Loading activities…
          </div>
        ) : visibleActivities.length ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-medium">{t("activityRecords")}</th>
                  <th className="px-5 py-3 font-medium">{t("source")}</th>
                  <th className="px-5 py-3 font-medium">{t("destination")}</th>
                  <th className="px-5 py-3 font-medium">{t("recordId")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleActivities.map((item) => (
                  <tr key={item.id} className="text-slate-700">
                    <td className="px-5 py-3 font-mono text-xs text-slate-500">
                      {item.activity_uuid}
                    </td>
                    <td className="px-5 py-3">
                      <span className="font-medium text-slate-800">
                        {item.source}
                      </span>
                      <span className="ml-2 text-slate-500">#{item.source_id}</span>
                    </td>
                    <td className="px-5 py-3">
                      <span className="font-medium text-slate-800">
                        {item.destination}
                      </span>
                      <span className="ml-2 text-slate-500">
                        #{item.destination_id}
                      </span>
                    </td>
                    <td className="px-5 py-3 font-mono text-xs text-slate-500">
                      {item.id}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="flex min-h-56 flex-col items-center justify-center px-6 text-center">
            <Activity size={28} className="mb-3 text-slate-300" />
            <p className="font-medium text-slate-700">
              {activities.length ? t("noMatchingActivities") : t("noActivitiesYet")}
            </p>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              {activities.length
                ? t("activityFilterHelp")
                : t("activityEmptyHelp")}
            </p>
          </div>
        )}

        {hasMore && (
          <div className="border-t border-slate-100 p-4 text-center">
            <button
              type="button"
              onClick={() => void loadActivities(true)}
              disabled={loadingMore}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
            >
              {loadingMore ? t("loading") : `${t("loadMore")} ${t("activities")}`}
            </button>
          </div>
        )}
      </section>

      <p className="mt-4 text-xs text-slate-500">
        {t("activityLimitations")}
      </p>
    </main>
  );
}
