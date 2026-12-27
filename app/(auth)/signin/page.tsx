"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { userLogin } from "@/app/api/proxy/auth";
import BrandMark from "@/app/components/BrandMark";
import Swal from "sweetalert2";

export default function MerchantSignInPage() {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await userLogin({
        email: formData.email.trim(),
        password: formData.password,
      });
      if (!res?.user) {
        throw new Error(
          res?.message || "Please check your credentials and try again.",
        );
      }
      router.replace("/dashboard");
      router.refresh();
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : "Something went wrong.";
      Swal.fire({
        icon: "error",
        title: "Sign-in Failed",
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
    <div className="flex w-full min-w-0 flex-col xl:flex-row bg-gray-50 max-w-screen-3xl mx-auto">
      {/* Left Info Panel */}
      <div className="xl:w-2/5 flex flex-col items-center justify-start px-4 sm:px-8 xl:px-12 py-0">
        <BrandMark />
        <h2 className="text-2xl xl:text-3xl font-bold text-[#143f58] mb-4 xl:mb-6 text-center">
          WELCOME BACK
        </h2>
        <p className="text-gray-600 mb-6 text-center">
          Sign in to your{" "}
          <span className="text-[#eab933] font-semibold">JamboBridge</span>{" "}
          merchant account and manage your business with ease.
        </p>
        <h3 className="font-semibold text-[#143f58] mb-2 text-center">
          Need an account?
        </h3>
        <p className="text-gray-600 mb-6 text-center">
          Register to access powerful tools and grow your business.
        </p>
        <a
          href="/signup"
          className="bg-[#3aa89d] text-white px-6 py-3 rounded-md hover:bg-[#2f8c82] transition w-fit font-medium shadow mx-auto"
        >
          Create Account
        </a>
      </div>

      {/* Right Form Panel */}
      <div className="xl:w-3/5 bg-gray-50 px-0 py-6 xl:px-8 2xl:px-16 xl:py-16 flex flex-col justify-start items-center">
        <div className="w-full max-w-3xl bg-white shadow-lg rounded-xl p-4 sm:p-8">
          <h2 className="text-3xl font-bold text-[#143f58] mb-4 text-center">
            SIGN IN
          </h2>
          <p className="text-gray-500 mb-8 text-center">
            Access your merchant dashboard
          </p>

          <form onSubmit={handleSubmit} className="space-y-10">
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
                value={formData.email}
                onChange={handleChange}
                required
                placeholder="you@example.com"
                className="w-full border border-gray-300 rounded-md px-6 py-4 bg-gray-100 focus:ring-2 focus:ring-[#3aa89d]"
              />
            </div>

            <div>
              <label
                htmlFor="password"
                className="block text-sm font-medium text-[#143f58] mb-2"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  value={formData.password}
                  onChange={handleChange}
                  required
                  placeholder="••••••••"
                  className="w-full border border-gray-300 rounded-md bg-gray-100 px-6 py-4 pr-20 focus:ring-2 focus:ring-[#3aa89d]"
                />
                <button
                  type="button"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                  onClick={() => setShowPassword((visible) => !visible)}
                  className="absolute inset-y-0 right-4 grid w-8 place-items-center text-[#143f58]"
                >
                  <svg
                    aria-hidden="true"
                    width="18"
                    height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
                    <circle cx="12" cy="12" r="3" />
                    {!showPassword && <path d="m3 3 18 18" />}
                  </svg>
                </button>
              </div>
              <div className="text-right mt-2">
                <a
                  href="/forgot-password"
                  className="text-sm text-[#143f58] hover:underline"
                >
                  Forgot password?
                </a>
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-[#3aa89d] text-white font-semibold py-4 rounded-md hover:bg-[#2f8c82] transition shadow cursor-pointer"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
