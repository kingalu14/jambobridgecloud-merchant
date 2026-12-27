"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import Swal from "sweetalert2";
import { apiFetch } from "../../../api/client";

type Customer = {
  id: string;
  name: string;
  email: string;
  creditLimit?: number | null;
  paymentTermId?: string | null;
  paymentTerm?: Pick<CreditTerm, "id" | "name" | "netDays"> | null;
};
type Store = { id: string; name: string };
type CreditTerm = {
  id: string;
  name: string;
  netDays: number;
  discountPercent: number | null;
  discountDays: number | null;
};
type SavedPaymentSchedule = {
  id: string;
  name: string;
  milestones: Array<{
    label: string;
    percentage: number;
    trigger:
      | "ORDER_ACCEPTED"
      | "PRODUCTION_COMPLETE"
      | "BEFORE_SHIPMENT"
      | "BEFORE_DELIVERY";
    sequence: number;
  }>;
};
type Product = {
  id: string;
  storeId: string;
  name: string;
  sku: string;
  basePrice: number;
  discountPrice: number | null;
  currency: string;
};
type QuoteLine = {
  key: number;
  productId: string;
  quantity: string;
  price: string;
};
type EditableQuote = {
  id: string;
  status: string;
  customerId: string;
  storeId: string;
  currency: string;
  validUntil: string | null;
  customer?: Customer;
};

const inputClass =
  "mt-1 block w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20";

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
  return error instanceof Error ? error.message : "Unable to create the quote.";
}

function listData<T>(response: { data?: unknown }): T[] {
  if (Array.isArray(response.data)) return response.data as T[];
  if (
    typeof response.data === "object" &&
    response.data !== null &&
    "data" in response.data &&
    Array.isArray(response.data.data)
  ) {
    return response.data.data as T[];
  }
  return [];
}

function formatPrice(amount: number, currency: string) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString()}`;
  }
}

export default function NewSalesQuotePage() {
  const router = useRouter();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerSearch, setCustomerSearch] = useState("");
  const [customerId, setCustomerId] = useState("");
  const [customerLoading, setCustomerLoading] = useState(true);
  const [stores, setStores] = useState<Store[]>([]);
  const [storeId, setStoreId] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [productsLoading, setProductsLoading] = useState(false);
  const [productSearch, setProductSearch] = useState("");
  const [currency, setCurrency] = useState("TZS");
  const [paymentModel, setPaymentModel] = useState<
    "CREDIT_TERMS" | "PAYMENT_SCHEDULE"
  >("PAYMENT_SCHEDULE");
  const [paymentStructure, setPaymentStructure] = useState<
    "FULL_PAYMENT" | "DEPOSIT_BALANCE" | "MILESTONE"
  >("DEPOSIT_BALANCE");
  const [creditTerms, setCreditTerms] = useState<CreditTerm[]>([]);
  const [paymentSchedules, setPaymentSchedules] = useState<
    SavedPaymentSchedule[]
  >([]);
  const [selectedCreditTermId, setSelectedCreditTermId] = useState("");
  const [selectedScheduleId, setSelectedScheduleId] = useState("");
  const [paymentPercentages, setPaymentPercentages] = useState([
    "50",
    "50",
    "30",
    "40",
    "30",
  ]);
  const [lines, setLines] = useState<QuoteLine[]>([
    { key: 0, productId: "", quantity: "1", price: "" },
  ]);
  const nextKey = useRef(1);
  const customerSearchId = useRef(0);
  const [loading, setLoading] = useState(true);
  const [editQuoteId, setEditQuoteId] = useState<string | null>(null);
  const [draftLoading, setDraftLoading] = useState(false);
  const [validUntil, setValidUntil] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const sendAfterSave = useRef(false);
  const selectedCustomer = customers.find(
    (customer) => customer.id === customerId,
  );
  const customerDefaultTerm = selectedCustomer?.paymentTerm ?? null;

  const loadCustomers = useCallback(async (search: string) => {
    const requestId = ++customerSearchId.current;
    setCustomerLoading(true);
    try {
      const query = new URLSearchParams({ skip: "0", take: "100" });
      if (search.trim()) query.set("name", search.trim());
      const response = await apiFetch.get(`/customers?${query.toString()}`, {
        withCredentials: true,
      });
      if (requestId === customerSearchId.current) {
        setCustomers(listData<Customer>(response));
      }
    } catch (error) {
      if (requestId === customerSearchId.current) {
        setLoadError(errorMessage(error));
      }
    } finally {
      if (requestId === customerSearchId.current) setCustomerLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function loadInitialOptions() {
      setLoading(true);
      setLoadError(null);
      try {
        const [
          storeResponse,
          profileResponse,
          productResponse,
          creditTermResponse,
          paymentScheduleResponse,
        ] = await Promise.all([
          apiFetch.get("/stores?skip=0&take=100", {
            withCredentials: true,
          }),
          apiFetch.get("/companies/me/profile", { withCredentials: true }),
          apiFetch.get("/products?skip=0&take=1", {
            withCredentials: true,
          }),
          apiFetch.get("/payment-terms?skip=0&take=100", {
            withCredentials: true,
          }),
          apiFetch.get("/payment-schedules", { withCredentials: true }),
        ]);
        if (!active) return;
        const storeOptions = listData<Store>(storeResponse);
        setStores(storeOptions);
        const creditTermOptions = listData<CreditTerm>(creditTermResponse);
        setCreditTerms(creditTermOptions);
        setSelectedCreditTermId(creditTermOptions[0]?.id ?? "");
        const scheduleOptions = listData<SavedPaymentSchedule>(
          paymentScheduleResponse,
        );
        setPaymentSchedules(scheduleOptions);
        setSelectedScheduleId(scheduleOptions[0]?.id ?? "");
        const firstAvailableProduct = listData<Product>(productResponse).find(
          (product) =>
            storeOptions.some((store) => store.id === product.storeId),
        );
        setStoreId(firstAvailableProduct?.storeId ?? storeOptions[0]?.id ?? "");
        const defaultCurrency = profileResponse.data?.defaultCurrency;
        if (typeof defaultCurrency === "string" && defaultCurrency) {
          setCurrency(defaultCurrency);
        }
      } catch (error) {
        if (active) setLoadError(errorMessage(error));
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadInitialOptions();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const quoteId = new URLSearchParams(window.location.search).get("edit");
    if (quoteId) setEditQuoteId(quoteId);
  }, []);

  useEffect(() => {
    if (!editQuoteId || loading) return;

    let active = true;
    async function loadDraft() {
      setDraftLoading(true);
      setLoadError(null);
      try {
        const [quoteResponse, itemsResponse] = await Promise.all([
          apiFetch.get<EditableQuote>(`/quotes/${editQuoteId}`, {
            withCredentials: true,
          }),
          apiFetch.get(`/quotes/${editQuoteId}/items`, {
            withCredentials: true,
          }),
        ]);
        if (!active) return;

        const draft = quoteResponse.data;
        if (draft.status !== "DRAFT") {
          setLoadError("Only draft quotes can be edited.");
          return;
        }

        setCustomerId(draft.customerId);
        setCustomerSearch(draft.customer?.name ?? "");
        setStoreId(draft.storeId);
        setCurrency(draft.currency);
        setValidUntil(draft.validUntil?.slice(0, 10) ?? "");

        const draftItems = Array.isArray(itemsResponse.data?.items)
          ? itemsResponse.data.items
          : [];
        if (draftItems.length) {
          setLines(
            draftItems.map(
              (
                item: { productId: string; quantity: number; price: number },
                index: number,
              ) => ({
                key: index,
                productId: item.productId,
                quantity: String(item.quantity),
                price: String(item.price),
              }),
            ),
          );
          nextKey.current = draftItems.length;
        }
      } catch (error) {
        if (active) setLoadError(errorMessage(error));
      } finally {
        if (active) setDraftLoading(false);
      }
    }

    void loadDraft();
    return () => {
      active = false;
    };
  }, [editQuoteId, loading]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void loadCustomers(customerSearch);
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [customerSearch, loadCustomers]);

  useEffect(() => {
    if (!storeId) {
      setProducts([]);
      return;
    }
    let active = true;
    async function loadStoreProducts() {
      setProductsLoading(true);
      setLoadError(null);
      try {
        const response = await apiFetch.get(
          `/products?skip=0&take=500&storeId=${encodeURIComponent(storeId)}`,
          { withCredentials: true },
        );
        if (active) setProducts(listData<Product>(response));
      } catch (error) {
        if (active) setLoadError(errorMessage(error));
      } finally {
        if (active) setProductsLoading(false);
      }
    }
    void loadStoreProducts();
    return () => {
      active = false;
    };
  }, [storeId]);

  const availableProducts = useMemo(() => {
    const term = productSearch.trim().toLowerCase();
    return products.filter((product) => {
      if (!term) return true;
      return `${product.name} ${product.sku}`.toLowerCase().includes(term);
    });
  }, [productSearch, products]);

  const subtotal = lines.reduce(
    (sum, line) => sum + Number(line.quantity || 0) * Number(line.price || 0),
    0,
  );

  const updateLine = (key: number, update: Partial<QuoteLine>) => {
    setLines((current) =>
      current.map((line) => (line.key === key ? { ...line, ...update } : line)),
    );
  };

  const selectProduct = (key: number, productId: string) => {
    const product = products.find((item) => item.id === productId);
    updateLine(key, {
      productId,
      price: product
        ? String(product.discountPrice ?? product.basePrice ?? 0)
        : "",
    });
  };

  const createQuote = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const sendDraft = sendAfterSave.current || !editQuoteId;
    sendAfterSave.current = false;
    if (!customerId) {
      setFormError("Select the customer this quote is for.");
      return;
    }
    if (!storeId) {
      setFormError("Select a store for this quote.");
      return;
    }
    if (!lines.length || lines.some((line) => !line.productId)) {
      setFormError("Add at least one product to the quote.");
      return;
    }
    if (new Set(lines.map((line) => line.productId)).size !== lines.length) {
      setFormError(
        "Each product can only appear once. Update its quantity instead.",
      );
      return;
    }
    const items = lines.map((line) => ({
      productId: line.productId,
      quantity: Number(line.quantity),
      price: Number(line.price),
    }));
    if (
      items.some(
        (item) =>
          !Number.isInteger(item.quantity) ||
          item.quantity < 1 ||
          !Number.isFinite(item.price) ||
          item.price < 0,
      )
    ) {
      setFormError(
        "Enter a whole-number quantity and a valid non-negative unit price for every item.",
      );
      return;
    }
    if (validUntil && validUntil < new Date().toISOString().slice(0, 10)) {
      setFormError("Choose today or a future validity date.");
      return;
    }
    const trancheDrafts =
      paymentStructure === "FULL_PAYMENT"
        ? [
            {
              label: "Full payment",
              percentage: 100,
              milestone: "ORDER_ACCEPTED",
              dueInDays: 0,
            },
          ]
        : paymentStructure === "DEPOSIT_BALANCE"
          ? [
              {
                label: "Deposit",
                percentage: Number(paymentPercentages[0]),
                milestone: "ORDER_ACCEPTED",
                dueInDays: 0,
              },
              {
                label: "Balance before delivery",
                percentage: Number(paymentPercentages[1]),
                milestone: "BEFORE_DELIVERY",
                dueInDays: 0,
              },
            ]
          : paymentStructure === "MILESTONE"
            ? [
                {
                  label: "Order confirmed",
                  percentage: Number(paymentPercentages[2]),
                  milestone: "ORDER_ACCEPTED",
                  dueInDays: 0,
                },
                {
                  label: "Production complete",
                  percentage: Number(paymentPercentages[3]),
                  milestone: "PRODUCTION_COMPLETE",
                  dueInDays: 0,
                },
                {
                  label: "Before delivery",
                  percentage: Number(paymentPercentages[4]),
                  milestone: "BEFORE_DELIVERY",
                  dueInDays: 0,
                },
              ]
            : [];
    if (sendDraft && paymentModel === "CREDIT_TERMS" && !selectedCreditTermId) {
      setFormError("Create or select a saved credit term.");
      return;
    }
    if (
      sendDraft &&
      paymentModel === "PAYMENT_SCHEDULE" &&
      selectedScheduleId &&
      !paymentSchedules.some((schedule) => schedule.id === selectedScheduleId)
    ) {
      setFormError("Select a valid payment schedule.");
      return;
    }
    if (
      sendDraft &&
      paymentModel === "PAYMENT_SCHEDULE" &&
      !selectedScheduleId &&
      trancheDrafts.some(
        (tranche) =>
          !Number.isFinite(tranche.percentage) || tranche.percentage <= 0,
      )
    ) {
      setFormError("Payment schedule percentages must be greater than zero.");
      return;
    }
    if (
      sendDraft &&
      paymentModel === "PAYMENT_SCHEDULE" &&
      !selectedScheduleId &&
      paymentStructure !== "FULL_PAYMENT" &&
      Math.abs(
        trancheDrafts.reduce((sum, tranche) => sum + tranche.percentage, 0) -
          100,
      ) > 0.000001
    ) {
      setFormError("Payment schedule percentages must total 100%.");
      return;
    }
    const selectedSchedule = paymentSchedules.find(
      (schedule) => schedule.id === selectedScheduleId,
    );
    const paymentTermsPayload =
      paymentModel === "CREDIT_TERMS"
        ? { model: "CREDIT_TERMS", creditTermId: selectedCreditTermId }
        : selectedSchedule
          ? {
              model: "PAYMENT_SCHEDULE",
              structure:
                selectedSchedule.milestones.length === 1
                  ? "FULL_PAYMENT"
                  : selectedSchedule.milestones.length === 2
                    ? "DEPOSIT_BALANCE"
                    : "MILESTONE",
              scheduleId: selectedSchedule.id,
            }
          : {
              model: "PAYMENT_SCHEDULE",
              structure: paymentStructure,
              scheduleName: "Custom schedule",
              tranches: trancheDrafts,
            };

    setSaving(true);
    try {
      const quotePayload = {
        customerId,
        storeId,
        currency: currency.trim().toUpperCase(),
        validUntil: validUntil || null,
        items,
      };

      if (editQuoteId) {
        await apiFetch.patch(`/quotes/${editQuoteId}/draft`, quotePayload, {
          withCredentials: true,
        });
        if (sendDraft) {
          await apiFetch.post(
            `/quotes/${editQuoteId}/payment-terms`,
            paymentTermsPayload,
            { withCredentials: true },
          );
        }
        await Swal.fire(
          "Success",
          sendDraft ? "Quote sent to the customer." : "Draft saved.",
          "success",
        );
      } else {
        const response = await apiFetch.post(
          "/quotes",
          { ...quotePayload, status: "DRAFT" },
          { withCredentials: true },
        );
        const createdQuoteId = response.data?.id;
        if (typeof createdQuoteId !== "string") {
          throw new Error("The draft quote was created without an identifier.");
        }
        await apiFetch.post(
          `/quotes/${createdQuoteId}/payment-terms`,
          paymentTermsPayload,
          { withCredentials: true },
        );
        const quoteId = createdQuoteId.slice(0, 8).toUpperCase();
        await Swal.fire({
          title: "Quote sent to buyer",
          text: quoteId
            ? `Quote ${quoteId} is now available in the buyer's quote inbox.`
            : "The quote is now available in the buyer's quote inbox.",
          icon: "success",
          confirmButtonColor: "#31a69c",
        });
      }
      router.push("/orders/quotes");
      router.refresh();
    } catch (error) {
      setFormError(errorMessage(error));
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-5xl p-5 md:p-8">
      <Link
        href="/orders/quotes"
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft size={16} />
        Back to quotes
      </Link>

      <header className="mb-7">
        <p className="mb-1 text-sm font-medium text-[#31a69c]">Sales</p>
        <h1 className="text-2xl font-semibold text-slate-800">
          {editQuoteId ? "Edit draft quote" : "Create sales quote"}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {editQuoteId
            ? "Update the customer, items, prices, and validity date before sending."
            : "Select an existing customer, choose a store and add the products and prices you are offering."}
        </p>
      </header>

      {loadError && (
        <div
          role="alert"
          className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {loadError}
        </div>
      )}
      {draftLoading && (
        <p className="mb-5 text-sm text-slate-500">Loading draft quote...</p>
      )}

      <form onSubmit={createQuote} className="space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-800">Customer and store</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-2">
            <div>
              <label
                htmlFor="customer-search"
                className="text-sm font-medium text-slate-700"
              >
                Find customer
              </label>
              <input
                id="customer-search"
                value={customerSearch}
                onChange={(event) => {
                  setCustomerId("");
                  setCustomerSearch(event.target.value);
                }}
                className={inputClass}
                placeholder="Search by customer name"
              />
              <label htmlFor="customer-id" className="sr-only">
                Customer
              </label>
              <select
                id="customer-id"
                required
                value={customerId}
                onChange={(event) => {
                  setCustomerId(event.target.value);
                  setSelectedCreditTermId("");
                }}
                className={inputClass}
                disabled={customerLoading || loading}
              >
                <option value="">
                  {customerLoading
                    ? "Loading customers..."
                    : "Select a customer"}
                </option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name} · {customer.email}
                  </option>
                ))}
              </select>
              {customerDefaultTerm && (
                <div className="mt-3 rounded-lg border border-[#31a69c]/30 bg-[#31a69c]/5 p-3">
                  <p className="text-sm text-slate-700">
                    Customer default:{" "}
                    <strong>
                      {customerDefaultTerm.name} ·{" "}
                      {customerDefaultTerm.netDays === 0
                        ? "Due on receipt"
                        : `Net ${customerDefaultTerm.netDays}`}
                    </strong>
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    This is a suggestion only; choose the arrangement for this
                    quotation.
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    <button
                      className="rounded-md bg-[#247d76] px-3 py-1.5 text-xs font-semibold text-white"
                      onClick={() => {
                        setPaymentModel("CREDIT_TERMS");
                        setSelectedCreditTermId(customerDefaultTerm.id);
                      }}
                      type="button"
                    >
                      Use Default
                    </button>
                    <button
                      className="rounded-md border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
                      onClick={() => {
                        setPaymentModel("CREDIT_TERMS");
                        setSelectedCreditTermId("");
                      }}
                      type="button"
                    >
                      Choose Different Term
                    </button>
                  </div>
                </div>
              )}
              {!customerLoading && customers.length === 0 && (
                <p className="mt-2 text-xs text-amber-700">
                  No matching customers.{" "}
                  <Link href="/customers" className="font-semibold underline">
                    Add a customer
                  </Link>{" "}
                  first.
                </p>
              )}
            </div>
            <div>
              <label
                htmlFor="store-id"
                className="text-sm font-medium text-slate-700"
              >
                Store
              </label>
              <select
                id="store-id"
                required
                value={storeId}
                onChange={(event) => {
                  setStoreId(event.target.value);
                  setLines([
                    {
                      key: nextKey.current++,
                      productId: "",
                      quantity: "1",
                      price: "",
                    },
                  ]);
                }}
                className={inputClass}
                disabled={loading || stores.length === 0}
              >
                <option value="">Select a store</option>
                {stores.map((store) => (
                  <option key={store.id} value={store.id}>
                    {store.name}
                  </option>
                ))}
              </select>
              {stores.length === 0 && !loading && (
                <p className="mt-2 text-xs text-amber-700">
                  Create a store before making a sales quote.
                </p>
              )}
            </div>
          </div>
          <div className="mt-4 max-w-sm">
            <label
              htmlFor="valid-until"
              className="text-sm font-medium text-slate-700"
            >
              Valid until (optional)
            </label>
            <input
              id="valid-until"
              type="date"
              min={new Date().toISOString().slice(0, 10)}
              value={validUntil}
              onChange={(event) => setValidUntil(event.target.value)}
              className={inputClass}
            />
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="font-semibold text-slate-800">
            Proposed payment terms
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            The buyer must accept these terms or propose a revision before the
            quote can be converted to an order.
          </p>
          <div className="mt-4 max-w-sm">
            <label
              htmlFor="payment-model"
              className="text-sm font-medium text-slate-700"
            >
              Payment model
            </label>
            <select
              id="payment-model"
              value={paymentModel}
              onChange={(event) =>
                setPaymentModel(event.target.value as typeof paymentModel)
              }
              className={inputClass}
            >
              <option value="CREDIT_TERMS">
                Credit terms (single invoice)
              </option>
              <option value="PAYMENT_SCHEDULE">
                Payment schedule (installments)
              </option>
            </select>
          </div>
          {paymentModel === "CREDIT_TERMS" ? (
            <div className="mt-4 max-w-sm">
              <label
                htmlFor="credit-term"
                className="text-sm font-medium text-slate-700"
              >
                Saved credit term
              </label>
              <select
                id="credit-term"
                value={selectedCreditTermId}
                onChange={(event) =>
                  setSelectedCreditTermId(event.target.value)
                }
                className={inputClass}
              >
                <option value="">Select a credit term</option>
                {creditTerms.map((term) => (
                  <option key={term.id} value={term.id}>
                    {term.name} ·{" "}
                    {term.netDays === 0
                      ? "Due on receipt"
                      : `Net ${term.netDays}`}
                    {term.discountPercent && term.discountDays
                      ? ` · ${term.discountPercent}%/${term.discountDays} days`
                      : ""}
                  </option>
                ))}
              </select>
              {!creditTerms.length && (
                <p className="mt-2 text-sm text-amber-700">
                  Add credit terms in{" "}
                  <Link className="underline" href="/pricing/terms">
                    Payment Terms
                  </Link>{" "}
                  before sending this quote.
                </p>
              )}
            </div>
          ) : (
            <>
              <div className="mt-4 max-w-sm">
                <label
                  htmlFor="saved-payment-schedule"
                  className="text-sm font-medium text-slate-700"
                >
                  Saved payment schedule
                </label>
                <select
                  id="saved-payment-schedule"
                  value={selectedScheduleId}
                  onChange={(event) =>
                    setSelectedScheduleId(event.target.value)
                  }
                  className={inputClass}
                >
                  <option value="">Custom schedule</option>
                  {paymentSchedules.map((schedule) => (
                    <option key={schedule.id} value={schedule.id}>
                      {schedule.name}
                    </option>
                  ))}
                </select>
                <p className="mt-2 text-sm text-slate-500">
                  Need a reusable template?{" "}
                  <Link
                    className="font-medium text-[#247d76] underline"
                    href="/pricing/schedules"
                  >
                    Manage payment schedules
                  </Link>
                </p>
              </div>
              {!selectedScheduleId && (
                <>
                  <div className="mt-4 max-w-sm">
                    <label
                      htmlFor="payment-structure"
                      className="text-sm font-medium text-slate-700"
                    >
                      Custom schedule structure
                    </label>
                    <select
                      id="payment-structure"
                      value={paymentStructure}
                      onChange={(event) =>
                        setPaymentStructure(
                          event.target.value as typeof paymentStructure,
                        )
                      }
                      className={inputClass}
                    >
                      <option value="FULL_PAYMENT">Full payment</option>
                      <option value="DEPOSIT_BALANCE">Deposit + balance</option>
                      <option value="MILESTONE">Milestone payments</option>
                    </select>
                  </div>
                  {paymentStructure === "DEPOSIT_BALANCE" && (
                    <div className="mt-4 grid max-w-xl gap-4 sm:grid-cols-2">
                      {[0, 1].map((index) => (
                        <label
                          key={index}
                          className="text-sm font-medium text-slate-700"
                        >
                          {index === 0
                            ? "Deposit percentage"
                            : "Balance percentage"}
                          <input
                            type="number"
                            min="0.01"
                            max="99.99"
                            step="0.01"
                            value={paymentPercentages[index]}
                            onChange={(event) =>
                              setPaymentPercentages((current) =>
                                current.map((value, part) =>
                                  part === index ? event.target.value : value,
                                ),
                              )
                            }
                            className={inputClass}
                          />
                        </label>
                      ))}
                    </div>
                  )}
                  {paymentStructure === "MILESTONE" && (
                    <div className="mt-4 grid max-w-3xl gap-4 sm:grid-cols-3">
                      {[
                        ["Order confirmed", 2],
                        ["Production complete", 3],
                        ["Before shipment", 4],
                      ].map(([label, index]) => (
                        <label
                          key={label}
                          className="text-sm font-medium text-slate-700"
                        >
                          {label} percentage
                          <input
                            type="number"
                            min="0.01"
                            max="99.99"
                            step="0.01"
                            value={paymentPercentages[Number(index)]}
                            onChange={(event) =>
                              setPaymentPercentages((current) =>
                                current.map((value, part) =>
                                  part === Number(index)
                                    ? event.target.value
                                    : value,
                                ),
                              )
                            }
                            className={inputClass}
                          />
                        </label>
                      ))}
                    </div>
                  )}
                </>
              )}
            </>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 className="font-semibold text-slate-800">Quoted items</h2>
              <p className="mt-1 text-sm text-slate-500">
                Prices are editable and saved as unit prices on this quote.
              </p>
            </div>
            <div className="w-full sm:w-40">
              <label
                htmlFor="currency"
                className="text-sm font-medium text-slate-700"
              >
                Currency
              </label>
              <input
                id="currency"
                required
                maxLength={3}
                minLength={3}
                pattern="[A-Za-z]{3}"
                title="Enter a three-letter currency code such as TZS or USD."
                value={currency}
                onChange={(event) =>
                  setCurrency(event.target.value.toUpperCase())
                }
                className={inputClass}
              />
            </div>
          </div>

          <label
            htmlFor="product-search"
            className="mt-5 block text-sm font-medium text-slate-700"
          >
            Filter available products
          </label>
          <input
            id="product-search"
            value={productSearch}
            onChange={(event) => setProductSearch(event.target.value)}
            className={inputClass}
            placeholder="Search product name or SKU"
            disabled={!storeId}
          />

          {productsLoading ? (
            <div className="mt-4 h-20 animate-pulse rounded-lg bg-slate-100" />
          ) : (
            <div className="mt-4 space-y-3">
              {storeId && products.length === 0 && !loadError && (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                  No products are assigned to this store. Choose another store
                  or{" "}
                  <Link href="/products" className="font-semibold underline">
                    add products
                  </Link>{" "}
                  to it.
                </p>
              )}
              {lines.map((line) => {
                const selectedProduct = products.find(
                  (product) => product.id === line.productId,
                );
                const currentPrice = selectedProduct
                  ? (selectedProduct.discountPrice ?? selectedProduct.basePrice)
                  : null;
                return (
                  <div
                    key={line.key}
                    className="grid gap-3 rounded-lg border border-slate-200 p-3 md:grid-cols-[minmax(0,1fr)_8rem_10rem_auto] md:items-end"
                  >
                    <div>
                      <label
                        htmlFor={`product-${line.key}`}
                        className="text-sm font-medium text-slate-700"
                      >
                        Product
                      </label>
                      <select
                        id={`product-${line.key}`}
                        required
                        value={line.productId}
                        onChange={(event) =>
                          selectProduct(line.key, event.target.value)
                        }
                        className={inputClass}
                        disabled={!storeId || products.length === 0}
                      >
                        <option value="">
                          {products.length
                            ? "Select product"
                            : "No products in this store"}
                        </option>
                        {availableProducts.map((product) => (
                          <option
                            key={product.id}
                            value={product.id}
                            disabled={lines.some(
                              (other) =>
                                other.key !== line.key &&
                                other.productId === product.id,
                            )}
                          >
                            {product.name} · {product.sku}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label
                        htmlFor={`quantity-${line.key}`}
                        className="text-sm font-medium text-slate-700"
                      >
                        Quantity
                      </label>
                      <input
                        id={`quantity-${line.key}`}
                        type="number"
                        min="1"
                        step="1"
                        required
                        value={line.quantity}
                        onChange={(event) =>
                          updateLine(line.key, { quantity: event.target.value })
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`price-${line.key}`}
                        className="text-sm font-medium text-slate-700"
                      >
                        Unit price
                      </label>
                      <input
                        id={`price-${line.key}`}
                        type="number"
                        min="0"
                        step="0.01"
                        required
                        value={line.price}
                        onChange={(event) =>
                          updateLine(line.key, { price: event.target.value })
                        }
                        className={inputClass}
                      />
                      {selectedProduct && currentPrice !== null && (
                        <p className="mt-1 text-xs leading-5 text-slate-500">
                          Current catalog price:{" "}
                          <strong className="font-semibold text-slate-700">
                            {formatPrice(
                              currentPrice,
                              selectedProduct.currency,
                            )}
                          </strong>
                          {selectedProduct.discountPrice !== null && (
                            <span>
                              {" "}
                              · regular price{" "}
                              {formatPrice(
                                selectedProduct.basePrice,
                                selectedProduct.currency,
                              )}
                            </span>
                          )}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setLines((current) =>
                          current.filter((item) => item.key !== line.key),
                        )
                      }
                      disabled={lines.length === 1}
                      aria-label="Remove item"
                      className="inline-flex h-10 items-center justify-center rounded-lg border border-slate-200 px-3 text-slate-500 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                );
              })}
              {!productsLoading &&
                products.length > 0 &&
                availableProducts.length === 0 && (
                  <p className="text-sm text-slate-500">
                    No products match that search.
                  </p>
                )}
              <button
                type="button"
                onClick={() =>
                  setLines((current) => [
                    ...current,
                    {
                      key: nextKey.current++,
                      productId: "",
                      quantity: "1",
                      price: "",
                    },
                  ])
                }
                disabled={!storeId || products.length === 0}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                <Plus size={16} />
                Add item
              </button>
            </div>
          )}

          <div className="mt-5 flex justify-end border-t border-slate-100 pt-4">
            <p className="text-right text-sm text-slate-500">
              Estimated subtotal
              <strong className="ml-3 text-lg text-slate-800">
                {currency}{" "}
                {subtotal.toLocaleString(undefined, {
                  maximumFractionDigits: 2,
                })}
              </strong>
            </p>
          </div>
        </section>

        {formError && (
          <div
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {formError}
          </div>
        )}

        <div className="flex flex-wrap justify-end gap-3">
          <Link
            href="/orders/quotes"
            className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Cancel
          </Link>
          {editQuoteId ? (
            <>
              <button
                type="submit"
                onClick={() => {
                  sendAfterSave.current = false;
                }}
                disabled={
                  saving ||
                  loading ||
                  draftLoading ||
                  productsLoading ||
                  customerLoading
                }
                className="rounded-lg border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save Draft"}
              </button>
              <button
                type="submit"
                onClick={() => {
                  sendAfterSave.current = true;
                }}
                disabled={
                  saving ||
                  loading ||
                  draftLoading ||
                  productsLoading ||
                  customerLoading
                }
                className="rounded-lg bg-[#31a69c] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#278c83] disabled:cursor-not-allowed disabled:opacity-60"
              >
                {saving ? "Saving..." : "Save and Send Quote"}
              </button>
            </>
          ) : (
            <button
              type="submit"
              onClick={() => {
                sendAfterSave.current = false;
              }}
              disabled={
                saving ||
                loading ||
                draftLoading ||
                productsLoading ||
                customerLoading
              }
              className="rounded-lg bg-[#31a69c] px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-[#278c83] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? "Sending..." : "Send quote to buyer"}
            </button>
          )}
        </div>
      </form>
    </main>
  );
}
