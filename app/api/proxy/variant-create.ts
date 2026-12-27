import { apiFetch } from "../client";

export async function createVariantWithImage(
  variant: any,
  imageFile?: File,
): Promise<any> {
  const formData = new FormData();
  Object.entries(variant).forEach(([key, value]) => {
    if (key !== "imageFile" && value !== undefined && value !== null) {
      formData.append(key, value as any);
    }
  });
  if (imageFile) {
    formData.append("image", imageFile);
  }
  return apiFetch("/variants/create", {
    method: "POST",
    data: formData,
    withCredentials: true,
  });
}
