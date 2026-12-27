import { apiFetch } from "../client";
import axiosErrorResponse from "../axiosErrorResponse";
import Swal from "sweetalert2";

export interface SubCategory {
  id: string;
  name: string;
  categoryId: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateSubCategoryDto {
  name: string;
  categoryId: string;
}

export interface UpdateSubCategoryDto {
  name: string;
}

export async function fetchSubCategories(
  categoryId?: string,
): Promise<SubCategory[]> {
  try {
    const params = new URLSearchParams();
    if (categoryId) {
      params.append("categoryId", categoryId);
    }

    const url = `/subcategories${params.toString() ? `?${params.toString()}` : ""}`;
    const response = await apiFetch.get<
      SubCategory[] | { data: SubCategory[] }
    >(url, {
      withCredentials: true,
    });

    if (Array.isArray(response.data)) return response.data;
    if (Array.isArray(response.data.data)) return response.data.data;
    throw new Error("Invalid subcategory list response");
  } catch (error) {
    Swal.fire(
      "Error",
      axiosErrorResponse(
        error as Parameters<typeof axiosErrorResponse>[0],
      ),
      "error",
    );
    throw error;
  }
}

export async function createSubCategory(
  data: CreateSubCategoryDto,
): Promise<SubCategory> {
  try {
    const response = await apiFetch.post<
      SubCategory | { data: SubCategory }
    >("/subcategories", data, {
      headers: { "Content-Type": "application/json" },
      withCredentials: true,
    });

    const result = response.data;
    if ("id" in result) return result;
    if ("data" in result && "id" in result.data) return result.data;

    throw new Error("Invalid response format");
  } catch (error) {
    Swal.fire(
      "Error",
      axiosErrorResponse(
        error as Parameters<typeof axiosErrorResponse>[0],
      ),
      "error",
    );
    throw error;
  }
}

export async function updateSubCategory(
  id: string,
  data: UpdateSubCategoryDto,
): Promise<SubCategory> {
  try {
    const response = await apiFetch.patch<SubCategory>(
      `/subcategories/${id}`,
      data,
      { withCredentials: true },
    );
    return response.data;
  } catch (error) {
    Swal.fire(
      "Error",
      axiosErrorResponse(
        error as Parameters<typeof axiosErrorResponse>[0],
      ),
      "error",
    );
    throw error;
  }
}

export async function deleteSubCategory(id: string): Promise<void> {
  try {
    await apiFetch.delete(`/subcategories/${id}`, { withCredentials: true });
  } catch (error) {
    Swal.fire(
      "Error",
      axiosErrorResponse(
        error as Parameters<typeof axiosErrorResponse>[0],
      ),
      "error",
    );
    throw error;
  }
}
