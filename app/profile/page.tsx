"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { KeyRound, Save, UserRound } from "lucide-react";
import { apiFetch } from "../api/client";
import { useLanguage } from "../i18n/LanguageProvider";

type UserProfile = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string | null;
};

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { message?: string | string[] } } }
    ).response;
    const message = response?.data?.message;
    if (message) return Array.isArray(message) ? message.join(", ") : message;
  }
  return error instanceof Error ? error.message : fallback;
}

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20";

export default function UserProfilePage() {
  const { t } = useLanguage();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordMessage, setPasswordMessage] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);

  useEffect(() => {
    let active = true;
    void apiFetch
      .get("/users/me/profile", { withCredentials: true })
      .then((response) => {
        if (active) setUser(response.data);
      })
      .catch((error: unknown) => {
        if (active) setMessage(getErrorMessage(error, t("profileLoadError")));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t]);

  async function saveUser(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user) return;
    setSaving(true);
    setMessage("");
    try {
      const response = await apiFetch.patch(
        "/users/me/profile",
        {
          firstName: user.firstName,
          lastName: user.lastName,
          phone: user.phone ?? "",
        },
        { withCredentials: true },
      );
      setUser(response.data);
      setMessage(t("profileSaved"));
    } catch (error) {
      setMessage(getErrorMessage(error, t("saveProfileError")));
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordMessage("");
    if (newPassword !== confirmPassword) {
      setPasswordMessage(t("passwordMismatch"));
      return;
    }
    setPasswordSaving(true);
    try {
      await apiFetch.patch(
        "/auth/me/password",
        { currentPassword, newPassword },
        { withCredentials: true },
      );
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setPasswordMessage(t("passwordChanged"));
    } catch (error) {
      setPasswordMessage(getErrorMessage(error, t("passwordChangeError")));
    } finally {
      setPasswordSaving(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl space-y-6 p-5 md:p-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-slate-800">User profile</h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your personal details and sign-in security.
          </p>
        </div>
        <Link
          href="/company-profile"
          className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-white"
        >
          Company profile
        </Link>
      </header>

      {loading ? (
        <div className="h-64 animate-pulse rounded-xl bg-slate-100" />
      ) : (
        <>
          {message && (
            <p role="status" className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
              {message}
            </p>
          )}
          {user && (
            <form
              onSubmit={saveUser}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6"
            >
              <div className="mb-5 flex items-center gap-3">
                <span className="rounded-lg bg-teal-50 p-2 text-[#278c83]">
                  <UserRound size={20} />
                </span>
                <div>
                  <h2 className="font-semibold text-slate-800">Personal details</h2>
                  <p className="text-sm text-slate-500">
                    Your account holder information.
                  </p>
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-medium text-slate-700">
                  {t("firstName")}
                  <input
                    required
                    value={user.firstName}
                    onChange={(event) =>
                      setUser({ ...user, firstName: event.target.value })
                    }
                    className={inputClass}
                  />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  {t("lastName")}
                  <input
                    required
                    value={user.lastName}
                    onChange={(event) =>
                      setUser({ ...user, lastName: event.target.value })
                    }
                    className={inputClass}
                  />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Sign-in email
                  <input
                    type="email"
                    value={user.email}
                    readOnly
                    className={`${inputClass} bg-slate-50 text-slate-500`}
                  />
                </label>
                <label className="text-sm font-medium text-slate-700">
                  Personal phone (optional)
                  <input
                    type="tel"
                    value={user.phone ?? ""}
                    onChange={(event) =>
                      setUser({ ...user, phone: event.target.value })
                    }
                    className={inputClass}
                  />
                </label>
              </div>
              <div className="mt-5 flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#31a69c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#278c83] disabled:opacity-60"
                >
                  <Save size={16} />
                  {saving ? t("saving") : t("saveChanges")}
                </button>
              </div>
            </form>
          )}

          <form
            onSubmit={changePassword}
            className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm md:p-6"
          >
            <div className="mb-5 flex items-center gap-3">
              <span className="rounded-lg bg-teal-50 p-2 text-[#278c83]">
                <KeyRound size={20} />
              </span>
              <div>
                <h2 className="font-semibold text-slate-800">{t("changePassword")}</h2>
                <p className="text-sm text-slate-500">{t("changePasswordHelp")}</p>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-sm font-medium text-slate-700 sm:col-span-2">
                {t("currentPassword")}
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                {t("newPassword")}
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  required
                  value={newPassword}
                  onChange={(event) => setNewPassword(event.target.value)}
                  className={inputClass}
                />
              </label>
              <label className="text-sm font-medium text-slate-700">
                {t("confirmPassword")}
                <input
                  type="password"
                  autoComplete="new-password"
                  minLength={6}
                  required
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                  className={inputClass}
                />
              </label>
            </div>
            {passwordMessage && (
              <p role="status" className="mt-4 text-sm text-slate-700">
                {passwordMessage}
              </p>
            )}
            <div className="mt-5 flex justify-end">
              <button
                type="submit"
                disabled={passwordSaving}
                className="inline-flex items-center gap-2 rounded-lg bg-[#31a69c] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#278c83] disabled:opacity-60"
              >
                <KeyRound size={16} />
                {passwordSaving ? t("saving") : t("changePassword")}
              </button>
            </div>
          </form>
        </>
      )}
    </main>
  );
}
