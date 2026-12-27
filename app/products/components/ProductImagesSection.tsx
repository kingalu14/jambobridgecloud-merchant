"use client";

import { useRef, useState } from "react";

interface ProductImagesSectionProps {
  images: { id: string; url: string }[];
  isUploadingMedia: boolean;
  handleMediaUpload: (files: File[]) => void;
  handleRemove: (id: string) => void;
}

export function ProductImagesSection({
  images,
  isUploadingMedia,
  handleMediaUpload,
  handleRemove,
}: ProductImagesSectionProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const pick = (list: FileList | null) => {
    if (!list) return;
    const files = Array.from(list).filter((f) => f.type.startsWith("image/"));
    if (files.length) handleMediaUpload(files);
  };

  return (
    <section>
      <h2 className="text-xl font-semibold text-gray-900">Product Images</h2>
      <p className="text-sm text-gray-500 mb-4">
        Images upload immediately and are attached to your draft product.
      </p>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          pick(e.dataTransfer.files);
        }}
        className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-8 text-center ${
          dragging ? "border-blue-500 bg-blue-50" : "border-gray-300"
        }`}
      >
        <p className="text-gray-700">Drag & drop images here, or</p>
        <button
          type="button"
          disabled={isUploadingMedia}
          onClick={() => inputRef.current?.click()}
          className="mt-2 px-4 py-2 bg-blue-600 text-white rounded-lg disabled:opacity-50"
        >
          {isUploadingMedia ? "Uploading..." : "Browse files"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(e) => {
            pick(e.target.files);
            e.target.value = "";
          }}
        />
      </div>

      {images.length > 0 ? (
        <div className="flex flex-wrap gap-3 mt-5">
          {images.map((img) => (
            <div key={img.id} className="relative group">
              <img
                src={img.url}
                alt="Product"
                className="w-[230px] h-[143px] shrink-0 object-cover rounded-lg border"
              />
              <button
                type="button"
                onClick={() => handleRemove(img.id)}
                className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-6 h-6 text-xs opacity-0 group-hover:opacity-100"
                aria-label="Remove image"
              >
                ×
              </button>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm text-gray-500 mt-4">No images uploaded yet.</p>
      )}
    </section>
  );
}
