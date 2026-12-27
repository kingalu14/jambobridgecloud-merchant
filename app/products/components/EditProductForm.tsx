"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { normalizeProductData } from "../../../utils/product";
import { ProductInfoSection } from "./ProductInfoSection";
import { ProductImagesSection } from "./ProductImagesSection";
import {
  PricingInventorySection,
  type ProductPriceTier,
} from "./PricingInventorySection";
import { SEOVisibilitySection } from "./SEOVisibilitySection";
import { VariantsSection } from "../../components/Variants/VariantsSection";
import { updateProduct } from "../../api/proxy/product";
import { fetchStores, createStore, Store } from "../../api/proxy/store";
import { fetchBrands, createBrand } from "../../api/proxy/brand";
import { fetchCategories, createCategory } from "../../api/proxy/category";
import {
  fetchSubCategories,
  createSubCategory,
} from "../../api/proxy/subcategory";
import Swal from "sweetalert2";
import {
  uploadMedia,
  getUploadedMediaUrl,
  deleteMedia,
} from "../../api/proxy/media";
import { getMissingPublishProfileFields } from "../companyProfileCompletion";

interface EditProductFormProps {
  product: any;
}

export default function EditProductForm({
  product,
}: EditProductFormProps): React.JSX.Element {
  const router = useRouter();
  const existingVariantIds = useRef<Set<string>>(new Set());
  // Store/brand/category/subcategory state
  const [stores, setStores] = useState<Store[]>([]);
  const [brands, setBrands] = useState<{ id: string; name: string }[]>([]);
  const [categories, setCategories] = useState<{ id: string; name: string }[]>(
    [],
  );
  const [subCategories, setSubCategories] = useState<
    { id: string; name: string }[]
  >([]);
  const [selectedStore, setSelectedStore] = useState("");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [selectedSubCategory, setSelectedSubCategory] = useState("");
  // State for all product fields
  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [type, setType] = useState("");
  const [description, setDescription] = useState("");
  const [basePrice, setBasePrice] = useState<number | "">("");
  const [discountPrice, setDiscountPrice] = useState<number | "">("");
  const [currency, setCurrency] = useState("");
  const [taxRateId, setTaxRateId] = useState("");
  const [stockQuantity, setStockQuantity] = useState<number | "">("");
  const [minimumOrderQuantity, setMinimumOrderQuantity] = useState<number | "">(1);
  const [priceTiers, setPriceTiers] = useState<ProductPriceTier[]>([]);
  const [lowStock, setLowStock] = useState<number | "">("");
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [keywords, setKeywords] = useState("");
  const [visible, setVisible] = useState(true);
  const [status, setStatus] = useState<"DRAFT" | "PUBLISHED">("PUBLISHED");
  const [variants, setVariants] = useState<any[]>([]);
  const [media, setMedia] = useState<
    { id?: string; url: string; file?: File }[]
  >([]); // Product image previews
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  useEffect(() => {
    if (!product) return;
    const normalized = normalizeProductData(product);
    console.log("normalized", normalized);
    setName(normalized.name || "");
    setSku(normalized.sku || "");
    setType(normalized.type || "");
    setDescription(normalized.description || "");
    setBasePrice(normalized.basePrice ?? "");
    setDiscountPrice(normalized.discountPrice ?? "");
    setCurrency(normalized.currency || "");
    setTaxRateId(normalized.taxRateId ?? "");
    setStockQuantity(normalized.stockQuantity ?? "");
    setMinimumOrderQuantity(normalized.minimumOrderQuantity ?? 1);
    setPriceTiers(
      Array.isArray(normalized.priceTiers) ? normalized.priceTiers : [],
    );
    setLowStock(normalized.lowStock ?? "");
    setMetaTitle(normalized.metaTitle || "");
    setMetaDescription(normalized.metaDescription || "");
    setKeywords(normalized.keywords || "");
    setVisible(normalized.visible ?? true);
    setStatus(normalized.status === "DRAFT" ? "DRAFT" : "PUBLISHED");
    setMedia((normalized.media || []).filter((m: any) => m.type === "product"));
    existingVariantIds.current = new Set(
      (normalized.variants || []).map((v: any) => v.id),
    );
    setVariants(
      (normalized.variants || []).map((v: any) => {
        console.log("-----v before-----", v);
        console.log("-----product-----", product);
        if (v.images && v.images.length > 0) return v;
        // Fallback: check raw product media for variant association
        if (product.media && Array.isArray(product.media)) {
          const linked = product.media.filter(
            (m: any) =>
              m.variationId === v.id ||
              (m.variants &&
                Array.isArray(m.variants) &&
                m.variants.some((vm: any) => {
                  if (typeof vm === "string") return vm === v.id;
                  return (
                    (vm.variantId && vm.variantId === v.id) ||
                    vm.id === v.id ||
                    (vm.variant && vm.variant.id === v.id)
                  );
                })),
          );
          if (linked.length > 0) {
            return {
              ...v,
              images: linked.map((m: any) => ({
                id: m.id,
                url: m.url || getUploadedMediaUrl(m.path),
              })),
            };
          }
        }
        return v;
      }),
    );
    // Set store/brand/category/subcategory if present, else default to first option if available
    setSelectedStore(normalized.storeId || "");
    setSelectedBrand(normalized.brandId || "");
    setSelectedCategory(normalized.categoryId || "");
    setSelectedSubCategory(normalized.subCategoryId || "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
    console.log("product", product);
    console.log("variants----", variants);
  }, [product]);

  // Fetch dynamic options
  useEffect(() => {
    const loadStores = async () => {
      try {
        const stores = await fetchStores();
        setStores(stores);
      } catch {}
    };
    const loadBrands = async () => {
      try {
        const brands = await fetchBrands();
        setBrands(brands);
      } catch {}
    };
    const loadCategories = async () => {
      try {
        const categories = await fetchCategories();
        setCategories(categories);
      } catch {}
    };
    loadStores();
    loadBrands();
    loadCategories();
  }, []);

  // Fetch subcategories when category changes
  useEffect(() => {
    const loadSubCategories = async () => {
      try {
        const subcategories = await fetchSubCategories(selectedCategory);
        setSubCategories(subcategories);
      } catch {}
    };
    if (selectedCategory) {
      loadSubCategories();
    } else {
      setSubCategories([]);
    }
  }, [selectedCategory]);

  // Inline creation handlers (optional, for completeness)
  const handleSaveBrand = async (nameValue: string) => {
    const value = nameValue.trim();
    if (!value) return;
    try {
      const newBrand = await createBrand({ name: value });
      const brands = await fetchBrands();
      setBrands(brands);
      setSelectedBrand(newBrand.id);
    } catch {}
  };
  const handleSaveCategory = async (nameValue: string) => {
    const value = nameValue.trim();
    if (!value) return;
    try {
      const newCategory = await createCategory({ name: value });
      const categories = await fetchCategories();
      setCategories(categories);
      setSelectedCategory(newCategory.id);
      setSelectedSubCategory("");
      const subcategories = await fetchSubCategories(newCategory.id);
      setSubCategories(subcategories);
    } catch {}
  };
  const handleSaveSubCategory = async (
    nameValue: string,
    categoryId: string,
  ) => {
    const value = nameValue.trim();
    if (!value || !categoryId) return;
    try {
      const newSubCategory = await createSubCategory({
        name: value,
        categoryId,
      });
      const subcategories = await fetchSubCategories(categoryId);
      setSubCategories(subcategories);
      setSelectedSubCategory(newSubCategory.id);
    } catch {}
  };
  const handleSaveStore = async (nameValue: string) => {
    const value = nameValue.trim();
    if (!value) return;
    try {
      const newStore = await createStore({ name: value });
      const stores = await fetchStores();
      setStores(stores);
      setSelectedStore(newStore.id);
    } catch {}
  };

  // Images upload immediately because the product already exists
  const handleMediaUpload = async (files: File[]) => {
    if (!files || files.length === 0) return;
    setIsUploadingMedia(true);
    let failed = 0;
    let lastError = "";
    for (const file of files) {
      try {
        const uploaded = await uploadMedia(file, "product", {
          productId: product.id,
        });
        setMedia((prev) => [
          ...prev,
          { id: uploaded.id, url: getUploadedMediaUrl(uploaded.path) },
        ]);
      } catch (err) {
        failed++;
        lastError = (err as Error).message;
      }
    }
    setIsUploadingMedia(false);
    if (failed > 0) {
      Swal.fire(
        "Upload incomplete",
        `${failed} image(s) failed to upload: ${lastError}`,
        "warning",
      );
    }
  };

  const handleRemoveProductMedia = async (id: string) => {
    try {
      await deleteMedia(id);
      setMedia((prev) => prev.filter((m) => m.id !== id));
    } catch (error) {
      console.error("Failed to delete media", error);
    }
  };

  const handleUpdate = async (nextStatus: "DRAFT" | "PUBLISHED" = status) => {
    if (!name.trim() || !sku.trim()) {
      Swal.fire("Missing Field", "Name and SKU are required.", "warning");
      return;
    }
    const skus = variants.map((v) => String(v.sku || "").trim().toLowerCase());
    if (skus.some((s) => !s) || new Set(skus).size !== skus.length) {
      Swal.fire(
        "Check variations",
        "Every variation needs a unique SKU.",
        "warning",
      );
      return;
    }
    const variationSkus = new Set(skus);
    const hasUnassignedPriceTier =
      variants.length > 0 &&
      priceTiers.some(
        (tier) =>
          !tier.variationSku ||
          !variationSkus.has(tier.variationSku.trim().toLowerCase()),
      );
    if (hasUnassignedPriceTier) {
      await Swal.fire(
        "Assign volume pricing",
        "Each volume price tier must be assigned to an existing variation SKU. In Volume pricing, select the correct SKU for each tier or remove the tier before saving.",
        "warning",
      );
      return;
    }
    try {
      if (nextStatus === "PUBLISHED" && status === "DRAFT") {
        const missingProfileFields = await getMissingPublishProfileFields();
        if (missingProfileFields.length > 0) {
          await Swal.fire(
            "Complete your company profile",
            `Add ${missingProfileFields.join(", ")} before publishing products.`,
            "warning",
          );
          router.push("/company-profile");
          return;
        }
      }
      setIsUploadingMedia(true);
      // Upload new variant images if any
      const variantsWithImages = await Promise.all(
        variants.map(async (variant) => {
          const uploadedImages = [];
          for (const pf of variant.pendingFiles || []) {
            try {
              const m = await uploadMedia(pf.file, "variation", {
                productId: product.id,
              });
              uploadedImages.push({
                id: m.id,
                url: getUploadedMediaUrl(m.path),
              });
            } catch (err) {}
          }
          return {
            ...variant,
            images: [...(variant.images || []), ...uploadedImages],
            pendingFiles: [],
          };
        }),
      );
      const payload = {
        name,
        sku,
        type,
        description,
        storeId: selectedStore || undefined,
        brandId: selectedBrand || undefined,
        categoryId: selectedCategory || undefined,
        subCategoryId: selectedSubCategory || undefined,
        basePrice: basePrice === "" ? undefined : Number(basePrice),
        discountPrice:
          discountPrice === "" || Number(discountPrice) <= 0
            ? null
            : Number(discountPrice),
        ...(currency ? { currency } : {}),
        taxRateId: taxRateId || null,
        stockQuantity: stockQuantity === "" ? undefined : Number(stockQuantity),
        minimumOrderQuantity:
          minimumOrderQuantity === "" ? 1 : Number(minimumOrderQuantity),
        priceTiers,
        lowStock: lowStock === "" ? undefined : Number(lowStock),
        metaTitle,
        metaDescription,
        keywords,
        visible,
        status: nextStatus,
        // The API removes variants missing from this list, so existing
        // ones must keep their id; new (client-generated) ids are dropped.
        variants: variantsWithImages.map((v) => ({
          ...(existingVariantIds.current.has(v.id) ? { id: v.id } : {}),
          sku: v.sku,
          price: Number(v.price),
          stock: Number(v.stock),
          attributes: Array.isArray(v.attributes)
            ? v.attributes.filter(
                (a: { name: string; value: string }) => a.name && a.value,
              )
            : [],
          imageIds: (v.images || [])
            .map((img: { id?: string }) => img.id)
            .filter(Boolean),
        })),
      };
      // The update endpoint is keyed by product_uuid
      await updateProduct(product.product_uuid || product.id, payload);
      await Swal.fire({
        icon: "success",
        title: nextStatus === "PUBLISHED" && status === "DRAFT"
          ? "Product published"
          : "Product updated",
        timer: 1500,
        showConfirmButton: false,
      });
      router.push("/products");
    } catch (err) {
      console.error("Update failed", err);
      const message =
        typeof err === "object" && err !== null && "response" in err
          ? (
              err as {
                response?: { data?: { message?: string | string[] } };
              }
            ).response?.data?.message
          : undefined;
      const errorMessage = Array.isArray(message)
        ? message.join(", ")
        : message ||
          (err instanceof Error ? err.message : "Please try again.");
      await Swal.fire(
        nextStatus === "PUBLISHED" ? "Publish failed" : "Update failed",
        errorMessage.includes("Assign a JamboBridge default channel")
          ? `${errorMessage}. Open Stores, edit the selected store, and set its JamboBridge channel as the default.`
          : errorMessage,
        "error",
      );
    } finally {
      setIsUploadingMedia(false);
    }
  };

  return (
    <div className="space-y-6 pb-24">
      <ProductInfoSection
        selectedStore={selectedStore}
        setSelectedStore={setSelectedStore}
        selectedBrand={selectedBrand}
        setSelectedBrand={setSelectedBrand}
        selectedCategory={selectedCategory}
        setSelectedCategory={setSelectedCategory}
        selectedSubCategory={selectedSubCategory}
        setSelectedSubCategory={setSelectedSubCategory}
        stores={stores}
        setStores={setStores}
        brands={brands}
        setBrands={setBrands}
        categories={categories}
        setCategories={setCategories}
        subCategories={subCategories as any}
        setSubCategories={setSubCategories as any}
        isUploadingMedia={isUploadingMedia}
        name={name}
        setName={setName}
        sku={sku}
        setSku={setSku}
        type={type}
        setType={setType}
        description={description}
        setDescription={setDescription}
      />
      <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-6">
        <ProductImagesSection
          images={media.filter((m): m is { id: string; url: string } => !!m.id)}
          isUploadingMedia={isUploadingMedia}
          handleMediaUpload={handleMediaUpload}
          handleRemove={handleRemoveProductMedia}
        />
      </div>
      <PricingInventorySection
        currency={currency}
        setCurrency={setCurrency}
        basePrice={basePrice}
        setBasePrice={setBasePrice}
        discountPrice={discountPrice}
        setDiscountPrice={setDiscountPrice}
        stockQuantity={stockQuantity}
        setStockQuantity={setStockQuantity}
        minimumOrderQuantity={minimumOrderQuantity}
        setMinimumOrderQuantity={setMinimumOrderQuantity}
        priceTiers={priceTiers}
        setPriceTiers={setPriceTiers}
        variationSkus={variants
          .map((variant) => String(variant.sku ?? "").trim())
          .filter(Boolean)}
        lowStock={lowStock}
        setLowStock={setLowStock}
        taxRateId={taxRateId}
        setTaxRateId={setTaxRateId}
      />
      <VariantsSection
        variants={variants}
        setVariants={setVariants}
        isEditMode={true}
        productId={product.id}
      />
      <SEOVisibilitySection
        metaTitle={metaTitle}
        setMetaTitle={setMetaTitle}
        metaDescription={metaDescription}
        setMetaDescription={setMetaDescription}
        keywords={keywords}
        setKeywords={setKeywords}
        visible={visible}
        setVisible={setVisible}
      />
      <div className="fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur border-t px-6 py-3 flex justify-end gap-3 z-30">
        <button
          type="button"
          className="px-4 py-2 border rounded-lg"
          onClick={() => router.push("/products")}
          disabled={isUploadingMedia}
        >
          Cancel
        </button>
        <button
          type="button"
          className="px-5 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50"
          onClick={() => void handleUpdate()}
          disabled={isUploadingMedia}
        >
          {isUploadingMedia ? "Saving..." : "Save Changes"}
        </button>
        {status === "DRAFT" && (
          <button
            type="button"
            className="px-5 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50"
            onClick={() => void handleUpdate("PUBLISHED")}
            disabled={isUploadingMedia}
          >
            {isUploadingMedia ? "Publishing..." : "Publish"}
          </button>
        )}
      </div>
    </div>
  );
}
