import { apiFetch } from "../client";
import axiosErrorResponse from "../axiosErrorResponse";

//🔐 Login handler
export async function userLogin(payload: {
  email: string;
  password: string;
}): Promise<any> {
  try {
    const response = await apiFetch.post("/auth/login", payload);
    return response.data;
  } catch (error: any) {
    console.error("Login failed:", error);
    return axiosErrorResponse(error);
  }
}

// 🚪 Logout handler
export async function userLogout(): Promise<void> {
  try {
    await apiFetch.post("/auth/logout");
  } catch (err: any) {
    console.warn("Logout failed:", err);
    axiosErrorResponse(err);
    // Optional: show toast or fallback
  }
}

// 🔑 Forgot password handler
export async function forgotPassword(payload: { email: string }): Promise<any> {
  try {
    const response = await apiFetch.post("/auth/forgot-password", payload);
    return response.data;
  } catch (error: any) {
    return axiosErrorResponse(error);
  }
}

// 🔄 Reset password handler
export async function resetPassword(payload: {
  token: string;
  password: string;
}): Promise<any> {
  try {
    const response = await apiFetch.post("/auth/reset-password", payload);
    return response.data;
  } catch (error: any) {
    return axiosErrorResponse(error);
  }
}

// 🔍 Verify reset token
export async function verifyResetToken(token: string): Promise<boolean> {
  try {
    const response = await apiFetch.get(`/auth/verify-token?token=${token}`);
    return response.data;
  } catch (error: any) {
    console.error("Token verification failed:", error);
    return false;
  }
}

// 🔍 Verify access token and refresh silently if needed
// export async function verifyAccessToken(): Promise<User> {
//   return await apiFetch<User>("/verify-access-token", {
//     method: "GET",
//     credentials: "include", // sends cookies for session validation
//   });
// }
