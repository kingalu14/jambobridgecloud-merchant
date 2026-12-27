"use client";
import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Swal from "sweetalert2";
import { apiFetch } from "../../api/client";
import { fetchProductById } from "../../api/proxy/product";
import {
  Card,
  InfoRow,
  StatusBadge,
  Breadcrumbs,
  Muted,
} from "../../components/ReusableProductComponents";
import { Table } from "../../components/Table";
import { normalizeProductData } from "../../../utils/product";
import { useLanguage } from "../../i18n/LanguageProvider";
import { sanitizeRichTextHtml } from "../../components/Ui/RichTextEditor";

function getRequestErrorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { message?: string | string[] } } }
    ).response;
    const message = response?.data?.message;
    if (message) return Array.isArray(message) ? message.join(", ") : message;
  }
  return error instanceof Error ? error.message : "Please try again.";
}

export default function ProductDetailPage() {
  const { t } = useLanguage();
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [product, setProduct] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const API_BASE_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:3003";

  async function handleSoftDelete() {
    const confirmation = await Swal.fire({
      icon: "warning",
      title: "Move product to trash?",
      text: "You can restore this product later from the product list.",
      showCancelButton: true,
      confirmButtonText: "Move to trash",
      confirmButtonColor: "#dc2626",
    });
    if (!confirmation.isConfirmed) return;

    try {
      await apiFetch.delete(`/products/${id}`, { withCredentials: true });
      await Swal.fire("Product moved to trash", "", "success");
      router.push("/products");
    } catch (deleteError: unknown) {
      await Swal.fire(
        "Could not delete product",
        getRequestErrorMessage(deleteError),
        "error",
      );
    }
  }

  useEffect(() => {
    async function loadProduct() {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchProductById(id);
        const normalizedData = normalizeProductData(data?.data || data);
        setProduct(normalizedData);
      } catch (err: any) {
        console.error("Error fetching product:", err, err?.stack);
        setError(err?.message || err?.toString() || "Failed to fetch product");
      } finally {
        setLoading(false);
      }
    }
    if (id) loadProduct();
  }, [id]);

  if (loading)
    return <div className="p-8 text-slate-500">Loading product…</div>;
  if (error) return <div className="p-8 text-red-500">{error}</div>;
  if (!product) return <div className="p-8">{t("productNotFound")}</div>;
  const currency = product.currency || "KES";

  // Use variants or variations for compatibility (must be after product is defined)
  const variants = product.variants || product.variations || [];

  const productImages = (product.media || []).filter(
    (m: any) => m.type === "product",
  );

  return (
    <div className="p-8 max-w-5xl mx-auto space-y-8">
      {/* Breadcrumb Navigation */}
      <Breadcrumbs />

      {/* Title */}
      <h1 className="text-3xl font-bold text-slate-900">{product.name}</h1>

      {/* DEBUG: Raw Product Data */}
      {/* <details className="mb-4 bg-slate-50 p-2 rounded border border-slate-200">
        <summary className="cursor-pointer text-xs text-slate-500">
          Show Raw Product JSON
        </summary>
        <pre className="text-xs text-slate-600 overflow-x-auto whitespace-pre-wrap">
          {JSON.stringify(product, null, 2)}
        </pre>
      </details> */}

      {/* Product Info Card (Table) */}
      <Card>
        <h2 className="text-lg font-semibold text-slate-800 mb-2">
          {t("productInfoTitle")}
        </h2>
        <div className="overflow-hidden rounded-lg border border-slate-200 shadow-sm">
          <Table
            columns={[
              { key: "sku", header: "SKU" },
              {
                key: "status",
                header: "Status",
                render: (row) => <StatusBadge status={row.status} />,
              },
              { key: "type", header: "Type" },
              {
                key: "brandName",
                header: "Brand",
                render: (row) => row.brand?.name || <Muted>—</Muted>,
              },
              {
                key: "categoryName",
                header: "Category",
                render: (row) => row.category?.name || <Muted>—</Muted>,
              },
              {
                key: "subCategoryName",
                header: "Subcategory",
                render: (row) => row.subCategory?.name || <Muted>—</Muted>,
              },
              {
                key: "storeName",
                header: "Store",
                render: (row) => row.store?.name || <Muted>—</Muted>,
              },
            ]}
            data={[product]}
          />
        </div>
      </Card>

      {/* Product Description Card */}
      <Card>
        <h2 className="text-lg font-semibold text-slate-800 mb-2">
          {t("description")}
        </h2>
        <div
          className="rich-text-output text-base text-slate-700 min-h-8"
        >
          {product.description ? (
            <div
              dangerouslySetInnerHTML={{
                __html: sanitizeRichTextHtml(product.description),
              }}
            />
          ) : (
            <Muted>No description provided.</Muted>
          )}
        </div>
      </Card>

      {/* Product Media Card */}
      <Card>
        <h2 className="text-xl font-semibold mb-4 text-slate-800">
          {t("productImages")}
        </h2>
        {productImages.length > 0 ? (
          <div className="flex flex-wrap gap-4">
            {productImages.map((m: any) => (
              <img
                key={m.id}
                src={m.url}
                alt={product.name}
                className="w-32 h-32 object-cover rounded-md border border-slate-200 shadow-sm"
                onError={(e) => (e.currentTarget.src = "/placeholder.png")}
              />
            ))}
          </div>
        ) : (
          <Muted>No images available</Muted>
        )}
      </Card>

      {/* Pricing & Inventory Card (Table) */}
      <Card>
        <h2 className="text-lg font-semibold text-slate-800 mb-2">
          {t("pricingInventory")}
        </h2>
        <div className="overflow-hidden rounded-lg border border-slate-200 shadow-sm">
          <Table
            columns={[
              {
                key: "basePrice",
                header: "Base Price",
                render: (row) =>
                  row.basePrice != null ? (
                    `${currency} ${row.basePrice}`
                  ) : (
                    <Muted>N/A</Muted>
                  ),
              },
              {
                key: "discountPrice",
                header: "Discount Price",
                render: (row) =>
                  row.discountPrice != null ? (
                    `${currency} ${row.discountPrice}`
                  ) : (
                    <Muted>N/A</Muted>
                  ),
              },
              {
                key: "taxRate",
                header: "Assigned Tax",
                render: (row) =>
                  row.taxRate ? (
                    `${row.taxRate.name} (${row.taxRate.rate}%${row.taxRate.isInclusive ? " incl." : " excl."})`
                  ) : (
                    <Muted>None</Muted>
                  ),
              },
              {
                key: "customerPrice",
                header: "Estimated Price After Tax",
                render: (row) => {
                  const price =
                    row.discountPrice != null && row.discountPrice > 0
                      ? row.discountPrice
                      : row.basePrice ?? 0;
                  if (!row.taxRate || !row.taxRate.isActive) {
                    return `${currency} ${price}`;
                  }
                  const total = row.taxRate.isInclusive
                    ? price
                    : price * (1 + row.taxRate.rate / 100);
                  return `${currency} ${total.toFixed(2)}`;
                },
              },
              {
                key: "stockQuantity",
                header: "Stock Quantity",
                render: (row) =>
                  row.stockQuantity != null ? (
                    row.stockQuantity
                  ) : (
                    <Muted>N/A</Muted>
                  ),
              },
              {
                key: "lowStock",
                header: "Low Stock Threshold",
                render: (row) =>
                  row.lowStock != null ? row.lowStock : <Muted>N/A</Muted>,
              },
            ]}
            data={[product]}
          />
        </div>
      </Card>

      {/* Variants */}
      {variants.length > 0 ? (
        <Card>
          <h2 className="text-xl font-semibold mb-4 text-slate-800">
            Variants
          </h2>
          <div className="overflow-hidden rounded-lg border border-slate-200 shadow-sm">
            <Table
              columns={[
                {
                  key: "name",
                  header: "Name",
                  render: (row) =>
                    row.attributes?.length > 0
                      ? row.attributes.map((a: any) => a.value).join(" / ")
                      : product.name,
                },
                { key: "sku", header: "SKU" },
                {
                  key: "price",
                  header: "Price",
                  render: (row) => `${currency} ${row.price}`,
                },
                { key: "stock", header: "Stock" },
                {
                  key: "attributes",
                  header: "Attributes",
                  render: (row) =>
                    row.attributes?.length > 0 ? (
                      row.attributes
                        .map((a: any) => `${a.name}: ${a.value}`)
                        .join(", ")
                    ) : (
                      <Muted>—</Muted>
                    ),
                },
                {
                  key: "image",
                  header: "Image",
                  render: (row) =>
                    row.images && row.images.length > 0 ? (
                      <img
                        src={row.images[0].url}
                        alt={
                          row.attributes
                            ? row.attributes
                                .map((a: any) => a.value)
                                .join(" / ")
                            : row.sku
                        }
                        className="w-12 h-12 object-cover rounded-md border border-slate-200 shadow-sm"
                      />
                    ) : (
                      <Muted>—</Muted>
                    ),
                },
              ]}
              data={variants}
            />
          </div>
        </Card>
      ) : (
        <Muted>No variants</Muted>
      )}

      {/* SEO & Visibility Card */}
      <Card>
        <h2 className="text-lg font-semibold text-slate-800 mb-2">
          SEO & Visibility
        </h2>
        <div className="space-y-2">
          <InfoRow
            label="Meta Title"
            value={product.metaTitle || <Muted>—</Muted>}
          />
          <InfoRow
            label="Meta Description"
            value={product.metaDescription || <Muted>—</Muted>}
          />
          <InfoRow
            label="Meta Keywords"
            value={product.metaKeywords || product.keywords || <Muted>—</Muted>}
          />
          <InfoRow
            label="Visibility"
            value={
              typeof product.visibility !== "undefined" ? (
                product.visibility?.toString()
              ) : typeof product.visible !== "undefined" ? (
                product.visible?.toString()
              ) : (
                <Muted>—</Muted>
              )
            }
          />
        </div>
      </Card>

      {/* Metadata */}
      <Card>
        <div className="text-sm text-slate-500 space-y-1">
          <p>
            <strong>Created At:</strong>{" "}
            {product.createdAt ? (
              new Date(product.createdAt).toLocaleString()
            ) : (
              <Muted>—</Muted>
            )}
          </p>
          <p>
            <strong>Updated At:</strong>{" "}
            {product.updatedAt ? (
              new Date(product.updatedAt).toLocaleString()
            ) : (
              <Muted>—</Muted>
            )}
          </p>
        </div>
      </Card>

      {/* Action Buttons */}
      <div className="flex gap-4">
        <a
          href="/products"
          className="px-4 py-2 rounded bg-slate-100 text-slate-700 hover:bg-slate-200"
        >
          Back to Product List
        </a>
        <a
          href={`/products/${id}/edit`}
          className="px-4 py-2 rounded bg-[#fabb20] text-white hover:bg-[#d19a00] shadow"
        >
          {t("editProduct")}
        </a>
        <button
          type="button"
          onClick={() => void handleSoftDelete()}
          className="px-4 py-2 rounded bg-red-100 text-red-700 hover:bg-red-200"
        >
          Delete Product
        </button>
      </div>
    </div>
  );
}
