// utils/product.ts

import React from "react";
import { useRouter } from "next/dist/client/components/navigation";

/**
 * Normalize product data from API/database to the shape expected by forms/components.
 * Handles media, variants, and image URLs.
 */
export function normalizeProductData(data: any) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_API_URL || "";
  // Normalize media
  const media = Array.isArray(data.media)
    ? data.media.map((m: any) => {
        if (typeof m === "object" && m !== null && (m.url || m.path)) {
          let url = m.url || m.path;
          url = url.replace(/^\/+/g, "");
          if (!/^https?:\/\//.test(url)) url = `${baseUrl}/uploads/${url}`;
          return {
            id: m.id,
            url,
            variants: m.variants,
            type: m.type,
            variationId: m.variationId,
          };
        }
        if (typeof m === "string") {
          let url = m.replace(/^\/+/g, "");
          if (!/^https?:\/\//.test(url)) url = `${baseUrl}/uploads/${url}`;
          return { id: undefined, url };
        }
        return { id: undefined, url: "" };
      })
    : data.media &&
        typeof data.media === "object" &&
        (data.media.url || data.media.path)
      ? [
          {
            id: data.media.id,
            url: (() => {
              let url = data.media.url || data.media.path;
              url = url.replace(/^\/+/g, "");
              if (!/^https?:\/\//.test(url)) url = `${baseUrl}/uploads/${url}`;
              return url;
            })(),
          },
        ]
      : typeof data.media === "string"
        ? [
            {
              id: undefined,
              url: (() => {
                let url = data.media.replace(/^\/+/g, "");
                if (!/^https?:\/\//.test(url))
                  url = `${baseUrl}/uploads/${url}`;
                return url;
              })(),
            },
          ]
        : [];

  // Normalize variants and their images
  const variants = Array.isArray(data.variants)
    ? data.variants.map((variant: any) => {
        let images: { id?: string; url: string }[] = [];
        // Case 1: images array
        if (Array.isArray(variant.images) && variant.images.length > 0) {
          images = variant.images
            .map((img: any) => {
              if (img && typeof img === "object" && (img.url || img.path)) {
                let url = img.url || img.path;
                url = url.replace(/^\/+/g, "");
                if (!/^https?:\/\//.test(url))
                  url = `${baseUrl}/uploads/${url}`;
                return { id: img.id, url };
              }
              if (typeof img === "string") {
                let url = img.replace(/^\/+/g, "");
                if (!/^https?:\/\//.test(url))
                  url = `${baseUrl}/uploads/${url}`;
                return { id: undefined, url };
              }
              return { id: undefined, url: "" };
            })
            .filter((img: any) => img.url); // Remove empty
        }
        // Case 1.5: media array (fallback if images is missing)
        else if (Array.isArray(variant.media) && variant.media.length > 0) {
          images = variant.media
            .map((img: any) => {
              if (img && typeof img === "object" && (img.url || img.path)) {
                let url = img.url || img.path;
                url = url.replace(/^\/+/g, "");
                if (!/^https?:\/\//.test(url))
                  url = `${baseUrl}/uploads/${url}`;
                return { id: img.id, url };
              }
              return { id: undefined, url: "" };
            })
            .filter((img: any) => img.url);
        }
        // Case 2: single image object
        else if (
          variant.image &&
          typeof variant.image === "object" &&
          (variant.image.url || variant.image.path)
        ) {
          let url = variant.image.url || variant.image.path;
          url = url.replace(/^\/+/g, "");
          if (!/^https?:\/\//.test(url)) url = `${baseUrl}/uploads/${url}`;
          images = [{ id: variant.image.id, url }];
        }
        // Case 3: single image string
        else if (typeof variant.image === "string" && variant.image) {
          let url = variant.image.replace(/^\/+/g, "");
          if (!/^https?:\/\//.test(url)) url = `${baseUrl}/uploads/${url}`;
          images = [{ id: undefined, url }];
        }
        // Case 4: imageUrl field
        else if (variant.imageUrl) {
          images = [{ id: undefined, url: variant.imageUrl }];
        }
        // Case 5: legacy or backend returns just a string in images
        else if (typeof variant.images === "string" && variant.images) {
          let url = variant.images.replace(/^\/+/g, "");
          if (!/^https?:\/\//.test(url)) url = `${baseUrl}/uploads/${url}`;
          images = [{ id: undefined, url }];
        }
        return { ...variant, images };
      })
    : [];

  return {
    ...data,
    media,
    variants,
  };
}
