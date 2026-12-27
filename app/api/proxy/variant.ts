import { apiFetch } from "../client";
import Swal from "sweetalert2";

export async function deleteVariant(id: string): Promise<void> {
  try {
    await apiFetch(`/variants/${id}`, {
      method: "DELETE",
      withCredentials: true,
    });
    Swal.fire({
      icon: "success",
      title: "Success",
      text: "Variant deleted successfully",
      timer: 2000,
      showConfirmButton: false,
    });
  } catch (error) {
    Swal.fire("Error", "Failed to delete variant", "error");
    throw error;
  }
}
