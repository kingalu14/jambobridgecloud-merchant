import { apiFetch } from "../client";
import axiosErrorResponse from "../axiosErrorResponse";
import Swal from "sweetalert2";

export interface Brand {
  id: string;
  name: string;
  companyId: string;
}

export interface CreateBrandDto {
  name: string;
}

export interface UpdateBrandDto {
  name?: string;
}

export async function fetchBrands(): Promise<Brand[]> {
  try {
    // No companyId sent from client; backend uses session
    const res = (await apiFetch("/brands", {
      withCredentials: true,
    })) as any;
    console.log("fetchBrands response", res);
    // If backend returns array directly
    if (Array.isArray(res)) return res;
    // If backend returns { data: [...] }
    if (res && Array.isArray(res.data)) return res.data;
    // Fallback: return empty array
    return [];
  } catch (error) {
    Swal.fire("Error", axiosErrorResponse(error as any), "error");
    throw error;
  }
}

export async function createBrand(data: CreateBrandDto): Promise<Brand> {
  try {
    // No companyId sent from client; backend uses session
    const res = (await apiFetch("/brands", {
      method: "POST",
      data,
      headers: { "Content-Type": "application/json" },
      withCredentials: true,
    })) as { data: Brand };
    return res.data;
  } catch (error) {
    Swal.fire("Error", axiosErrorResponse(error as any), "error");
    throw error;
  }
}

export async function removeBrand(id: string): Promise<void> {
  try {
    await apiFetch(`/brands/${id}`, {
      method: "DELETE",
      withCredentials: true,
    });
    Swal.fire("Success", "Brand removed successfully", "success");
  } catch (error) {
    Swal.fire("Error", axiosErrorResponse(error as any), "error");
    throw error;
  }
}

export async function updateBrand(
  id: string,
  data: UpdateBrandDto,
): Promise<Brand> {
  try {
    const res = (await apiFetch(`/brands/${id}`, {
      method: "PATCH",
      data,
      headers: { "Content-Type": "application/json" },
      withCredentials: true,
    })) as { data: Brand };
    Swal.fire("Success", "Brand updated successfully", "success");
    return res.data;
  } catch (error) {
    Swal.fire("Error", axiosErrorResponse(error as any), "error");
    throw error;
  }
}

export async function fetchBrand(id: string): Promise<Brand> {
  try {
    // No companyId sent from client; backend uses session
    const res = (await apiFetch(`/brands/${id}`, {
      withCredentials: true,
    })) as { data: Brand };
    return res.data;
  } catch (error) {
    Swal.fire("Error", axiosErrorResponse(error as any), "error");
    throw error;
  }
}
