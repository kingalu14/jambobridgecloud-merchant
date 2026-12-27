"use client";

export default function HomePage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-md bg-white rounded-xl shadow-lg p-10">
        {/* Title */}
        <h2 className="text-3xl font-bold text-center text-[#325059] mb-4">
          Merchant Sign In
        </h2>
        <p className="text-center text-gray-500 mb-10">
          Access your merchant dashboard
        </p>

        {/* Sign-up link */}
        <p className="text-center text-sm text-gray-600 mt-6">
          Don’t have an account?{" "}
          <a
            href="/sign-up"
            className="text-[#325059] font-medium hover:underline"
          >
            Create one
          </a>
        </p>
      </div>
    </div>
  );
}
