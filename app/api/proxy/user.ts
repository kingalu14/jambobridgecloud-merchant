import Swal from "sweetalert2";
import {
  MerchantRegistrationPayload,
  UserResponseDTO,
} from "../../_dtos/types";
import axiosErrorResponse from "../axiosErrorResponse";
import { apiFetch } from "../client";

//🔐 Register handler
export async function userRegistration(
  payload: MerchantRegistrationPayload
): Promise<UserResponseDTO> {
  try {
    const response = await apiFetch.post<UserResponseDTO>("/users", payload);
    return response.data;
  } catch (err: unknown) {
    let registrationError: unknown = err;
    try {
      axiosErrorResponse(
        err as Parameters<typeof axiosErrorResponse>[0],
      );
    } catch (normalizedError: unknown) {
      registrationError = normalizedError;
    }

    const message =
      registrationError instanceof Error
        ? registrationError.message
        : "An error occurred during registration.";
    await Swal.fire({
      icon: "error",
      title: "Registration Failed",
      text: message,
    });
    throw registrationError;
  }
}
