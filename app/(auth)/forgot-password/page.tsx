"use client";

import { useState } from "react";
import Swal from "sweetalert2";

import { forgotPassword } from "@/app/api/proxy/auth";
import BrandMark from "@/app/components/BrandMark";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await forgotPassword({ email });
      Swal.fire({
        icon: "success",
        title: "Reset Link Sent!",
        text: "Please check your email for password reset instructions.",
        confirmButtonColor: "#0C5497",
        customClass: {
          popup: "animate__animated animate__fadeInUp animate__faster",
        },
        showConfirmButton: true,
      });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Something went wrong.";
      Swal.fire({
        icon: "error",
        title: "Error",
        text: message,
        confirmButtonColor: "#0C5497",
        customClass: {
          popup: "animate__animated animate__fadeInUp animate__faster",
        },
        showConfirmButton: true,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full min-w-0 flex-col bg-gray-50 xl:mx-auto xl:max-w-screen-3xl xl:flex-row">
      {/* Left Info Panel */}
      <div className="flex w-full flex-col items-center justify-start px-4 pt-6 sm:px-8 sm:pt-8 xl:w-2/5 xl:px-12 xl:pt-0">
        <BrandMark />
        <h2 className="mb-3 text-center text-2xl font-bold text-[#143f58] sm:mb-4 xl:mb-6 xl:text-3xl">
          FORGOT PASSWORD?
        </h2>
        <p className="mb-4 max-w-md text-center text-sm text-gray-600 sm:mb-6 sm:text-base">
          Enter your email address and we&apos;ll send you a link to reset your
          password.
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
            Reset Your Password
          </h2>
          <p className="mb-6 text-center text-sm text-gray-500 sm:mb-8 sm:text-base">
            We&apos;ll email you a link to reset your password.
          </p>

          <form onSubmit={handleSubmit} className="space-y-6 sm:space-y-8">
            <div>
              <label
                htmlFor="email"
                className="block text-sm font-medium text-[#143f58] mb-2"
              >
                Email Address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="you@example.com"
                className="w-full min-w-0 rounded-md border border-gray-300 bg-gray-100 px-4 py-3 focus:ring-2 focus:ring-[#3aa89d] sm:px-6 sm:py-4"
              />
            </div>
            <button
              type="submit"
              className="w-full rounded-md bg-[#3aa89d] py-3 font-semibold text-white shadow transition hover:bg-[#2f8c82] disabled:cursor-not-allowed disabled:opacity-60 sm:py-4"
              disabled={loading}
            >
              {loading ? "Sending..." : "Send Reset Link"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
