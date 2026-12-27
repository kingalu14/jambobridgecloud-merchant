"use client";

import { userRegistration } from "@/app/api/proxy/user";
import BrandMark from "@/app/components/BrandMark";
import { useState } from "react";
import Swal from "sweetalert2";

export default function MerchantSignUpPage() {
  const [formData, setFormData] = useState({
    companyName: "",
    firstName: "",
    lastName: "",
    email: "",
    businessEmail: "",
    category: "",
    otherPlatforms: false,
  });

  const [error, setError] = useState<string | null>(null);

  function normalizeName(value: string) {
    return value
      .trim()
      .replace(/\s+/g, " ")
      .split(" ")
      .map((word) =>
        word
          .split("-")
          .map((part) =>
            part
              .split("'")
              .map(
                (segment) =>
                  segment.charAt(0).toUpperCase() +
                  segment.slice(1).toLowerCase(),
              )
              .join("'"),
          )
          .join("-"),
      )
      .join(" ");
  }

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    const { name, value, type } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]:
        type === "checkbox" ? (e.target as HTMLInputElement).checked : value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Transform formData to match UserCreateDTO
    const userPayload = {
      firstName: normalizeName(formData.firstName),
      lastName: normalizeName(formData.lastName),
      email: formData.email,
      is_super_user: false,
      companyName: normalizeName(formData.companyName),
      businessEmail: formData.businessEmail,
      category: formData.category,
      otherPlatforms: formData.otherPlatforms,
    };

    try {
      await userRegistration(userPayload);
      await Swal.fire({
        icon: "success",
        title: "Signup Successful!",
        text: "Please check your email for your login password.",
        confirmButtonColor: "#0C5497",
        customClass: {
          popup: "animate__animated animate__fadeInUp animate__faster",
        },
        showConfirmButton: true,
      });
      // Clear any existing auth cookies before redirecting to login
      document.cookie =
        "accessToken=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;";
      document.cookie =
        "refreshToken=; path=/; expires=Thu, 01 Jan 1970 00:00:01 GMT;";
      window.location.href = "/signin";
    } catch (err: unknown) {
      const responseMessage =
        typeof err === "object" &&
        err !== null &&
        "response" in err &&
        typeof err.response === "object" &&
        err.response !== null &&
        "data" in err.response &&
        typeof err.response.data === "object" &&
        err.response.data !== null &&
        "message" in err.response.data
          ? err.response.data.message
          : null;
      setError(
        (typeof responseMessage === "string" && responseMessage) ||
          (Array.isArray(responseMessage) ? responseMessage.join(", ") : "") ||
          (err instanceof Error ? err.message : "") ||
          "Registration failed. Please try again.",
      );
    }
  };

  return (
    <div className="flex w-full min-w-0 flex-col xl:flex-row bg-gray-50 max-w-screen-3xl mx-auto">
      {/* Left Info Panel */}
      <div className="xl:w-2/5 flex flex-col items-center justify-start px-4 sm:px-8 xl:px-12 py-0">
        <BrandMark />
        <h2 className="text-2xl xl:text-3xl font-bold text-[#143f58] mb-4 xl:mb-6 text-center">
          INFORMATION
        </h2>
        <p className="text-gray-600 mb-6 text-center">
          Join <span className="text-[#eab933] font-semibold">JamboBridge</span>{" "}
          and grow your business with ease. Our platform helps merchants connect
          with customers across East Africa.
        </p>
        <h3 className="font-semibold text-[#143f58] mb-2 text-center">
          Why Register?
        </h3>
        <p className="text-gray-600 mb-6 text-center">
          Access powerful tools to manage products, track sales, and expand your
          reach.
        </p>
        <a
          href="/signin"
          className="bg-[#3aa89d] text-white px-6 py-3 rounded-md hover:bg-[#2f8c82] transition w-fit font-medium shadow mx-auto"
        >
          Have An Account
        </a>
      </div>

      {/* Right Form Panel */}
      <div className="xl:w-3/5 bg-gray-50 px-0 py-6 xl:px-8 2xl:px-16 xl:py-16 flex flex-col justify-start items-center">
        <div className="w-full max-w-3xl bg-white shadow-lg rounded-xl p-4 sm:p-8">
          <h2 className="text-3xl font-bold text-[#143f58] mb-4">
            REGISTER FORM
          </h2>
          <p className="text-gray-500 mb-8">
            Create your merchant account to start selling
          </p>

          {error && (
            <div className="mb-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-10">
            {/* Account and company information */}
            <div>
              <h3 className="text-lg font-semibold text-[#143f58] mb-4 border-b pb-2">
                Account and Company Information
              </h3>
              <div className="space-y-6">
                <input
                  id="companyName"
                  type="text"
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  required
                  placeholder="Enter your company name"
                  className="w-full border border-gray-300 rounded-md px-6 py-4 bg-gray-100 focus:ring-2 focus:ring-[#3aa89d]"
                />
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                  <input
                    id="firstName"
                    type="text"
                    name="firstName"
                    value={formData.firstName}
                    onChange={handleChange}
                    required
                    placeholder="First Name"
                    className="w-full border border-gray-300 rounded-md px-6 py-4 bg-gray-100 focus:ring-2 focus:ring-[#3aa89d]"
                  />
                  <input
                    id="lastName"
                    type="text"
                    name="lastName"
                    value={formData.lastName}
                    onChange={handleChange}
                    required
                    placeholder="Last Name"
                    className="w-full border border-gray-300 rounded-md px-6 py-4 bg-gray-100 focus:ring-2 focus:ring-[#3aa89d]"
                  />
                </div>
              </div>
            </div>

            {/* Sign-in and business contact */}
            <div>
              <h3 className="text-lg font-semibold text-[#143f58] mb-4 border-b pb-2">
                Contact Information
              </h3>
              <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  placeholder="Sign-in Email"
                  className="w-full border border-gray-300 rounded-md px-6 py-4 bg-gray-100 focus:ring-2 focus:ring-[#3aa89d]"
                />
                <input
                  id="businessEmail"
                  type="email"
                  name="businessEmail"
                  value={formData.businessEmail}
                  onChange={handleChange}
                  required
                  placeholder="Business Email"
                  className="w-full border border-gray-300 rounded-md px-6 py-4 bg-gray-100 focus:ring-2 focus:ring-[#3aa89d]"
                />
              </div>
              <p className="mt-3 text-sm text-gray-500">
                Phone, website, and business details can be added later in your
                company profile. Complete your company profile before
                publishing products.
              </p>
            </div>

            {/* Sales Category */}
            <div>
              <h3 className="text-lg font-semibold text-[#143f58] mb-4 border-b pb-2">
                Sales Category
              </h3>
              <label
                htmlFor="category"
                className="block mb-2 text-sm font-medium text-[#143f58]"
              >
                Sales Category
              </label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                required
                className="w-full border border-gray-300 rounded-md px-6 py-4 bg-gray-100 focus:ring-2 focus:ring-[#3aa89d]"
              >
                <option value="">Select category</option>
                <option value="electronics">Electronics</option>
                <option value="fashion">Fashion</option>
                <option value="home">Home & Living</option>
                <option value="beauty">Beauty</option>
                <option value="sports">Sports</option>
                <option value="other">Other</option>
              </select>
              <label className="flex items-center gap-2 mt-4 text-sm text-[#143f58]">
                <input
                  id="otherPlatforms"
                  type="checkbox"
                  name="otherPlatforms"
                  checked={formData.otherPlatforms}
                  onChange={handleChange}
                  className="h-4 w-4 text-[#3aa89d] border-gray-300 rounded focus:ring-[#3aa89d]"
                />
                Do you sell on other e-commerce platforms?
              </label>
            </div>

            {/* Submit */}
            <button
              type="submit"
              className="w-full bg-[#3aa89d] text-white font-semibold py-4 rounded-md hover:bg-[#2f8c82] transition shadow"
            >
              Register as Merchant
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
