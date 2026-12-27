import { apiFetch } from "../client";
import axiosErrorResponse from "../axiosErrorResponse";
import Swal from "sweetalert2";

export interface Store {
  id: string;
  name: string;
  companyId: string;
}

export interface CreateStoreDto {
  name: string;
}

export interface UpdateStoreDto {
  name?: string;
}

export async function fetchStores(): Promise<Store[]> {
  try {
    // No companyId sent from client; backend uses session
    const res = (await apiFetch("/stores", {
      withCredentials: true,
    })) as any;
    console.log("fetchStores response", res);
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

export async function createStore(data: CreateStoreDto): Promise<Store> {
  try {
    // No companyId sent from client; backend uses session
    const res = (await apiFetch("/stores", {
      method: "POST",
      data: data,
      headers: { "Content-Type": "application/json" },
      withCredentials: true,
    })) as { data: Store };
    return res.data;
  } catch (error) {
    Swal.fire("Error", axiosErrorResponse(error as any), "error");
    throw error;
  }
}

export async function removeStore(id: string): Promise<void> {
  try {
    await apiFetch(`/stores/${id}`, {
      method: "DELETE",
      withCredentials: true,
    });
    Swal.fire("Success", "Store removed successfully", "success");
  } catch (error) {
    Swal.fire("Error", axiosErrorResponse(error as any), "error");
    throw error;
  }
}

export async function updateStore(
  id: string,
  data: UpdateStoreDto
): Promise<Store> {
  try {
    const res = (await apiFetch(`/stores/${id}`, {
      method: "PATCH",
      data: data,
      headers: { "Content-Type": "application/json" },
      withCredentials: true,
    })) as { data: Store };
    Swal.fire("Success", "Store updated successfully", "success");
    return res.data;
  } catch (error) {
    Swal.fire("Error", axiosErrorResponse(error as any), "error");
    throw error;
  }
}

export async function fetchStore(id: string): Promise<Store> {
  try {
    // No companyId sent from client; backend uses session
    const res = (await apiFetch(`/stores/${id}`, {
      withCredentials: true,
    })) as { data: Store };
    return res.data;
  } catch (error) {
    Swal.fire("Error", axiosErrorResponse(error as any), "error");
    throw error;
  }
}
