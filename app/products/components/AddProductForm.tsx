"use client";

import React, { useState } from "react";
import Swal from "sweetalert2";
import { VariantsSection } from "../../components/Variants/VariantsSection";
import {
  addProduct,
  getProductRequestErrorMessage,
} from "../../api/proxy/product";
import { fetchStores, Store, createStore } from "../../api/proxy/store";

import { uploadMedia, getMediaUrl } from "../../api/proxy/media";
import { createVariantWithImage } from "../../api/proxy/variant-create";
import { useRouter } from "next/navigation";
import { ProductInfoSection } from "./ProductInfoSection";

import {
  PricingInventorySection,
  type ProductPriceTier,
} from "./PricingInventorySection";
import { SEOVisibilitySection } from "./SEOVisibilitySection";
import { Breadcrumbs } from "../../components/ReusableProductComponents";
import { MediaUploadSection } from "./MediaUploadSection";
import { getMissingPublishProfileFields } from "../companyProfileCompletion";

export default function AddProductForm(): React.JSX.Element {
  const router = useRouter();
  // Media state (multi-image)
  const [media, setMedia] = useState<string[]>([]); // Preview URLs
  const [mediaFiles, setMediaFiles] = useState<File[]>([]); // Files to upload
  const [uploadedMediaIds, setUploadedMediaIds] = useState<string[]>([]); // Uploaded media IDs
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);
  const [step, setStep] = useState(1);

  // Variant state
  const [variants, setVariants] = useState<any[]>([]); // Now expects attributes: [{name, value}]
  // Form state
  const [basePrice, setBasePrice] = useState<number | "">("");
  const [discountPrice, setDiscountPrice] = useState<number | "">("");
  const [currency, setCurrency] = useState("");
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

  // Handle main product image upload (multi-image)
  const handleMediaUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fileArr = Array.from(files);
    setMediaFiles((prev) => [...prev, ...fileArr]);
    // Generate previews for all new files
    fileArr.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setMedia((prev) => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });
  };

  // Save actions
  const isUUID = (v: string) =>
    /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/.test(
      v,
    );
  const collectFormData = () => ({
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
    basePrice: basePrice === "" ? 0 : Number(basePrice),
    discountPrice:
      discountPrice === "" || Number(discountPrice) <= 0
        ? null
        : Number(discountPrice),
    ...(currency ? { currency } : {}),
    taxRateId: taxRateId || null,
    metaTitle,
    metaDescription,
    keywords,
    visible,
    variants: variants.map((v) => {
      const { sku, price, stock, imageId, attributes } = v;
      return {
        sku,
        price: Number(price),
        stock: Number(stock),
        imageId,
        attributes: Array.isArray(attributes)
          ? attributes.filter(
              (a: { name: string; value: string }) => a.name && a.value,
            )
          : [],
      };
    }),
  });
  const saveDraft = async () => {
    if (!isUUID(selectedStore)) {
      Swal.fire(
        "Missing Field",
        "Please select a valid store before saving.",
        "warning",
      );
      return;
    }
    const data = { ...collectFormData(), status: "DRAFT" };
    console.log("Saving draft payload:", data);
    try {
      const result = await addProduct(data);
      Swal.fire({
        icon: "success",
        title: "Draft Saved",
        text: "Product draft saved successfully!",
        timer: 2000,
        showConfirmButton: false,
      });
      setStep(2);
    } catch (err) {
      Swal.fire({
        icon: "error",
        title: "Draft Save Failed",
        text: getProductRequestErrorMessage(err),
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
          let uploadedImages = [];
          if (variant.pendingFiles && variant.pendingFiles.length > 0) {
            for (const pf of variant.pendingFiles) {
              try {
                const media = await uploadMedia(pf.file, "variation", {});
                uploadedImages.push({
                  id: media.id,
                  url: getMediaUrl(media.id),
                });
              } catch (err) {}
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
        ...collectFormData(),
        status: "PUBLISHED",
        variants: variantsWithImages.map((v) => {
          const imageIds = v.images
            ? v.images.map((img: { id: string }) => img.id)
            : [];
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
            image: imageIds.length > 0 ? imageIds[0] : undefined,
            media: imageIds, // Fallback: send as 'media' in case 'imageIds' is stripped
          };
        }),
      };
      console.log("Publishing product payload:", productPayload);
      const result = await addProduct(productPayload);
      if (mediaFiles.length > 0 && result.id) {
        for (const file of mediaFiles) {
          await uploadMedia(file, "product", { productId: result.id });
        }
      }
      setVariants(variantsWithImages);
      setIsUploadingMedia(false);
      Swal.fire({
        icon: "success",
        title: "Success",
        text: "Product created successfully!",
        timer: 2000,
        showConfirmButton: false,
      });
      setStep(2);
    } catch (err) {
      setIsUploadingMedia(false);
      Swal.fire(
        "Publish failed",
        getProductRequestErrorMessage(err),
        "error",
      );
    }
  };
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

  return (
    <div className="px-6 py-8 max-w-6xl mx-auto">
      <div className="mb-6">
        <Breadcrumbs />
      </div>
      <section className="mb-6">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-semibold text-gray-800">
            Add New Product
          </h1>
          <div className="space-x-2">
            <button className="btn-secondary" onClick={saveDraft}>
              Save Draft
            </button>
            <button className="btn-primary" onClick={publish}>
              Publish
            </button>
            <BackToProductListButton />
          </div>
        </div>

        {/* Product Info Section - only pass expected props */}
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
          setBrands={setBrands}
          categories={categories}
          setCategories={setCategories}
          subCategories={subCategories}
          setSubCategories={setSubCategories}
          isUploadingMedia={isUploadingMedia}
        />
        {/* Product Images Upload (keep inline for now) */}

        <MediaUploadSection
          media={media}
          isUploadingMedia={isUploadingMedia}
          handleMediaUpload={handleMediaUpload}
        />
        {/* Pricing & Inventory Section */}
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
        {/* Variants Section */}
        <VariantsSection variants={variants} setVariants={setVariants} />
        {/* SEO & Visibility Section */}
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
      </section>
      <div className="footer-actions">
        <button className="text-sm text-gray-500 underline">Cancel</button>
        <button className="btn-secondary cursor-pointer" onClick={saveDraft}>
          Save Draft
        </button>
        <button className="btn-primary cursor-pointer" onClick={publish}>
          Save & Publish
        </button>
      </div>
    </div>
  );
}
