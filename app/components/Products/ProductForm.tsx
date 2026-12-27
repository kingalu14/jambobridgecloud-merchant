"use client";
import React from "react";

import { useRef, useState } from "react";
import { VariantsSection, Variant } from "../Variants/VariantsSection";

export default function AddProductPage() {
  // State for product image
  const [productImage, setProductImage] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State for variants
  const [variants, setVariants] = useState<Variant[]>([]);

  // Handle image upload
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setProductImage(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  // Open file input
  const openFileInput = () => {
    fileInputRef.current?.click();
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    // Your API call logic here
    // The browser will prevent submission if required fields are missing
  };

  return (
    <form onSubmit={handleSubmit}>
      <div className="px-6 py-8 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-semibold text-gray-800">
            Add New Product
          </h1>
          <div className="space-x-2">
            <button className="btn-secondary">Save Draft</button>
            <button className="btn-primary">Publish</button>
            <button className="text-sm text-gray-500 underline">
              Back to Catalog
            </button>
          </div>
        </div>

        {/* Product Information */}
        <section className="card">
          <h2 className="section-title">Product Information</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="form-label">
                Product Name
              </label>
              <input
                id="name"
                name="name"
                type="text"
                placeholder="e.g. Organic Coffee Beans"
                className="form-input"
                required
              />
            </div>
            <div>
              <label htmlFor="sku" className="form-label">
                SKU
              </label>
              <input
                id="sku"
                name="sku"
                type="text"
                placeholder="e.g. SKU-12345"
                className="form-input"
                required
              />
            </div>
            <div>
              <label htmlFor="type" className="form-label">
                Type
              </label>
              <select id="type" name="type" className="form-select" required>
                <option value="">Select type</option>
                <option value="physical">Physical</option>
                <option value="digital">Digital</option>
                <option value="service">Service</option>
              </select>
            </div>
            <div>
              <label htmlFor="brand" className="form-label">
                Brand
              </label>
              <select id="brand" name="brand" className="form-select">
                <option value="">Select brand</option>
                {/* Populate dynamically */}
              </select>
            </div>
            <div>
              <label htmlFor="category" className="form-label">
                Category
              </label>
              <select id="category" name="category" className="form-select">
                <option value="">Select category</option>
                {/* Populate dynamically */}
              </select>
            </div>
            <div>
              <label htmlFor="subCategory" className="form-label">
                Subcategory
              </label>
              <select
                id="subCategory"
                name="subCategory"
                className="form-select"
              >
                <option value="">Select subcategory</option>
                {/* Filter based on category */}
              </select>
            </div>
          </div>
          <div className="mt-4">
            <label htmlFor="description" className="form-label">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              rows={4}
              placeholder="Write a clear, detailed product description..."
              className="form-textarea"
            />
          </div>
        </section>

        {/* Media Upload */}
        <section className="card">
          <h2 className="section-title">Media Upload</h2>
          <div className="upload-zone flex flex-col items-center gap-4">
            <span>Upload product image</span>
            <button
              type="button"
              className="btn-secondary mb-2"
              onClick={openFileInput}
            >
              Choose Image
            </button>
            <label htmlFor="productImageUpload" className="sr-only">
              Upload product image
            </label>
            <input
              id="productImageUpload"
              type="file"
              accept="image/*"
              ref={fileInputRef}
              className="hidden-file-input"
              onChange={handleImageChange}
              title="Upload product image"
              placeholder="Choose product image"
            />
            {/* Image preview */}
            {productImage && (
              <img
                src={productImage}
                alt="Product Preview"
                className="w-24 h-24 object-cover rounded border"
                onError={(e) => {
                  if (
                    !e.currentTarget.src.endsWith("/images/placeholder.png")
                  ) {
                    e.currentTarget.src = "/images/placeholder.png";
                  }
                }}
              />
            )}
          </div>
        </section>
        {/* Pricing & Inventory */}
        <section className="card">
          <h2 className="section-title">Pricing & Inventory</h2>
          <section>
            <div>
              <label htmlFor="sku" className="form-label">
                SKU
              </label>
              <input
                id="sku"
                name="sku"
                type="text"
                placeholder="e.g. SKU-12345"
                className="form-input"
              />
            </div>

            <div>
              <label htmlFor="type" className="form-label">
                Type
              </label>
              <select id="type" name="type" className="form-select" required>
                <option value="">Select type</option>
                <option value="physical">Physical</option>
                <option value="digital">Digital</option>
                <option value="service">Service</option>
              </select>
            </div>

            <div>
              <label htmlFor="brand" className="form-label">
                Brand
              </label>
              <select id="brand" name="brand" className="form-select">
                <option value="">Select brand</option>
                {/* Populate dynamically */}
              </select>
            </div>

            <div>
              <label htmlFor="category" className="form-label">
                Category
              </label>
              <select id="category" name="category" className="form-select">
                <option value="">Select category</option>
                {/* Populate dynamically */}
              </select>
            </div>

            <div>
              <label htmlFor="subCategory" className="form-label">
                Subcategory
              </label>
              <select
                id="subCategory"
                name="subCategory"
                className="form-select"
              >
                <option value="">Select subcategory</option>
                {/* Filter based on category */}
              </select>
            </div>
          </section>

          <div className="mt-4">
            <label htmlFor="description" className="form-label">
              Description
            </label>
            <textarea
              id="description"
              name="description"
              rows={4}
              placeholder="Write a clear, detailed product description..."
              className="form-textarea"
            />
          </div>
        </section>

        {/* Media Upload */}
        <section className="card">
          <h2 className="section-title">Media Upload</h2>
          <div className="upload-zone flex flex-col items-center gap-4">
            <span>Upload product image</span>
            {/* Image preview (mocked for now) */}
            <div className="flex gap-4">
              {/* Main image */}
              <div className="flex flex-col items-center">
                <span className="text-xs text-gray-500 mb-1">Main Image</span>
                <img
                  src={
                    "/mock/product-main.jpg" /* Replace with real image URL */
                  }
                  alt="Product"
                  className="w-24 h-24 object-cover rounded border"
                  onError={(e) => (e.currentTarget.src = "/placeholder.png")}
                />
              </div>
              {/* Thumbnail */}
              <div className="flex flex-col items-center">
                <span className="text-xs text-gray-500 mb-1">Thumbnail</span>
                <img
                  src={
                    "/mock/product-thumb.jpg" /* Replace with real thumb_path */
                  }
                  alt="Thumbnail"
                  className="w-16 h-16 object-cover rounded border"
                  onError={(e) => (e.currentTarget.src = "/placeholder.png")}
                />
              </div>
            </div>
          </div>
        </section>

        {/* Pricing & Inventory */}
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
                placeholder="e.g. 10000"
                className="form-input"
                required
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
                placeholder="e.g. 8000"
                className="form-input"
              />
            </div>
            <div>
              <label htmlFor="quantity" className="form-label">
                Stock Quantity
              </label>
              <input
                id="quantity"
                name="quantity"
                type="number"
                placeholder="e.g. 50"
                className="form-input"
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
                placeholder="e.g. 5"
                className="form-input"
              />
            </div>
          </div>
        </section>

        {/* Variants */}
        <section className="card">
          <h2 className="section-title">Variants</h2>
          <VariantsSection variants={variants} setVariants={setVariants} />
          <button
            type="button"
            className="btn-secondary mt-4"
            onClick={() =>
              setVariants([
                ...variants,
                {
                  id: crypto.randomUUID(),
                  sku: "",
                  price: 0,
                  stock: 0,
                  attributes: [], // ✅ required by type
                },
              ])
            }
          >
            + Add Variant
          </button>
        </section>

        {/* SEO & Visibility */}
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
              />
            </div>
            <div className="flex items-center space-x-2">
              <label htmlFor="visible" className="form-label">
                Visible
              </label>
              <input id="visible" name="visible" type="checkbox" />
            </div>
          </div>
        </section>

        {/* Footer Actions */}
        <div className="footer-actions">
          <button type="button" className="text-sm text-gray-500 underline">
            Cancel
          </button>
          <button type="button" className="btn-secondary">
            Save Draft
          </button>
          <button type="submit" className="btn-primary">
            Save & Publish
          </button>
        </div>
      </div>
    </form>
  );
}
