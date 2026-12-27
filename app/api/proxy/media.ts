import { apiFetch } from "../client";
import axiosErrorResponse from "../axiosErrorResponse";
import Swal from "sweetalert2";

export interface Media {
  id: string;
  companyId: string;
  type: string;
  filename: string;
  path: string;
  mimetype: string;
  size: number;
  productId?: string | null;
  variationId?: string | null;
  profileUserId?: string | null;
  uploadedById?: string | null;
  createdAt: string;
  updatedAt: string;
}

export async function uploadMedia(
  file: File,
  type: "product" | "variation" | "profile" | "document",
  options?: {
    productId?: string;
    variationId?: string;
    profileUserId?: string;
  },
): Promise<Media> {
  try {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("type", type);

    if (options?.productId) {
      formData.append("productId", options.productId);
    }
    if (options?.variationId) {
      formData.append("variationId", options.variationId);
    }
    if (options?.profileUserId) {
      formData.append("profileUserId", options.profileUserId);
    }

    const res = (
      await apiFetch.post("/media/upload", formData, {
        withCredentials: true,
        headers: { "Content-Type": "multipart/form-data" },
      })
    ).data as any;

    Swal.fire({
      icon: "success",
      title: "Success",
      text: "File uploaded successfully",
      timer: 2000,
      showConfirmButton: false,
    });

    return res;
  } catch (error) {
    Swal.fire("Error", axiosErrorResponse(error as any), "error");
    throw error;
  }
}

export async function uploadMultipleMedia(
  files: File[],
  type: "product" | "variation" | "profile" | "document",
  options?: {
    productId?: string;
    variationId?: string;
  },
): Promise<Media[]> {
  try {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("files", file);
    });
    formData.append("type", type);

    if (options?.productId) {
      formData.append("productId", options.productId);
    }
    if (options?.variationId) {
      formData.append("variationId", options.variationId);
    }

    const res = (
      await apiFetch.post("/media/upload-multiple", formData, {
        withCredentials: true,
        headers: { "Content-Type": "multipart/form-data" },
      })
    ).data as any;

    Swal.fire({
      icon: "success",
      title: "Success",
      text: `${files.length} file(s) uploaded successfully`,
      timer: 2000,
      showConfirmButton: false,
    });

    return res;
  } catch (error) {
    Swal.fire("Error", axiosErrorResponse(error as any), "error");
    throw error;
  }
}

export async function fetchMedia(params?: {
  type?: string;
  productId?: string;
  variationId?: string;
  profileUserId?: string;
}): Promise<Media[]> {
  try {
    const queryParams = new URLSearchParams();
    if (params?.type) queryParams.append("type", params.type);
    if (params?.productId) queryParams.append("productId", params.productId);
    if (params?.variationId)
      queryParams.append("variationId", params.variationId);
    if (params?.profileUserId)
      queryParams.append("profileUserId", params.profileUserId);

    const url = `/media${queryParams.toString() ? `?${queryParams.toString()}` : ""}`;
    const res = (
      await apiFetch.get(url, { withCredentials: true })
    ).data as any;

    if (Array.isArray(res)) return res;
    if (res && Array.isArray(res.data)) return res.data;
    return [];
  } catch (error) {
    Swal.fire("Error", axiosErrorResponse(error as any), "error");
    throw error;
  }
}

export async function deleteMedia(id: string): Promise<void> {
  try {
    await apiFetch.delete(`/media/${id}`, { withCredentials: true });

    Swal.fire({
      icon: "success",
      title: "Success",
      text: "File deleted successfully",
      timer: 2000,
      showConfirmButton: false,
    });
  } catch (error) {
    Swal.fire("Error", axiosErrorResponse(error as any), "error");
    throw error;
  }
}

export function getMediaUrl(mediaId: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;
  return `${baseUrl}/media/${mediaId}/file`;
}

export function getUploadedMediaUrl(mediaPath: string): string {
  const baseUrl = (
    process.env.NEXT_PUBLIC_BASE_API_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "http://localhost:3003"
  ).replace(/\/+$/, "");
  const encodedPath = mediaPath
    .replace(/\\/g, "/")
    .split("/")
    .filter(Boolean)
    .map(encodeURIComponent)
    .join("/");
  return `${baseUrl}/uploads/${encodedPath}`;
}
