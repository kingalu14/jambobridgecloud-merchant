"use client";

import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import BrandMark from "@/app/components/BrandMark";
import Swal from "sweetalert2";

import { resetPassword, verifyResetToken } from "@/app/api/proxy/auth";

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen justify-center items-center px-4">
          <p className="text-lg">Loading reset page...</p>
        </div>
      }
    >
      <ResetPasswordForm />
    </Suspense>
  );
}

function ResetPasswordForm() {
  const [formData, setFormData] = useState({
    password: "",
    confirmPassword: "",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const [token, setToken] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(true);
  const [isTokenValid, setIsTokenValid] = useState(false);

  useEffect(() => {
    const resetToken = searchParams.get("token");
    if (resetToken) {
      setToken(resetToken);
      verifyResetToken(resetToken).then((isValid) => {
        setIsVerifying(false);
        if (isValid) {
          setIsTokenValid(true);
        } else {
          setError("Invalid or expired reset token.");
          Swal.fire({
            icon: "error",
            title: "Invalid Token",
            text: "The password reset link is invalid or has expired. Please request a new one.",
            confirmButtonColor: "#0C5497",
          }).then(() => {
            router.push("/forgot-password");
          });
        }
      });
    } else {
      setIsVerifying(false);
      setError(
        "No reset token found. Please request a new password reset link.",
      );
      Swal.fire({
        icon: "error",
        title: "Invalid Link",
        text: "No reset token found. Please request a new password reset link.",
        confirmButtonColor: "#0C5497",
      }).then(() => {
        router.push("/forgot-password");
      });
    }
  }, [searchParams, router]);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (!token) {
      setError("Missing reset token.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await resetPassword({
        token,
        password: formData.password,
      });

      Swal.fire({
        icon: "success",
        title: "Password Reset!",
        text: "Your password has been successfully reset. You can now sign in with your new password.",
        confirmButtonColor: "#0C5497",
      }).then(() => {
        router.push("/signin");
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Something went wrong.";
      setError(message);
      Swal.fire({
        icon: "error",
        title: "Reset Failed",
        text: message,
        confirmButtonColor: "#0C5497",
      });
    } finally {
      setLoading(false);
    }
  };

  if (isVerifying) {
    return (
      <div className="flex min-h-screen justify-center items-center px-4">
        <p className="text-lg">Verifying token...</p>
      </div>
    );
  }

  if (!isTokenValid) {
    return (
      <div className="flex min-h-screen justify-center items-center px-4">
        <p className="text-lg text-red-500">{error}</p>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen w-full min-w-0 flex-col bg-gray-50 xl:mx-auto xl:max-w-screen-3xl xl:flex-row">
      {/* Left Info Panel */}
      <div className="flex w-full flex-col items-center justify-start px-4 pt-6 sm:px-8 sm:pt-8 xl:w-2/5 xl:px-12 xl:pt-0">
        <BrandMark />
        <h2 className="mb-3 text-center text-2xl font-bold text-[#143f58] sm:mb-4 xl:mb-6 xl:text-3xl">
          SET NEW PASSWORD
        </h2>
        <p className="mb-4 max-w-md text-center text-sm text-gray-600 sm:mb-6 sm:text-base">
          Create a new password for your{" "}
          <span className="text-[#eab933] font-semibold">JamboBridge</span>{" "}
          account.
        </p>
        <a
          href="/signin"
          className="bg-[#3aa89d] text-white px-6 py-3 rounded-md hover:bg-[#2f8c82] transition w-fit font-medium shadow mx-auto"
        >
          Back to Sign In
        </a>
      </div>

      {/* Right Form Panel */}
      <div className="flex w-full flex-col items-center justify-start bg-gray-50 px-4 py-4 sm:px-8 sm:py-6 xl:w-3/5 xl:px-16 xl:py-16">
        <div className="w-full max-w-3xl rounded-xl bg-white p-4 shadow-lg sm:p-8">
          <h2 className="mb-3 text-center text-2xl font-bold text-[#143f58] sm:mb-4 sm:text-3xl">
            RESET YOUR PASSWORD
          </h2>
          <p className="mb-6 text-center text-sm text-gray-500 sm:mb-8 sm:text-base">
            Choose a new strong password.
          </p>
          {error && <p className="text-red-500 text-center mb-4">{error}</p>}
          <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-[#143f58] mb-2"
              >
                New Password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                required
                placeholder="••••••••"
                minLength={6}
                autoComplete="new-password"
                className="w-full min-w-0 rounded-md border border-gray-300 bg-gray-100 px-4 py-3 focus:ring-2 focus:ring-[#3aa89d] sm:px-6 sm:py-4"
              />
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-[#143f58] mb-2"
              >
                Confirm New Password
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                placeholder="••••••••"
                minLength={6}
                autoComplete="new-password"
                className="w-full min-w-0 rounded-md border border-gray-300 bg-gray-100 px-4 py-3 focus:ring-2 focus:ring-[#3aa89d] sm:px-6 sm:py-4"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-md bg-[#3aa89d] py-3 font-semibold text-white shadow transition hover:bg-[#2f8c82] disabled:cursor-not-allowed disabled:opacity-60 sm:py-4"
              disabled={loading || !token}
            >
              {loading ? "Resetting..." : "Set New Password"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
