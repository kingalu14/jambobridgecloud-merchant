import React, { useState } from "react";
import Swal from "sweetalert2";
import { useDropzone } from "react-dropzone";

// --- Types ---
export type ProductFormValues = ProductData;

type ProductData = {
  name?: string;
  sku?: string;
  stores?: any[];
  brands?: any[];
  categories?: any[];
  categoryId?: string;
  subCategoryId?: string;
  subCategories?: any[];
  description?: string;
  variants?: any[];
  media?: any[];
  basePrice?: number | string;
  discountPrice?: number | string;
  stockQuantity?: number | string;
  lowStock?: number | string;
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string;
  visible?: boolean;
};

interface ProductWizardProps {
  initialValues?: ProductData;
  onSubmit: (data: ProductData) => void;
  loading?: boolean;
}

// --- Main Product Wizard ---
export function ProductWizard({
  initialValues = {},
  onSubmit,
  loading,
}: ProductWizardProps) {
  const [step, setStep] = useState<number>(0);
  const [productData, setProductData] = useState<ProductData>(initialValues);

  const nextStep = (data: Partial<ProductData>) => {
    setProductData((prev) => ({ ...prev, ...data }));
    setStep(step + 1);
  };

  const handleFinalSubmit = async () => {
    if (!productData.name || !productData.sku) {
      Swal.fire("Missing Field", "Name and SKU are required.", "warning");
      return;
    }
    await onSubmit(productData);
  };

  return (
    <div className="px-6 py-8 max-w-6xl mx-auto">
      {step === 0 && (
        <ProductDetailsForm
          initialValues={productData}
          stores={productData.stores || []}
          brands={productData.brands || []}
          categories={productData.categories || []}
          onNext={nextStep}
        />
      )}
      {step === 1 && (
        <>
          <SubCategorySelector
            selectedCategory={productData.categoryId || ""}
            selectedSubCategory={productData.subCategoryId || ""}
            subCategories={productData.subCategories || []}
            setSelectedSubCategory={(id: string) =>
              setProductData((prev) => ({ ...prev, subCategoryId: id }))
            }
            setShowSubCategoryModal={() => {}}
          />
          <DescriptionForm
            description={productData.description || ""}
            setDescription={(val: string) =>
              setProductData((prev) => ({ ...prev, description: val }))
            }
          />
          <div className="mt-6 flex justify-end">
            <button
              className="btn-primary cursor-pointer"
              onClick={() => nextStep({})}
            >
              Save & Continue
            </button>
          </div>
        </>
      )}
      {step === 2 && (
        <VariantForm
          variants={productData.variants || []}
          setVariants={(value) =>
            setProductData((prev) => ({
              ...prev,
              variants:
                typeof value === "function"
                  ? value(prev.variants || [])
                  : value,
            }))
          }
          onNext={nextStep}
        />
      )}
      {step === 3 && (
        <MediaUpload
          media={productData.media || []}
          setMedia={(value) =>
            setProductData((prev) => ({
              ...prev,
              media:
                typeof value === "function" ? value(prev.media || []) : value,
            }))
          }
          isUploadingMedia={false}
        />
      )}
      {step === 4 && (
        <PricingInventoryForm
          basePrice={productData.basePrice || ""}
          setBasePrice={(val: number | string) =>
            setProductData((prev) => ({ ...prev, basePrice: val }))
          }
          discountPrice={productData.discountPrice || ""}
          setDiscountPrice={(val: number | string) =>
            setProductData((prev) => ({ ...prev, discountPrice: val }))
          }
          stockQuantity={productData.stockQuantity || ""}
          setStockQuantity={(val: number | string) =>
            setProductData((prev) => ({ ...prev, stockQuantity: val }))
          }
          lowStock={productData.lowStock || ""}
          setLowStock={(val: number | string) =>
            setProductData((prev) => ({ ...prev, lowStock: val }))
          }
        />
      )}
      {step === 5 && (
        <SeoVisibilityForm
          metaTitle={productData.metaTitle || ""}
          setMetaTitle={(val: string) =>
            setProductData((prev) => ({ ...prev, metaTitle: val }))
          }
          metaDescription={productData.metaDescription || ""}
          setMetaDescription={(val: string) =>
            setProductData((prev) => ({ ...prev, metaDescription: val }))
          }
          keywords={productData.keywords || ""}
          setKeywords={(val: string) =>
            setProductData((prev) => ({ ...prev, keywords: val }))
          }
          visible={productData.visible ?? true}
          setVisible={(val: boolean) =>
            setProductData((prev) => ({ ...prev, visible: val }))
          }
          onNext={nextStep}
        />
      )}
      {step === 6 && (
        <ReviewPublish
          product={{
            name: productData.name || "",
            sku: productData.sku || "",
            basePrice: productData.basePrice || 0,
            description: productData.description || "",
            media: productData.media || [],
            ...productData,
          }}
          onSubmit={handleFinalSubmit}
          loading={!!loading}
          submitLabel="Publish"
        />
      )}
    </div>
  );
}

// --- ProductDetailsForm stub ---
function ProductDetailsForm({
  initialValues,
  stores,
  brands,
  categories,
  onNext,
}: any) {
  return (
    <div>
      <h2>Product Details</h2>
      <button onClick={() => onNext({})}>Continue</button>
    </div>
  );
}

// --- VariantsSection stub ---
interface VariantsSectionProps {
  variants: any[];
  setVariants: (v: any[]) => void;
}
const VariantsSection: React.FC<VariantsSectionProps> = ({
  variants,
  setVariants,
}) => {
  return <div>Variants section (stub)</div>;
};

type SubCategory = {
  id: string;
  name: string;
  categoryId: string;
};
type SubCategorySelectorProps = {
  selectedCategory: string;
  selectedSubCategory: string;
  subCategories: SubCategory[];
  setSelectedSubCategory: (id: string) => void;
  setShowSubCategoryModal: (show: boolean) => void;
};

export function SubCategorySelector({
  selectedCategory,
  selectedSubCategory,
  subCategories,
  setSelectedSubCategory,
  setShowSubCategoryModal,
}: SubCategorySelectorProps) {
  return (
    <div>
      <label htmlFor="subCategory" className="form-label">
        Subcategory
      </label>
      <select
        id="subCategory"
        name="subCategory"
        className="form-select"
        value={selectedSubCategory}
        onChange={(e) => {
          const v = e.target.value;
          if (v === "add-new") {
            setShowSubCategoryModal(true);
          } else {
            setSelectedSubCategory(v);
          }
        }}
        disabled={!selectedCategory}
      >
        <option value="">
          {selectedCategory ? "Select subcategory" : "Select category first"}
        </option>
        {subCategories
          .filter((sc: SubCategory) => sc.categoryId === selectedCategory)
          .map((sc: SubCategory) => (
            <option key={sc.id} value={sc.id}>
              {sc.name}
            </option>
          ))}
        {selectedCategory && (
          <option value="add-new">+ Add New Subcategory</option>
        )}
      </select>
    </div>
  );
}

type DescriptionFormProps = {
  description: string;
  setDescription: (desc: string) => void;
};

export function DescriptionForm({
  description,
  setDescription,
}: DescriptionFormProps) {
  return (
    <div className="mt-4">
      <label htmlFor="description" className="form-label">
        Description
      </label>
      <textarea
        id="description"
        name="description"
        rows={4}
        className="form-textarea"
        placeholder="Write a clear, detailed product description..."
        value={description}
        onChange={(e) => setDescription(e.target.value)}
      />
    </div>
  );
}

type MediaItem = {
  id?: string;
  url: string;
  file?: File;
};

type MediaUploadProps = {
  media: MediaItem[];
  setMedia: React.Dispatch<React.SetStateAction<MediaItem[]>>;
  isUploadingMedia: boolean;
};

export function MediaUpload({
  media,
  setMedia,
  isUploadingMedia,
}: MediaUploadProps) {
  const { getRootProps, getInputProps } = useDropzone({
    accept: { "image/*": [] },
    onDrop: (files: File[]) => {
      const previews = files.map((file) => ({
        url: URL.createObjectURL(file),
        file,
      }));
      setMedia((prev) => [...prev, ...previews]);
    },
  });

  return (
    <section className="card">
      <h2 className="section-title">Media Upload</h2>
      <div
        className="upload-zone flex flex-col items-center"
        aria-label="Upload product image"
      >
        {media.length > 0 && (
          <div className="flex flex-wrap gap-2 mb-2">
            {media.map((item, idx) => (
              <div key={item.id || idx} className="relative group">
                <img
                  src={item.url}
                  alt={`Product preview ${idx + 1}`}
                  className="w-32 h-32 object-cover rounded"
                />
                <button
                  type="button"
                  className="absolute top-1 right-1 bg-white bg-opacity-80 rounded-full p-1 text-red-600 hover:bg-opacity-100 shadow group-hover:visible invisible"
                  title="Remove image"
                  onClick={() => setMedia(media.filter((_, i) => i !== idx))}
                >
                  <span className="sr-only">Remove</span>
                  &#10005;
                </button>
              </div>
            ))}
          </div>
        )}
        {isUploadingMedia && (
          <p className="text-sm text-blue-600 mb-2">Uploading...</p>
        )}
        <div {...getRootProps({ className: "dropzone" })}>
          <input {...getInputProps()} />
          <p>Drag & drop files here, or click to select</p>
        </div>
        <p className="text-sm text-gray-500 mt-2">
          Images will be uploaded after product creation. You can select
          multiple images.
        </p>
      </div>
    </section>
  );
}

type PricingInventoryFormProps = {
  basePrice: number | string;
  setBasePrice: (value: number | string) => void;
  discountPrice: number | string;
  setDiscountPrice: (value: number | string) => void;
  stockQuantity: number | string;
  setStockQuantity: (value: number | string) => void;
  lowStock: number | string;
  setLowStock: (value: number | string) => void;
};

export function PricingInventoryForm({
  basePrice,
  setBasePrice,
  discountPrice,
  setDiscountPrice,
  stockQuantity,
  setStockQuantity,
  lowStock,
  setLowStock,
}: PricingInventoryFormProps) {
  return (
    <section className="card">
      <h2 className="section-title">Pricing & Inventory</h2>
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label htmlFor="basePrice" className="form-label">
            Base Price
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
            Discount Price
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
    </section>
  );
}

type Variant = {
  id?: string;
  name?: string;
  [key: string]: any;
};
type VariantFormProps = {
  variants: Variant[];
  setVariants: React.Dispatch<React.SetStateAction<Variant[]>>;
  onNext: (data: { variants: Variant[] }) => void;
};

export function VariantForm({
  variants,
  setVariants,
  onNext,
}: VariantFormProps) {
  return (
    <section className="card">
      <h2 className="section-title">Variants</h2>
      <VariantsSection variants={variants} setVariants={setVariants} />
      <div className="mt-6 flex justify-end">
        <button
          className="btn-primary cursor-pointer"
          onClick={() => onNext({ variants })}
        >
          Save & Continue
        </button>
      </div>
    </section>
  );
}

type SeoVisibilityFormProps = {
  metaTitle: string;
  setMetaTitle: (value: string) => void;
  metaDescription: string;
  setMetaDescription: (value: string) => void;
  keywords: string;
  setKeywords: (value: string) => void;
  visible: boolean;
  setVisible: (value: boolean) => void;
  onNext: (data: {
    metaTitle: string;
    metaDescription: string;
    keywords: string;
    visible: boolean;
  }) => void;
};

export function SeoVisibilityForm({
  metaTitle,
  setMetaTitle,
  metaDescription,
  setMetaDescription,
  keywords,
  setKeywords,
  visible,
  setVisible,
  onNext,
}: SeoVisibilityFormProps) {
  return (
    <section className="card">
      <h2 className="section-title">SEO & Visibility</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="metaTitle" className="form-label">
            Meta Title
          </label>
          <input
            id="metaTitle"
            name="metaTitle"
            type="text"
            className="form-input"
            value={metaTitle}
            onChange={(e) => setMetaTitle(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="metaDescription" className="form-label">
            Meta Description
          </label>
          <input
            id="metaDescription"
            name="metaDescription"
            type="text"
            className="form-input"
            value={metaDescription}
            onChange={(e) => setMetaDescription(e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="keywords" className="form-label">
            Keywords
          </label>
          <input
            id="keywords"
            name="keywords"
            type="text"
            className="form-input"
            value={keywords}
            onChange={(e) => setKeywords(e.target.value)}
          />
        </div>
        <div className="flex items-center space-x-2">
          <label htmlFor="visible" className="form-label">
            Visible
          </label>
          <input
            id="visible"
            name="visible"
            type="checkbox"
            aria-label="Visible on storefront"
            checked={visible}
            onChange={(e) => setVisible(e.target.checked)}
          />
        </div>
      </div>
      <div className="mt-6 flex justify-end">
        <button
          className="btn-primary cursor-pointer"
          onClick={() =>
            onNext({ metaTitle, metaDescription, keywords, visible })
          }
        >
          Save & Continue
        </button>
      </div>
    </section>
  );
}

type Product = {
  name: string;
  sku: string;
  basePrice: number | string;
  description: string;
  media?: MediaItem[];
  [key: string]: any;
};
type ReviewPublishProps = {
  product: Product;
  onSubmit: () => void;
  loading: boolean;
  submitLabel: string;
};

export function ReviewPublish({
  product,
  onSubmit,
  loading,
  submitLabel,
}: ReviewPublishProps) {
  return (
    <section className="card">
      <h2 className="section-title">Review & Publish</h2>
      <ProductSummary product={product} />
      <MediaGallery media={product.media} />
      <div className="footer-actions mt-6 flex justify-end space-x-4">
        <button className="btn-secondary cursor-pointer">Save Draft</button>
        <button
          className="btn-primary cursor-pointer"
          onClick={onSubmit}
          disabled={loading}
        >
          {submitLabel}
        </button>
      </div>
    </section>
  );
}
function ProductSummary({ product }: { product: Product }) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-semibold">Name</h3>
        <p>{product.name}</p>
      </div>
      <div>
        <h3 className="font-semibold">SKU</h3>
        <p>{product.sku}</p>
      </div>
      <div>
        <h3 className="font-semibold">Price</h3>
        <p>{product.basePrice}</p>
      </div>
      <div>
        <h3 className="font-semibold">Description</h3>
        <p>{product.description}</p>
      </div>
      {product.media && product.media.length > 0 && (
        <div>
          <h3 className="font-semibold">Media</h3>
          <div className="flex gap-2">
            {product.media.map((m, idx) => (
              <img
                key={idx}
                src={m.url}
                alt={`Preview ${idx + 1}`}
                className="w-24 h-24 object-cover rounded"
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MediaGallery({ media }: { media?: MediaItem[] }) {
  if (!media || media.length === 0) {
    return <p className="text-gray-500">No media uploaded.</p>;
  }

  return (
    <div className="flex flex-wrap gap-2">
      {media.map((item, idx) => (
        <div key={item.id || idx} className="relative">
          <img
            src={item.url}
            alt={`Product media ${idx + 1}`}
            className="w-32 h-32 object-cover rounded"
          />
        </div>
      ))}
    </div>
  );
}
