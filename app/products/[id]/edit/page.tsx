"use client";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import EditProductForm from "../../components/EditProductForm";
import { fetchProductById } from "../../../api/proxy/product";
import { normalizeProductData } from "../../../../utils/product";
import { Breadcrumbs } from "../../../components/ReusableProductComponents";
import { useLanguage } from "../../../i18n/LanguageProvider";

export default function EditProductPage() {
  const { t } = useLanguage();
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [product, setProduct] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadProduct() {
      if (!id) return;
      setLoading(true);
      setError(null);
      try {
        // fetchProductById returns the axios response; the product is its body
        const res = await fetchProductById(id);
        const data = res?.data;
        setProduct(data ? normalizeProductData(data) : null);
      } catch (err: any) {
        setError(err?.message || "Failed to fetch product");
      } finally {
        setLoading(false);
      }
    }
    loadProduct();
  }, [id]);

  return (
    <div className="px-6 py-8 max-w-6xl mx-auto">
      <div className="mb-2 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{t("editProduct")}</h1>
          <p className="text-sm text-gray-500 mt-1">
            {product?.name
              ? `${product.name} · ${product.sku ?? ""}`
              : t("editProductDescription")}
          </p>
        </div>
        <button
          type="button"
          onClick={() => router.push("/products")}
          className="text-sm text-gray-500 hover:text-gray-700 underline"
        >
          {t("backToProductList")}
        </button>
      </div>
      <div className="mb-6">
        <Breadcrumbs />
      </div>
      {loading ? (
        <div className="space-y-4 animate-pulse">
          <div className="h-48 bg-gray-100 rounded-xl" />
          <div className="h-32 bg-gray-100 rounded-xl" />
          <div className="h-32 bg-gray-100 rounded-xl" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-700">
          {error}
        </div>
      ) : product ? (
        <EditProductForm key={product.id} product={product} />
      ) : (
        <div className="text-slate-500">Product not found.</div>
      )}
    </div>
  );
}
