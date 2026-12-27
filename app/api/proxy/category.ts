import { apiFetch } from "../client";
import axiosErrorResponse from "../axiosErrorResponse";
import Swal from "sweetalert2";

export interface Category {
  id: string;
  name: string;
  companyId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateCategoryDto {
  name: string;
}

export interface UpdateCategoryDto {
  name?: string;
}

export async function fetchCategories(): Promise<Category[]> {
  try {
    // No companyId sent from client; backend uses session
    const res = (await apiFetch("/categories?skip=0&take=100", {
      method: "GET",
      withCredentials: true,
    })) as any;

    console.log("fetchCategories response", res);
    if (Array.isArray(res)) {
      return res;
    }
    if (res && Array.isArray(res.data)) {
      return res.data;
    }
    // Fallback: return empty array
    return [];
  } catch (error) {
    Swal.fire("Error", axiosErrorResponse(error as any), "error");
    throw error;
  }
}

export async function createCategory(
  data: CreateCategoryDto,
): Promise<Category> {
  try {
    // No companyId sent from client; backend uses session
    const res = (await apiFetch("/categories", {
      method: "POST",
      data,
      headers: { "Content-Type": "application/json" },
      withCredentials: true,
    })) as any;

    // Handle different response formats
    if (res && res.id) return res;
    if (res && res.data && res.data.id) return res.data;

    throw new Error("Invalid response format");
  } catch (error) {
    Swal.fire("Error", axiosErrorResponse(error as any), "error");
    throw error;
  }
}

export async function updateCategory(
  id: string,
  data: UpdateCategoryDto,
): Promise<Category> {
  try {
    const res = (await apiFetch(`/categories/${id}`, {
      method: "PATCH",
      data,
      headers: { "Content-Type": "application/json" },
      withCredentials: true,
    })) as any;

    if (res && res.id) return res;
    if (res && res.data && res.data.id) return res.data;

    throw new Error("Invalid response format");
  } catch (error) {
    Swal.fire("Error", axiosErrorResponse(error as any), "error");
    throw error;
  }
}

export async function deleteCategory(id: string): Promise<void> {
  try {
    await apiFetch(`/categories/${id}`, {
      method: "DELETE",
      withCredentials: true,
    });
  } catch (error) {
    Swal.fire("Error", axiosErrorResponse(error as any), "error");
    throw error;
  }
}
