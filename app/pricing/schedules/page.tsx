"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import Swal from "sweetalert2";
import { apiFetch } from "../../api/client";

type Trigger =
  | "ORDER_ACCEPTED"
  | "PRODUCTION_COMPLETE"
  | "BEFORE_SHIPMENT"
  | "BEFORE_DELIVERY";

type Milestone = {
  label: string;
  percentage: string;
  trigger: Trigger;
};

type Schedule = {
  id: string;
  name: string;
  milestones: Array<{
    label: string;
    percentage: number;
    trigger: Trigger;
    sequence: number;
  }>;
};

const inputClass =
  "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20";

function errorMessage(error: unknown) {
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
    : "Unable to complete the request.";
}

function scheduleRows(response: { data?: unknown }): Schedule[] {
  if (Array.isArray(response.data)) return response.data as Schedule[];
  if (
    typeof response.data === "object" &&
    response.data !== null &&
    "data" in response.data &&
    Array.isArray(response.data.data)
  ) {
    return response.data.data as Schedule[];
  }
  return [];
}

export default function PaymentSchedulesPage() {
  const [schedules, setSchedules] = useState<Schedule[]>([]);
  const [name, setName] = useState("");
  const [milestones, setMilestones] = useState<Milestone[]>([
    {
      label: "Deposit",
      percentage: "50",
      trigger: "ORDER_ACCEPTED",
    },
    {
      label: "Balance before delivery",
      percentage: "50",
      trigger: "BEFORE_DELIVERY",
    },
  ]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const loadSchedules = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiFetch.get("/payment-schedules", {
        withCredentials: true,
      });
      setSchedules(scheduleRows(response));
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSchedules();
  }, [loadSchedules]);

  const saveSchedule = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const values = milestones.map((milestone) => ({
      ...milestone,
      percentage: Number(milestone.percentage),
    }));
    if (
      values.length === 0 ||
      values.some(
        (milestone) =>
          !milestone.label.trim() ||
          !Number.isFinite(milestone.percentage) ||
          milestone.percentage <= 0,
      )
    ) {
      setFormError("Add valid milestone names and positive percentages.");
      return;
    }
    if (
      Math.abs(
        values.reduce((total, milestone) => total + milestone.percentage, 0) -
          100,
      ) > 0.000001
    ) {
      setFormError("Milestone percentages must total 100%.");
      return;
    }

    setSaving(true);
    try {
      await apiFetch.post(
        "/payment-schedules",
        {
          name: name.trim(),
          milestones: values.map(({ label, percentage, trigger }) => ({
            label: label.trim(),
            percentage,
            trigger,
          })),
        },
        { withCredentials: true },
      );
      setName("");
      setMilestones([
        { label: "Deposit", percentage: "50", trigger: "ORDER_ACCEPTED" },
        {
          label: "Balance before delivery",
          percentage: "50",
          trigger: "BEFORE_DELIVERY",
        },
      ]);
      await loadSchedules();
    } catch (saveError) {
      setFormError(errorMessage(saveError));
    } finally {
      setSaving(false);
    }
  };

  const deleteSchedule = async (schedule: Schedule) => {
    const confirmation = await Swal.fire({
      title: "Delete payment schedule?",
      text: `${schedule.name} will no longer be available for new quotations.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
      confirmButtonColor: "#b42318",
    });
    if (!confirmation.isConfirmed) return;
    setDeletingId(schedule.id);
    setError(null);
    try {
      await apiFetch.delete(`/payment-schedules/${schedule.id}`, {
        withCredentials: true,
      });
      await loadSchedules();
    } catch (deleteError) {
      setError(errorMessage(deleteError));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-[#247d76]">
            Pricing
          </p>
          <h1 className="mt-1 text-2xl font-semibold text-slate-900">
            Payment schedules
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Save reusable installment and milestone arrangements for quotations.
          </p>
        </div>
        <Link
          className="text-sm font-medium text-[#247d76] underline"
          href="/pricing/terms"
        >
          Manage credit terms
        </Link>
      </header>

      {error && (
        <p
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          role="alert"
        >
          {error}
        </p>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-800">Create a schedule</h2>
        <form
          className="mt-4 space-y-4"
          onSubmit={(event) => void saveSchedule(event)}
        >
          <label className="block max-w-lg text-sm font-medium text-slate-700">
            Schedule name
            <input
              className={`${inputClass} mt-1`}
              maxLength={120}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="50% Deposit + 50% Before Delivery"
            />
          </label>

          <div className="space-y-3">
            {milestones.map((milestone, index) => (
              <div
                className="grid gap-3 rounded-lg border border-slate-200 p-3 sm:grid-cols-[minmax(0,1.3fr)_minmax(8rem,0.6fr)_minmax(12rem,1fr)_auto]"
                key={index}
              >
                <label className="text-xs font-medium text-slate-600">
                  Milestone name
                  <input
                    className={`${inputClass} mt-1`}
                    maxLength={120}
                    required
                    value={milestone.label}
                    onChange={(event) =>
                      setMilestones((current) =>
                        current.map((item, position) =>
                          position === index
                            ? { ...item, label: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                </label>
                <label className="text-xs font-medium text-slate-600">
                  Percentage
                  <input
                    className={`${inputClass} mt-1`}
                    type="number"
                    min="0.01"
                    max="100"
                    step="0.01"
                    required
                    value={milestone.percentage}
                    onChange={(event) =>
                      setMilestones((current) =>
                        current.map((item, position) =>
                          position === index
                            ? { ...item, percentage: event.target.value }
                            : item,
                        ),
                      )
                    }
                  />
                </label>
                <label className="text-xs font-medium text-slate-600">
                  Payment trigger
                  <select
                    className={`${inputClass} mt-1`}
                    value={milestone.trigger}
                    onChange={(event) =>
                      setMilestones((current) =>
                        current.map((item, position) =>
                          position === index
                            ? {
                                ...item,
                                trigger: event.target.value as Trigger,
                              }
                            : item,
                        ),
                      )
                    }
                  >
                    <option value="ORDER_ACCEPTED">Order accepted</option>
                    <option value="PRODUCTION_COMPLETE">
                      Production complete
                    </option>
                    <option value="BEFORE_SHIPMENT">Before shipment</option>
                    <option value="BEFORE_DELIVERY">Before delivery</option>
                  </select>
                </label>
                <button
                  aria-label={`Remove milestone ${index + 1}`}
                  className="self-end rounded-lg border border-slate-200 p-2 text-slate-500 hover:bg-slate-50 disabled:opacity-40"
                  disabled={milestones.length === 1}
                  onClick={() =>
                    setMilestones((current) =>
                      current.filter((_, position) => position !== index),
                    )
                  }
                  type="button"
                >
                  <Trash2 aria-hidden="true" size={18} />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              className="inline-flex items-center gap-2 text-sm font-medium text-[#247d76]"
              disabled={milestones.length >= 10}
              onClick={() =>
                setMilestones((current) => [
                  ...current,
                  {
                    label: "",
                    percentage: "",
                    trigger: "BEFORE_DELIVERY",
                  },
                ])
              }
              type="button"
            >
              <Plus aria-hidden="true" size={17} />
              Add milestone
            </button>
            <button
              className="rounded-lg bg-[#247d76] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              disabled={saving}
              type="submit"
            >
              {saving ? "Saving..." : "Save schedule"}
            </button>
          </div>
          {formError && (
            <p className="text-sm text-red-700" role="alert">
              {formError}
            </p>
          )}
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="font-semibold text-slate-800">Saved schedules</h2>
        {loading ? (
          <p className="mt-4 text-sm text-slate-500">Loading schedules...</p>
        ) : schedules.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No saved schedules yet. Create one above or use a custom schedule in
            a quotation.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-slate-100">
            {schedules.map((schedule) => (
              <li
                className="flex flex-wrap items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
                key={schedule.id}
              >
                <div>
                  <h3 className="font-medium text-slate-800">
                    {schedule.name}
                  </h3>
                  <ol className="mt-2 space-y-1 text-sm text-slate-600">
                    {[...schedule.milestones]
                      .sort((left, right) => left.sequence - right.sequence)
                      .map((milestone, index) => (
                        <li key={`${schedule.id}-${milestone.sequence}`}>
                          {index + 1}. {milestone.percentage}% ·{" "}
                          {milestone.label} ·{" "}
                          {milestone.trigger.replace(/_/g, " ").toLowerCase()}
                        </li>
                      ))}
                  </ol>
                </div>
                <button
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm text-red-700 disabled:opacity-50"
                  disabled={deletingId === schedule.id}
                  onClick={() => void deleteSchedule(schedule)}
                  type="button"
                >
                  <Trash2 aria-hidden="true" size={16} />
                  {deletingId === schedule.id ? "Deleting..." : "Delete"}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
