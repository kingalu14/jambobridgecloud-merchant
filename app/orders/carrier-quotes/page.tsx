import Link from "next/link";

const buyerPortalUrl = (
  process.env.NEXT_PUBLIC_BUYER_APP_URL ?? "https://buyer.jambobridge.cloud"
).replace(/\/+$/, "");

export default function CarrierQuotesPage() {
  return (
    <main className="mx-auto max-w-3xl p-6">
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wide text-teal-700">
          Freight handoff
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          Freight offers are managed by the buyer
        </h1>
        <p className="mt-3 text-sm text-slate-600">
          After you mark an order ready and open its freight request, the buyer
          receives shipping-price offers from logistics providers and handles
          negotiation, booking, and direct payment to the selected provider.
          These are the logistics providers' shipping quotations, separate from
          the merchant's product quotation.
        </p>
        <p className="mt-3 text-sm text-slate-600">
          Buyers must sign in to the buyer portal, then open Purchasing → Freight
          offers to compare logistics-provider prices and discuss them.
        </p>
        <a
          className="mt-5 inline-flex rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278d84]"
          href={`${buyerPortalUrl}/shipments/quotes`}
          rel="noreferrer"
          target="_blank"
        >
          Open buyer freight offers
        </a>
        <Link
          className="ml-3 mt-5 inline-flex rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          href="/orders"
        >
          Return to orders
        </Link>
      </section>
    </main>
  );
}
