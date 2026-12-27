import React from "react";
import { useEffect, useMemo, useRef, useState } from "react";
import { apiFetch } from "../../api/client";

export interface ProductPriceTier {
  minQuantity: number;
  price: number;
  variationSku?: string;
}

interface PricingInventorySectionProps {
  id?: string;
  currency?: string;
  setCurrency: (value: string) => void;
  basePrice: number | "";
  setBasePrice: (v: number | "") => void;
  discountPrice: number | "";
  setDiscountPrice: (v: number | "") => void;
  stockQuantity: number | "";
  setStockQuantity: (v: number | "") => void;
  minimumOrderQuantity: number | "";
  setMinimumOrderQuantity: (v: number | "") => void;
  priceTiers: ProductPriceTier[];
  setPriceTiers: (tiers: ProductPriceTier[]) => void;
  variationSkus: string[];
  lowStock: number | "";
  setLowStock: (v: number | "") => void;
  taxRateId: string;
  setTaxRateId: (v: string) => void;
}

export function PricingInventorySection({
  id,
  currency,
  setCurrency,
  basePrice,
  setBasePrice,
  discountPrice,
  setDiscountPrice,
  stockQuantity,
  setStockQuantity,
  minimumOrderQuantity,
  setMinimumOrderQuantity,
  priceTiers,
  setPriceTiers,
  variationSkus,
  lowStock,
  setLowStock,
  taxRateId,
  setTaxRateId,
}: PricingInventorySectionProps) {
  const [taxRates, setTaxRates] = useState<
    Array<{
      id: string;
      name: string;
      rate: number;
      isInclusive: boolean;
      isActive: boolean;
    }>
  >([]);
  const [taxRatesError, setTaxRatesError] = useState("");
  const [defaultCurrency, setDefaultCurrency] = useState("KES");
  const [currencyError, setCurrencyError] = useState("");
  const selectedCurrency = useRef(currency);
  const currencies = [
    ["KES", "Kenyan Shilling"],
    ["TZS", "Tanzanian Shilling"],
    ["UGX", "Ugandan Shilling"],
    ["USD", "US Dollar"],
    ["EUR", "Euro"],
    ["GBP", "British Pound"],
    ["NGN", "Nigerian Naira"],
    ["ZAR", "South African Rand"],
  ] as const;

  useEffect(() => {
    selectedCurrency.current = currency;
  }, [currency]);

  useEffect(() => {
    let mounted = true;
    apiFetch
      .get("/tax-rates", { withCredentials: true })
      .then((response) => {
        if (!mounted) return;
        const rates = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.data)
            ? response.data.data
            : [];
        setTaxRates(rates);
      })
      .catch((error: unknown) => {
        if (!mounted) return;
        setTaxRatesError(
          error instanceof Error ? error.message : "Could not load tax rates.",
        );
      });
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (currency) return;
    let mounted = true;
    apiFetch
      .get("/companies/me/profile", { withCredentials: true })
      .then((response) => {
        if (!mounted) return;
        const currency = response.data?.defaultCurrency;
        if (typeof currency === "string" && currency) {
          setDefaultCurrency(currency);
          if (!selectedCurrency.current) {
            selectedCurrency.current = currency;
            setCurrency(currency);
          }
        }
      })
      .catch((error: unknown) => {
        if (!mounted) return;
        setCurrencyError(
          error instanceof Error
            ? error.message
            : "Could not load the default currency.",
        );
      });
    return () => {
      mounted = false;
    };
  }, [currency, setCurrency]);

  const priceCurrency = currency || defaultCurrency;
  const selectedTaxRate =
    taxRates.find((rate) => rate.id === taxRateId) ?? null;
  const availableTaxRates = taxRates.filter(
    (rate) => rate.isActive || rate.id === taxRateId,
  );
  const effectivePrice = Number(
    discountPrice !== "" && Number(discountPrice) > 0
      ? discountPrice
      : basePrice || 0,
  );
  const taxPreview = useMemo(() => {
    if (!selectedTaxRate || effectivePrice <= 0) return null;
    const rate = selectedTaxRate.rate / 100;
    if (selectedTaxRate.isInclusive) {
      return {
        total: effectivePrice,
        tax: (effectivePrice * rate) / (1 + rate),
        label: "Tax included in price",
      };
    }
    const tax = effectivePrice * rate;
    return {
      total: effectivePrice + tax,
      tax,
      label: "Tax added to price",
    };
  }, [effectivePrice, selectedTaxRate]);

  return (
    <section id={id} className="card">
      <h2 className="section-title">Pricing & Inventory</h2>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="productCurrency" className="form-label">
            Currency
          </label>
          <select
            id="productCurrency"
            name="currency"
            className="form-input"
            value={priceCurrency}
            onChange={(event) => setCurrency(event.target.value)}
          >
            {currencies.map(([code, name]) => (
              <option key={code} value={code}>
                {code} — {name}
              </option>
            ))}
            {!currencies.some(([code]) => code === priceCurrency) && (
              <option value={priceCurrency}>{priceCurrency}</option>
            )}
          </select>
        </div>
        <div className="col-span-2 order-last mt-6 space-y-3 border-t border-gray-200 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-gray-800">Volume pricing</h3>
              <p className="text-sm text-gray-500">
                Set lower per-unit prices for larger order quantities.
              </p>
            </div>
            <button
              type="button"
              className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              onClick={() =>
                setPriceTiers([
                  ...priceTiers,
                  {
                    minQuantity: Math.max(
                      Number(minimumOrderQuantity) || 1,
                      100,
                    ),
                    price: Number(discountPrice || basePrice || 0),
                    ...(variationSkus.length === 1
                      ? { variationSku: variationSkus[0] }
                      : {}),
                  },
                ])
              }
            >
              Add quantity price
            </button>
          </div>
          {variationSkus.length > 0 && (
            <p className="text-xs text-gray-500">
              Add a separate tier for each variation and quantity break.
            </p>
          )}
          {priceTiers.map((tier, index) => (
            <div
              key={`${tier.variationSku ?? "product"}-${index}`}
              className="grid grid-cols-1 items-end gap-3 rounded-lg border border-gray-200 p-3 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)_auto]"
            >
              {variationSkus.length > 0 && (
                <label className="text-sm font-medium text-gray-700">
                  Variation
                  <select
                    className="form-input mt-1"
                    required
                    value={tier.variationSku ?? ""}
                    onChange={(event) =>
                      setPriceTiers(
                        priceTiers.map((current, currentIndex) =>
                          currentIndex === index
                            ? {
                                ...current,
                                variationSku: event.target.value,
                              }
                            : current,
                        ),
                      )
                    }
                  >
                    <option value="">Select SKU</option>
                    {variationSkus.map((sku) => (
                      <option key={sku} value={sku}>
                        {sku}
                      </option>
                    ))}
                  </select>
                </label>
              )}
              <label className="text-sm font-medium text-gray-700">
                Minimum quantity
                <input
                  type="number"
                  min={minimumOrderQuantity || 1}
                  step={1}
                  required
                  className="form-input mt-1"
                  value={tier.minQuantity}
                  onChange={(event) =>
                    setPriceTiers(
                      priceTiers.map((current, currentIndex) =>
                        currentIndex === index
                          ? {
                              ...current,
                              minQuantity: Number(event.target.value),
                            }
                          : current,
                      ),
                    )
                  }
                />
              </label>
              <label className="text-sm font-medium text-gray-700">
                Price per unit ({priceCurrency})
                <input
                  type="number"
                  min={0}
                  step="any"
                  required
                  className="form-input mt-1"
                  value={tier.price}
                  onChange={(event) =>
                    setPriceTiers(
                      priceTiers.map((current, currentIndex) =>
                        currentIndex === index
                          ? { ...current, price: Number(event.target.value) }
                          : current,
                      ),
                    )
                  }
                />
              </label>
              <button
                type="button"
                className="rounded-lg px-3 py-2 text-sm font-semibold text-red-600 hover:bg-red-50"
                onClick={() =>
                  setPriceTiers(priceTiers.filter((_, tierIndex) => tierIndex !== index))
                }
              >
                Remove
              </button>
            </div>
          ))}
        </div>
        <div>
          <label htmlFor="basePrice" className="form-label">
            Base Price ({priceCurrency})
          </label>
          <input
            id="basePrice"
            name="basePrice"
            type="number"
            className="form-input"
            placeholder="e.g. 10000"
            value={basePrice}
            required
            onChange={(e) =>
              setBasePrice(e.target.value === "" ? "" : Number(e.target.value))
            }
          />
        </div>
        <div>
          <label htmlFor="discountPrice" className="form-label">
            Discount Price ({priceCurrency})
          </label>
          <input
            id="discountPrice"
            name="discountPrice"
            type="number"
            className="form-input"
            placeholder="e.g. 8000"
            value={discountPrice}
            onChange={(e) =>
              setDiscountPrice(
                e.target.value === "" ? "" : Number(e.target.value),
              )
            }
          />
        </div>
        {currencyError && (
          <p role="alert" className="mt-3 text-sm text-amber-700">
            {currencyError}
          </p>
        )}
        <div>
          <label htmlFor="stockQuantity" className="form-label">
            Stock Quantity
          </label>
          <input
            id="stockQuantity"
            name="stockQuantity"
            type="number"
            className="form-input"
            placeholder="e.g. 50"
            value={stockQuantity}
            onChange={(e) =>
              setStockQuantity(
                e.target.value === "" ? "" : Number(e.target.value),
              )
            }
          />
        </div>
        <div>
          <label htmlFor="minimumOrderQuantity" className="form-label">
            Minimum Order Quantity
          </label>
          <input
            id="minimumOrderQuantity"
            name="minimumOrderQuantity"
            type="number"
            min={1}
            step={1}
            className="form-input"
            placeholder="e.g. 100"
            value={minimumOrderQuantity}
            required
            onChange={(event) =>
              setMinimumOrderQuantity(
                event.target.value === "" ? "" : Number(event.target.value),
              )
            }
          />
        </div>
        <div>
          <label htmlFor="lowStock" className="form-label">
            Low-stock Alert
          </label>
          <input
            id="lowStock"
            name="lowStock"
            type="number"
            className="form-input"
            placeholder="e.g. 5"
            value={lowStock}
            onChange={(e) =>
              setLowStock(e.target.value === "" ? "" : Number(e.target.value))
            }
          />
        </div>
      </div>
      <div className="mt-4">
        <label htmlFor="product-tax-rate" className="form-label">
          Product Tax Rate
        </label>
        <select
          id="product-tax-rate"
          name="taxRateId"
          className="form-input"
          value={taxRateId}
          onChange={(event) => setTaxRateId(event.target.value)}
        >
          <option value="">No tax rate</option>
          {availableTaxRates.map((rate) => (
            <option key={rate.id} value={rate.id}>
              {rate.name} ({rate.rate}%{rate.isInclusive ? ", inclusive" : ""})
              {!rate.isActive ? " - inactive" : ""}
            </option>
          ))}
        </select>
        {taxRatesError ? (
          <p role="alert" className="mt-1 text-xs text-red-600">
            {taxRatesError}
          </p>
        ) : taxRates.length === 0 ? (
          <p className="mt-1 text-xs text-slate-500">
            Create an active tax rate in Pricing → Taxes to assign one here.
          </p>
        ) : null}
        {selectedTaxRate && taxPreview && (
          <p className="mt-2 rounded-lg bg-teal-50 px-3 py-2 text-sm text-teal-800">
            {taxPreview.label}: {selectedTaxRate.name} at {selectedTaxRate.rate}%.
            Tax {taxPreview.tax.toFixed(2)}; estimated customer price{" "}
            {taxPreview.total.toFixed(2)}.
          </p>
        )}
      </div>
    </section>
  );
}
