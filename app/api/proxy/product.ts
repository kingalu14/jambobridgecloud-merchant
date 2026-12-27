export interface UpdateProductPayload extends Partial<AddProductPayload> {}

export async function updateProduct(
  id: string,
  payload: UpdateProductPayload,
): Promise<any> {
  try {
    return await apiFetch<any>(`/products/${id}`, {
      method: "PUT",
      data: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
      },
      withCredentials: true,
    });
  } catch (err: any) {
    console.warn("Update product failed:", err);
    const responseMessage = err.response?.data?.message;
    Swal.fire({
      icon: "error",
      title: "Update Product Failed",
      text: Array.isArray(responseMessage)
        ? responseMessage.join(", ")
        : typeof responseMessage === "string"
          ? responseMessage
          : err.message || "An error occurred while updating the product.",
    });
    axiosErrorResponse(err);
    throw err;
  }
}
import { apiFetch } from "../client";
import axiosErrorResponse from "../axiosErrorResponse";
import Swal from "sweetalert2";

//🔐 Register handler
export interface AddProductPayload {
  status?: string;
  storeId: string;
  name: string;
  lowStock: number;
  sku: string;
  stockQuantity: number;
  type: string;
  brandId?: string;
  categoryId?: string;
  subCategoryId?: string;
  description?: string;
  basePrice?: number;
  discountPrice?: number | null;
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string;
  visible?: boolean;
  media?: any;
  variants?: Array<any>;
}

export function getProductRequestErrorMessage(error: unknown): string {
  let message: string | undefined;
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { message?: string | string[] } } }
    ).response;
    const responseMessage = response?.data?.message;
    if (responseMessage) {
      message = Array.isArray(responseMessage)
        ? responseMessage.join(", ")
        : responseMessage;
    }
  }
  message ??= error instanceof Error ? error.message : "Please try again.";
  return message.includes("Assign a JamboBridge default channel")
    ? `${message}. Open Stores, edit the selected store, and set its JamboBridge channel as the default.`
    : message;
}

export async function addProduct(payload: AddProductPayload): Promise<any> {
  try {
    return await apiFetch<any>("/products", {
      method: "POST",
      data: JSON.stringify(payload),
      headers: {
        "Content-Type": "application/json",
      },
      withCredentials: true,
    });
  } catch (err: any) {
    console.warn("Add product failed:", err);
    throw err;
  }
}

// Fetch products for the current user's company
export async function getProductsForCompany(): Promise<any[]> {
  try {
    const response = await apiFetch<any>("/products", {
      method: "GET",
      withCredentials: true,
    });
    return response.data;
  } catch (err: any) {
    console.warn("Fetch products failed:", err);
    Swal.fire({
      icon: "error",
      title: "Fetch Products Failed",
      text: err.message || "An error occurred while fetching products.",
    });
    axiosErrorResponse(err);
  }
}

// Fetch a single product by ID
export async function fetchProductById(id: string): Promise<any> {
  try {
    const product = await apiFetch<any>(`/products/${id}`, {
      method: "GET",
      withCredentials: true,
    });
    console.log("Fetched product:", product);
    return product;
  } catch (err: any) {
    console.warn("Fetch product failed:", err);
    Swal.fire({
      icon: "error",
      title: "Fetch Product Failed",
      text: err.message || "An error occurred while fetching the product.",
    });
    throw err;
  }
}
