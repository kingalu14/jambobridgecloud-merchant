"use client";

import { useRef, useState, useEffect } from "react";
import {
  VariantsSection,
  Variant,
} from "../../components/Variants/VariantsSection";
import Swal from "sweetalert2";
import { useRouter } from "next/navigation";
import { StoreSelect } from "../components/StoreSelect";
import { BrandSelect } from "../components/BrandSelect";
import { CategorySelect } from "../components/CategorySelect";
import { SubcategorySelect } from "../components/SubcategorySelect";
import {
  PricingInventorySection,
  type ProductPriceTier,
} from "../components/PricingInventorySection";
import { SEOVisibilitySection } from "../components/SEOVisibilitySection";
import { Breadcrumbs } from "../../components/ReusableProductComponents";

import { fetchSubCategories } from "@/app/api/proxy/subcategory";
import { fetchStores, Store, createStore } from "../../api/proxy/store";
import { fetchBrands, createBrand } from "../../api/proxy/brand";
import { fetchCategories, createCategory } from "../../api/proxy/category";
import { ProductInfoSection } from "../components/ProductInfoSection";
import { ProductImagesSection } from "../components/ProductImagesSection";
import { getMissingPublishProfileFields } from "../companyProfileCompletion";
import { useLanguage } from "../../i18n/LanguageProvider";
import {
  addProduct,
  fetchProductById /*, updateProduct */,
  getProductRequestErrorMessage,
  updateProduct,
} from "@/app/api/proxy/product";
import {
  getUploadedMediaUrl,
  uploadMedia,
  deleteMedia,
} from "@/app/api/proxy/media";

const steps = ["Product Info", "Images", "Variations", "Review"];
const STEP_INFO = 0;
const STEP_IMAGES = 1;
const STEP_VARIANTS = 2;
const STEP_REVIEW = 3;

export default function ProductCreateStepper() {
  const router = useRouter();
  const { t } = useLanguage();
  const [currentStep, setCurrentStep] = useState(0);
  const [existingImages, setExistingImages] = useState<
    { id: string; url: string }[]
  >([]); // Already uploaded images
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  // Variant state
  const [variants, setVariants] = useState<any[]>([]); // Now expects attributes: [{name, value}]
  // Form state
  const [basePrice, setBasePrice] = useState<number | "">("");
  const [discountPrice, setDiscountPrice] = useState<number | "">("");
  const [productCurrency, setProductCurrency] = useState<string | undefined>();
  const [taxRateId, setTaxRateId] = useState("");
  const [stockQuantity, setStockQuantity] = useState<number | "">("");
  const [minimumOrderQuantity, setMinimumOrderQuantity] = useState<number | "">(1);
  const [priceTiers, setPriceTiers] = useState<ProductPriceTier[]>([]);
  const [name, setName] = useState<string>("");
  const [lowStock, setLowStock] = useState<number | "">("");
  const [metaTitle, setMetaTitle] = useState<string>("");
  const [metaDescription, setMetaDescription] = useState<string>("");
  const [keywords, setKeywords] = useState<string>("");
  const [visible, setVisible] = useState<boolean>(true);
  const [sku, setSku] = useState<string>("");
  const [type, setType] = useState<string>("");
  const [description, setDescription] = useState<string>("");

  // Lists
  const [stores, setStores] = useState<Store[]>([]);
  const [brands, setBrands] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [subCategories, setSubCategories] = useState<any[]>([]);

  // Selected values
  const [selectedBrand, setSelectedBrand] = useState<string>("");
  const [selectedCategory, setSelectedCategory] = useState<string>("");
  const [selectedSubCategory, setSelectedSubCategory] = useState<string>("");
  const [selectedStore, setSelectedStore] = useState<string>("");

  // Modals
  const [showBrandModal, setShowBrandModal] = useState<boolean>(false);
  const [showCategoryModal, setShowCategoryModal] = useState<boolean>(false);
  const [showSubCategoryModal, setShowSubCategoryModal] =
    useState<boolean>(false);
  const [showStoreModal, setShowStoreModal] = useState<boolean>(false);

  // A draft is only restorable when BOTH id and uuid are present; otherwise start clean.
  const readStoredDraft = () => {
    if (typeof window === "undefined") return { id: "", uuid: "" };
    const id =
      sessionStorage.getItem("draft_product_id") ||
      localStorage.getItem("draft_product_id") ||
      "";
    const uuid =
      sessionStorage.getItem("draft_product_uuid") ||
      localStorage.getItem("draft_product_uuid") ||
      "";
    if (!id || !uuid) {
      ["draft_product_id", "draft_product_uuid"].forEach((k) => {
        sessionStorage.removeItem(k);
        localStorage.removeItem(k);
      });
      return { id: "", uuid: "" };
    }
    return { id, uuid };
  };
  const [productId, setProductId] = useState<string>(
    () => readStoredDraft().id,
  );
  const [productUuid, setProductUuid] = useState<string>(
    () => readStoredDraft().uuid,
  );
  const [isSavingStep, setIsSavingStep] = useState(false);
  const [lastSavedProductInfo, setLastSavedProductInfo] = useState<any | null>(
    null,
  );
  const [isLoadingProduct, setIsLoadingProduct] = useState(false);

  // Persist productId (id) to storage
  useEffect(() => {
    if (productId) {
      console.log("💾 Saving productId:", productId);
      sessionStorage.setItem("draft_product_id", productId);
      localStorage.setItem("draft_product_id", productId);
    }
  }, [productId]);

  // Persist productUuid (product_uuid) to storage
  useEffect(() => {
    if (productUuid) {
      console.log("💾 Saving productUuid:", productUuid);
      sessionStorage.setItem("draft_product_uuid", productUuid);
      localStorage.setItem("draft_product_uuid", productUuid);
    }
  }, [productUuid]);

  // Load product data when productId exists
  useEffect(() => {
    const loadProduct = async () => {
      if (productId && !name) {
        try {
          setIsLoadingProduct(true);
          console.log("📥 Loading product by ID:", productId);
          const product = await fetchProductById(productId);
          console.log("✅ Product loaded:", product);

          if (product?.data) {
            const p = product.data;
            if (typeof p.currency === "string") setProductCurrency(p.currency);
            setName(p.name || "");
            setSku(p.sku || "");
            setType(p.type || "");
            setDescription(p.description || "");
            setSelectedStore(p.storeId || "");
            setSelectedBrand(p.brandId || "");
            setSelectedCategory(p.categoryId || "");
            setSelectedSubCategory(p.subCategoryId || "");
            setBasePrice(p.basePrice ?? "");
            setDiscountPrice(p.discountPrice ?? "");
            setTaxRateId(p.taxRateId ?? "");
            setStockQuantity(p.stockQuantity ?? "");
            setMinimumOrderQuantity(p.minimumOrderQuantity ?? 1);
            setPriceTiers(Array.isArray(p.priceTiers) ? p.priceTiers : []);
            setLowStock(p.lowStock ?? "");
            setMetaTitle(p.metaTitle || "");
            setMetaDescription(p.metaDescription || "");
            setKeywords(p.keywords || "");
            setVisible(p.visible ?? true);

            // Load existing media for the product
            if (p.media && Array.isArray(p.media)) {
              const fetchedImages = p.media.map(
                (m: { id: string; path?: string; url?: string }) => ({
                  id: m.id,
                  url: m.url || getUploadedMediaUrl(m.path || ""),
                }),
              );
              setExistingImages(fetchedImages);
              console.log("🖼️ Loaded existing images:", fetchedImages);
            }

            // Set productUuid from fetched data
            if (p.product_uuid) {
              console.log("✅ Setting productUuid from fetch:", p.product_uuid);
              setProductUuid(p.product_uuid);
            }

            setLastSavedProductInfo(collectProductInfoData());
          }
        } catch (err) {
          console.error("❌ Failed to load product:", err);
          // Stale draft (e.g. deleted product): start clean
          ["draft_product_id", "draft_product_uuid"].forEach((k) => {
            sessionStorage.removeItem(k);
            localStorage.removeItem(k);
          });
          setProductId("");
          setProductUuid("");
        } finally {
          setIsLoadingProduct(false);
        }
      }
    };

    loadProduct();
  }, [productId]);

  const areProductInfoEqual = (a: any, b: any) =>
    JSON.stringify(a) === JSON.stringify(b);

  // Images are uploaded on their own step, once the draft product exists.
  const handleMediaUpload = async (files: File[] | null) => {
    if (!files || files.length === 0) return;
    if (!productId) {
      Swal.fire(
        "Save product first",
        "Please complete the product info step before uploading images.",
        "warning",
      );
      return;
    }
    setIsUploadingMedia(true);
    let failed = 0;
    let lastError = "";
    for (const file of Array.from(files)) {
      try {
        const uploaded = await uploadMedia(file, "product", { productId });
        setExistingImages((prev) => [
          ...prev,
          { id: uploaded.id, url: getUploadedMediaUrl(uploaded.path) },
        ]);
      } catch (err) {
        failed++;
        lastError = (err as Error).message;
        console.error(`Failed to upload image ${file.name}:`, err);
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

  const handleRemoveMainImage = async (id: string) => {
    try {
      await deleteMedia(id);
      setExistingImages((prev) => prev.filter((img) => img.id !== id));
    } catch (error) {
      console.error("Failed to delete main product image", error);
    }
  };

  const validateVariants = () => {
    for (const [i, v] of variants.entries()) {
      if (!String(v.sku || "").trim()) {
        Swal.fire("Missing Field", `Variation #${i + 1} needs a SKU.`, "warning");
        return false;
      }
    }
    const skus = variants.map((v) => String(v.sku).trim().toLowerCase());
    if (new Set(skus).size !== skus.length) {
      Swal.fire("Duplicate SKU", "Variation SKUs must be unique.", "warning");
      return false;
    }
    return true;
  };

  const nextStep = async () => {
    if (currentStep === STEP_VARIANTS) {
      if (!validateVariants()) return;
    }
    if (currentStep === STEP_INFO) {
      if (!validateProductInfo()) return;
      if (!isUUID(selectedStore)) {
        Swal.fire(
          "Missing Field",
          "Please select a valid store before continuing.",
          "warning",
        );
        return;
      }

      setIsSavingStep(true);
      try {
        const currentInfo = collectProductInfoData();
        let currentProductId = productId;
        let currentProductUuid = productUuid;

        // Step 1: Save or Update Product Info to get an ID
        if (!currentProductUuid) {
          console.log("➕ Creating new product draft...");
          const payload = { ...currentInfo, status: "DRAFT" };
          const result = await addProduct(payload);

          if (result?.data?.id && result?.data?.product_uuid) {
            currentProductId = result.data.id;
            currentProductUuid = result.data.product_uuid;
            setProductId(currentProductId);
            setProductUuid(currentProductUuid);
            setLastSavedProductInfo(currentInfo);
            console.log("✅ Draft created with ID:", currentProductId);
          } else {
            throw new Error("Failed to create product draft or receive an ID.");
          }
        } else {
          if (!areProductInfoEqual(currentInfo, lastSavedProductInfo)) {
            console.log("🔄 Updating existing product draft...");
            await updateProduct(currentProductUuid, { ...currentInfo });
            setLastSavedProductInfo(currentInfo);
            console.log("✅ Draft updated.");
          } else {
            console.log("ℹ️ No changes to product info, skipping update.");
          }
        }

        // Proceed to the images step
        if (!currentProductId) {
          throw new Error("Product was not created. Please try again.");
        }
        setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
      } catch (err) {
        console.error("❌ Failed during 'Next' step operation:", err);
        Swal.fire({
          icon: "error",
          title: "Operation Failed",
          text: `An error occurred: ${(err as Error).message}`,
        });
      } finally {
        setIsSavingStep(false);
      }
    } else {
      setCurrentStep((prev) => Math.min(prev + 1, steps.length - 1));
    }
  };

  const clearDraft = () => {
    sessionStorage.removeItem("draft_product_id");
    localStorage.removeItem("draft_product_id");
    sessionStorage.removeItem("draft_product_uuid");
    localStorage.removeItem("draft_product_uuid");
    setProductId("");
    setProductUuid("");
  };

  const prevStep = () => setCurrentStep((prev) => Math.max(prev - 1, 0));

  function validateProductInfo() {
    if (!name.trim()) {
      Swal.fire("Missing Field", "Product Name is required.", "warning");
      return false;
    }
    if (!sku.trim()) {
      Swal.fire("Missing Field", "SKU is required.", "warning");
      return false;
    }
    if (!type.trim()) {
      Swal.fire("Missing Field", "Type is required.", "warning");
      return false;
    }
    return true;
  }

  // Save actions
  const isUUID = (v: string) =>
    /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(
      v,
    );

  const collectProductInfoData = () => ({
    storeId: (isUUID(selectedStore) ? selectedStore : undefined) as string,
    name,
    lowStock: lowStock === "" ? 0 : Number(lowStock),
    sku,
    stockQuantity: stockQuantity === "" ? 0 : Number(stockQuantity),
    minimumOrderQuantity:
      minimumOrderQuantity === "" ? 1 : Number(minimumOrderQuantity),
    priceTiers,
    type,
    brandId: isUUID(selectedBrand) ? selectedBrand : undefined,
    categoryId: isUUID(selectedCategory) ? selectedCategory : undefined,
    subCategoryId: isUUID(selectedSubCategory)
      ? selectedSubCategory
      : undefined,
    description,
    currency: productCurrency,
    basePrice: basePrice === "" ? 0 : Number(basePrice),
    discountPrice:
      discountPrice === "" || Number(discountPrice) <= 0
        ? null
        : Number(discountPrice),
    taxRateId: taxRateId || null,
    metaTitle,
    metaDescription,
    keywords,
    visible,
  });

  function BackToProductListButton() {
    const router = useRouter();
    return (
      <button
        className="text-sm text-gray-500 underline"
        type="button"
        onClick={() => router.push("/products")}
      >
        Back to product list
      </button>
    );
  }

  const saveDraft = async () => {
    if (!isUUID(selectedStore)) {
      Swal.fire(
        "Missing Field",
        "Please select a valid store before saving.",
        "warning",
      );
      return;
    }
    const data = { ...collectProductInfoData(), status: "DRAFT" };
    console.log("Saving draft payload:", data);
    try {
      if (productUuid) {
        await updateProduct(productUuid, data);
      } else {
        const result = await addProduct(data);
        if (result?.data?.id) {
          setProductId(result.data.id);
        }
        if (result?.data?.product_uuid) {
          setProductUuid(result.data.product_uuid);
        }
      }
      Swal.fire({
        icon: "success",
        title: "Draft Saved",
        text: "Product draft saved successfully!",
        timer: 2000,
        showConfirmButton: false,
      });
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Draft Save Failed",
        text: `Failed to save product draft: ${getProductRequestErrorMessage(err)}`,
      });
    }
  };

  const publish = async () => {
    if (!validateProductInfo()) return;
    if (!isUUID(selectedStore)) {
      alert("Store ID is not a valid UUID. Please select a valid store.");
      return;
    }
    try {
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
      setIsUploadingMedia(true);
      const variantsWithImages = await Promise.all(
        variants.map(async (variant) => {
          if (!variant.pendingFiles || variant.pendingFiles.length === 0) {
            return variant;
          }
          const uploadedImages = [];
          if (variant.pendingFiles && variant.pendingFiles.length > 0) {
            for (const pf of variant.pendingFiles) {
              try {
                const media = await uploadMedia(pf.file, "variation", {
                  productId,
                });
                uploadedImages.push({
                  id: media.id,
                  url: getUploadedMediaUrl(media.path),
                });
              } catch (err) {
                console.error(
                  `Failed to upload image for variant ${variant.sku}:`,
                  err,
                );
              }
            }
          }
          return {
            ...variant,
            images: [...(variant.images || []), ...uploadedImages],
            pendingFiles: [],
          };
        }),
      );

      const productPayload = {
        ...collectProductInfoData(),
        status: "PUBLISHED",
        variants: variantsWithImages.map((v) => {
          const imageIds = v.images?.map((img: { id: string }) => img.id) || [];
          return {
            sku: v.sku,
            price: Number(v.price),
            stock: Number(v.stock),
            attributes: Array.isArray(v.attributes)
              ? v.attributes.filter(
                  (a: { name: string; value: string }) => a.name && a.value,
                )
              : [],
            imageIds,
          };
        }),
      };

      let resultProductId: string;

      if (productUuid) {
        console.log("Publishing (update) product:", productPayload);
        await updateProduct(productUuid, productPayload);
        resultProductId = productId;
      } else {
        console.log("Publishing (create) product:", productPayload);
        const result = await addProduct(productPayload);
        if (!result?.data?.id) {
          throw new Error("Failed to create product or get back an ID.");
        }
        resultProductId = result.data.id;
        setProductId(result.data.id);
        if (result.data.product_uuid) setProductUuid(result.data.product_uuid);
      }

      setVariants(variantsWithImages);
      setIsUploadingMedia(false);
      await Swal.fire({
        icon: "success",
        title: "Success",
        text: "Product published successfully!",
        timer: 2000,
        showConfirmButton: false,
      });
      clearDraft();
      router.push("/products");
    } catch (err) {
      setIsUploadingMedia(false);
      console.error("Publish failed:", err);
      Swal.fire({
        icon: "error",
        title: "Publish Failed",
        text: `An error occurred while publishing the product: ${getProductRequestErrorMessage(err)}`,
      });
    }
  };

  return (
    <div className="px-6 py-8 max-w-6xl mx-auto">
      <div className="mb-2 flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">
            {t("addNewProduct")}
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            {t("completeEachStep")}
          </p>
        </div>
        <button
          type="button"
          className="text-sm text-gray-500 hover:text-gray-700 underline"
          onClick={() => router.push("/products")}
        >
          {t("backToProductList")}
        </button>
      </div>
      <div className="mb-6">
        <Breadcrumbs>{t("addNewProduct")}</Breadcrumbs>
      </div>
      <div className="max-w-6xl mx-auto p-6 bg-white rounded-xl shadow-sm border border-gray-100">
        {isLoadingProduct && (
          <p className="text-sm text-blue-600 mb-4">{t("loadingDraft")}</p>
        )}
        {/* Stepper Header */}
        <ol className="flex items-center mb-8">
          {steps.map((label, index) => {
            const done = index < currentStep;
            const active = index === currentStep;
            return (
              <li key={label} className="flex-1 flex items-center">
                <div className="flex items-center gap-2">
                  <span
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold ${
                      done
                        ? "bg-green-600 text-white"
                        : active
                          ? "bg-blue-600 text-white"
                          : "bg-gray-200 text-gray-500"
                    }`}
                  >
                    {done ? "✓" : index + 1}
                  </span>
                  <span
                    className={`text-sm ${
                      active ? "font-semibold text-gray-900" : "text-gray-500"
                    }`}
                  >
                    {label}
                  </span>
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`flex-1 h-px mx-3 ${
                      done ? "bg-green-600" : "bg-gray-200"
                    }`}
                  />
                )}
              </li>
            );
          })}
        </ol>

        {/* Step Content */}
        {currentStep === STEP_INFO && (
          <div>
            <div className="space-y-4">
              {/* Product Information */}
              <section id="ProductInformation">
                <ProductInfoSection
                  name={name}
                  setName={setName}
                  sku={sku}
                  setSku={setSku}
                  type={type}
                  setType={setType}
                  description={description}
                  setDescription={setDescription}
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
                  categories={categories}
                  subCategories={subCategories}
                  setBrands={setBrands}
                  setCategories={setCategories}
                  setSubCategories={setSubCategories}
                  isUploadingMedia={isUploadingMedia}
                />
              </section>

              <PricingInventorySection
                id="PricingAndInventory"
                basePrice={basePrice}
                currency={productCurrency}
                setCurrency={setProductCurrency}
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
            </div>
          </div>
        )}

        {currentStep === STEP_IMAGES && (
          <ProductImagesSection
            images={existingImages}
            isUploadingMedia={isUploadingMedia}
            handleMediaUpload={handleMediaUpload}
            handleRemove={handleRemoveMainImage}
          />
        )}

        {currentStep === STEP_VARIANTS && (
          <VariantsSection variants={variants} setVariants={setVariants} />
        )}

        {currentStep === STEP_REVIEW && (
          <div className="space-y-6">
            <h2 className="text-xl font-semibold text-gray-900">
              {t("reviewPublish")}
            </h2>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="border rounded-lg p-4">
                <h3 className="font-semibold mb-2">Product</h3>
                <dl className="text-sm space-y-1">
                  {[
                    ["Name", name],
                    ["SKU", sku],
                    ["Type", type],
                    ["Base price", basePrice],
                    ["Discount price", discountPrice],
                    ["Stock", stockQuantity],
                    ["Low-stock alert", lowStock],
                    ["Visible", visible ? "Yes" : "No"],
                  ].map(([k, v]) => (
                    <div key={String(k)} className="flex justify-between">
                      <dt className="text-gray-500">{k}</dt>
                      <dd className="text-gray-900">
                        {v === "" ? "—" : String(v)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
              <div className="border rounded-lg p-4">
                <h3 className="font-semibold mb-2">
                  Images ({existingImages.length})
                </h3>
                {existingImages.length === 0 ? (
                  <p className="text-sm text-gray-500">No images uploaded.</p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {existingImages.map((img) => (
                      <img
                        key={img.id}
                        src={img.url}
                        alt="Product"
                        className="w-16 h-16 object-cover rounded border"
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
            <div className="border rounded-lg p-4">
              <h3 className="font-semibold mb-2">
                Variations ({variants.length})
              </h3>
              {variants.length === 0 ? (
                <p className="text-sm text-gray-500">No variations.</p>
              ) : (
                <table className="w-full text-sm">
                  <thead>
                    <tr className="text-left text-gray-500">
                      <th className="py-1">SKU</th>
                      <th>Price</th>
                      <th>Stock</th>
                      <th>Attributes</th>
                      <th>Images</th>
                    </tr>
                  </thead>
                  <tbody>
                    {variants.map((v) => (
                      <tr key={v.id} className="border-t">
                        <td className="py-1">{v.sku}</td>
                        <td>{v.price}</td>
                        <td>{v.stock}</td>
                        <td>
                          {(v.attributes || [])
                            .filter((a: any) => a.name && a.value)
                            .map((a: any) => `${a.name}: ${a.value}`)
                            .join(", ") || "—"}
                        </td>
                        <td>
                          {(v.images?.length || 0) +
                            (v.pendingFiles?.length || 0)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={saveDraft}
                disabled={isUploadingMedia}
                className="px-5 py-2 border rounded-lg disabled:opacity-50"
              >
                Save Draft
              </button>
              <button
                type="button"
                onClick={publish}
                disabled={isUploadingMedia}
                className="bg-green-600 text-white px-6 py-2 rounded-lg disabled:opacity-50"
              >
                {isUploadingMedia ? "Publishing..." : "Publish Product"}
              </button>
            </div>
          </div>
        )}

        {/* Navigation Buttons */}
        <div className="flex justify-between mt-8 pt-4 border-t">
          <button
            type="button"
            onClick={prevStep}
            disabled={currentStep === 0 || isSavingStep}
            className="px-4 py-2 border rounded-lg disabled:opacity-50"
          >
            Back
          </button>
          <button
            type="button"
            onClick={nextStep}
            disabled={
              currentStep === steps.length - 1 ||
              isSavingStep ||
              isUploadingMedia
            }
            className="px-5 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50"
          >
            {isSavingStep ? "Saving..." : "Next"}
          </button>
        </div>
      </div>
    </div>
  );
}
