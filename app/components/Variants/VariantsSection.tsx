"use client";

import React, { useState } from "react";
import { deleteVariant } from "../../api/proxy/variant";
import {
  uploadMedia,
  getUploadedMediaUrl,
  deleteMedia,
} from "../../api/proxy/media";
import Swal from "sweetalert2";

export interface VariantAttribute {
  name: string;
  value: string;
}

export interface VariantImage {
  id: string; // media id
  url: string; // preview url
}

export interface VariantPendingFile {
  file: File;
  preview: string;
}

export interface Variant {
  id: string;
  sku: string;
  price: number;
  stock: number;
  images?: VariantImage[]; // Uploaded images
  pendingFiles?: VariantPendingFile[]; // Files to upload after product creation
  attributes: VariantAttribute[];
}

interface VariantsSectionProps {
  variants: Variant[];
  setVariants: React.Dispatch<React.SetStateAction<Variant[]>>;
  isEditMode?: boolean;
  productId?: string;
}

export function VariantsSection({
  variants,
  setVariants,
  isEditMode = false,
  productId,
}: VariantsSectionProps): React.JSX.Element {
  const addVariant = () => {
    console.log("variants", variants);
    setVariants([
      ...variants,
      { id: crypto.randomUUID(), sku: "", price: 0, stock: 0, attributes: [] },
    ]);
    console.log("variants", variants);
  };

  const updateVariant = (id: string, field: keyof Variant, value: any) => {
    setVariants(
      variants.map((v) => (v.id === id ? { ...v, [field]: value } : v)),
    );
  };

  // Attribute handlers
  const addAttribute = (variantId: string) => {
    setVariants(
      variants.map((v) =>
        v.id === variantId
          ? {
              ...v,
              attributes: [...(v.attributes || []), { name: "", value: "" }],
            }
          : v,
      ),
    );
  };

  const updateAttribute = (
    variantId: string,
    attrIdx: number,
    field: "name" | "value",
    value: string,
  ) => {
    setVariants(
      variants.map((v) => {
        if (v.id !== variantId) return v;
        const newAttrs = v.attributes.map((attr, idx) =>
          idx === attrIdx ? { ...attr, [field]: value } : attr,
        );
        return { ...v, attributes: newAttrs };
      }),
    );
  };

  const removeAttribute = (variantId: string, attrIdx: number) => {
    setVariants(
      variants.map((v) => {
        if (v.id !== variantId) return v;
        const newAttrs = v.attributes.filter((_, idx) => idx !== attrIdx);
        return { ...v, attributes: newAttrs };
      }),
    );
  };

  const removeVariant = async (id: string) => {
    const variant = variants.find((v) => v.id === id);
    // If in edit mode (variant has a DB id), delete from backend
    if (variant && variant.id && !variant.id.startsWith("temp-")) {
      try {
        await deleteVariant(variant.id);
      } catch (err) {
        // Optionally show error, but always remove from UI
      }
    }
    // Optionally: delete all images for this variant from media storage
    if (variant && Array.isArray(variant.images) && variant.images.length > 0) {
      try {
        const { deleteMedia } = await import("../../api/proxy/media");
        for (const img of variant.images) {
          await deleteMedia(img.id);
        }
      } catch (err) {
        // Optionally show error, but always remove from UI
      }
    }
    setVariants(variants.filter((v) => v.id !== id));
  };

  const handleImagesSelect = async (id: string, files: FileList | null) => {
    if (!files || files.length === 0) return;
    const fileArr = Array.from(files);

    if (isEditMode) {
      // Immediate upload for existing variants (or in edit mode)
      try {
        const uploadPromises = fileArr.map(async (file) => {
          try {
            // Try to link to variant immediately (works for existing variants)
            return await uploadMedia(file, "variation", {
              productId,
              variationId: id,
            });
          } catch (err) {
            // Fallback: upload without variationId (for new variants with temp IDs)
            return await uploadMedia(file, "variation", { productId });
          }
        });
        const results = await Promise.all(uploadPromises);

        setVariants((prev) =>
          prev.map((v) => {
            if (v.id !== id) return v;
            return {
              ...v,
              images: [
                ...(v.images || []),
                ...results.map((r) => ({
                  id: r.id,
                  url: getUploadedMediaUrl(r.path),
                })),
              ],
            };
          }),
        );
      } catch (error) {
        console.error("Failed to upload variant images", error);
        Swal.fire("Error", "Failed to upload variant images", "error");
      }
    } else {
      // Pending upload for add mode
      fileArr.forEach((file) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          setVariants((prev) =>
            prev.map((v) =>
              v.id === id
                ? {
                    ...v,
                    pendingFiles: [
                      ...(v.pendingFiles || []),
                      { file, preview: reader.result as string },
                    ],
                  }
                : v,
            ),
          );
        };
        reader.readAsDataURL(file);
      });
    }
  };

  const handleRemoveVariantImage = async (
    variantId: string,
    type: "existing" | "pending",
    index: number,
    mediaId?: string,
  ) => {
    if (type === "existing" && mediaId) {
      try {
        await deleteMedia(mediaId);
        setVariants((prev) =>
          prev.map((v) =>
            v.id === variantId
              ? {
                  ...v,
                  images: (v.images || []).filter((img) => img.id !== mediaId),
                }
              : v,
          ),
        );
      } catch (error) {
        console.error("Failed to delete variant image", error);
        Swal.fire("Error", "Failed to delete image", "error");
      }
    } else if (type === "pending") {
      setVariants((prev) =>
        prev.map((v) =>
          v.id === variantId
            ? {
                ...v,
                pendingFiles: (v.pendingFiles || []).filter(
                  (_, i) => i !== index,
                ),
              }
            : v,
        ),
      );
    }
  };

  return (
    <section className="card">
      <h2 className="section-title">Variants</h2>
      <table className="table">
        <thead>
          <tr>
            <th>SKU</th>
            <th>Price</th>
            <th>Stock</th>
            <th>Attributes</th>
            <th>Image</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {variants.map((variant) => (
            <tr key={variant.id}>
              <td>
                <input
                  type="text"
                  className="form-input"
                  value={variant.sku}
                  onChange={(e) =>
                    updateVariant(variant.id, "sku", e.target.value)
                  }
                  placeholder="SKU-12345-L"
                />
              </td>
              <td>
                <input
                  type="number"
                  className="form-input"
                  value={variant.price}
                  onChange={(e) =>
                    updateVariant(variant.id, "price", Number(e.target.value))
                  }
                  placeholder="10000"
                />
              </td>
              <td>
                <input
                  type="number"
                  className="form-input"
                  value={variant.stock}
                  onChange={(e) =>
                    updateVariant(variant.id, "stock", Number(e.target.value))
                  }
                  placeholder="50"
                />
              </td>
              <td>
                <div>
                  {variant.attributes && variant.attributes.length > 0 && (
                    <ul className="mb-2">
                      {variant.attributes.map((attr, idx) => (
                        <li key={idx} className="flex gap-2 mb-1">
                          <input
                            type="text"
                            className="form-input w-24"
                            placeholder="Name"
                            value={attr.name}
                            onChange={(e) =>
                              updateAttribute(
                                variant.id,
                                idx,
                                "name",
                                e.target.value,
                              )
                            }
                          />
                          <input
                            type="text"
                            className="form-input w-24"
                            placeholder="Value"
                            value={attr.value}
                            onChange={(e) =>
                              updateAttribute(
                                variant.id,
                                idx,
                                "value",
                                e.target.value,
                              )
                            }
                          />
                          <button
                            className="text-xs text-red-600"
                            onClick={() => removeAttribute(variant.id, idx)}
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                  <button
                    className="btn-xs btn-secondary"
                    onClick={() => addAttribute(variant.id)}
                  >
                    + Attribute
                  </button>
                </div>
              </td>
              <td>
                <div className="flex flex-col items-center">
                  <div className="flex gap-2 items-center flex-wrap">
                    {/* Show uploaded images */}
                    {variant.images &&
                      variant.images.length > 0 &&
                      variant.images.map((img, idx) => (
                        <div key={img.id} className="relative group">
                          <img
                            src={img.url}
                            alt="Variant preview"
                            className="w-16 h-16 object-cover rounded mb-2 border"
                            onError={(e) =>
                              (e.currentTarget.src = "/placeholder.png")
                            }
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleRemoveVariantImage(
                                variant.id,
                                "existing",
                                idx,
                                img.id,
                              )
                            }
                            className="absolute top-0 right-0 bg-red-500 text-white rounded-full w-4 h-4 text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            &times;
                          </button>
                        </div>
                      ))}
                    {/* Show previews for pending files */}
                    {variant.pendingFiles &&
                      variant.pendingFiles.length > 0 &&
                      variant.pendingFiles.map((pf, idx) => (
                        <div key={idx} className="relative group">
                          <img
                            src={pf.preview}
                            alt="Pending variant preview"
                            className="w-16 h-16 object-cover rounded mb-2 border opacity-60"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              handleRemoveVariantImage(
                                variant.id,
                                "pending",
                                idx,
                              )
                            }
                            className="absolute top-0 right-0 bg-red-500 text-white rounded-full w-4 h-4 text-xs flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                          >
                            &times;
                          </button>
                        </div>
                      ))}
                    {(!variant.images || variant.images.length === 0) &&
                      (!variant.pendingFiles ||
                        variant.pendingFiles.length === 0) && (
                        <span className="text-xs text-gray-400">No images</span>
                      )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    title="Upload variant images"
                    placeholder="Choose images"
                    multiple
                    onChange={(e) =>
                      handleImagesSelect(variant.id, e.target.files)
                    }
                  />
                </div>
              </td>
              <td>
                <button
                  className="text-sm text-red-600 underline"
                  onClick={() => removeVariant(variant.id)}
                >
                  Remove
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className="btn-secondary mt-4" onClick={addVariant}>
        + Add Variant
      </button>
    </section>
  );
}
