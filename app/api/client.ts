import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3003";

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true, // Important for cookies (refresh token)
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

let refreshPromise: Promise<unknown> | null = null;

export async function refreshMerchantSession() {
  if (refreshPromise) return refreshPromise;
  refreshPromise = api.post("/auth/refresh");
  try {
    return await refreshPromise;
  } finally {
    refreshPromise = null;
  }
}

let merchantRefreshTimer: number | null = null;
let merchantRefreshListenersStarted = false;

export function startMerchantSessionRefresh() {
  if (typeof window === "undefined") return;
  if (merchantRefreshTimer === null) {
    merchantRefreshTimer = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshMerchantSession().catch(() => undefined);
      }
    }, 5 * 60 * 1000);
  }
  if (!merchantRefreshListenersStarted) {
    merchantRefreshListenersStarted = true;
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") {
        void refreshMerchantSession().catch(() => undefined);
      }
    };
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
  }
}

// This will hold the logout function from our AuthContext
let logoutHandler: (() => void) | null = null;

// Function to allow AuthProvider to register its logout function
export const setLogoutHandler = (handler: () => void) => {
  logoutHandler = handler;
};

// --- Interceptor Logic ---
api.interceptors.request.use((config) => {
  const url = config.url?.replace(/([?&]token=)[^&]*/gi, "$1[REDACTED]");
  console.log(`[API Request] ${config.method?.toUpperCase()} ${url}`);
  if (typeof document !== "undefined") {
    const languageCookie = document.cookie
      .split("; ")
      .find((item) => item.startsWith("JamboBridge-language="));
    const preferredLanguage = languageCookie?.split("=")[1];
    if (preferredLanguage) {
      config.headers.set("Accept-Language", preferredLanguage);
    } else if (navigator.languages.length > 0) {
      config.headers.set("Accept-Language", navigator.languages.join(","));
    }
  }

  if (config.data) {
    // Handle if data is already stringified (e.g. if userLogin manually stringified it)
    if (typeof config.data === "string") {
      try {
        const parsed = JSON.parse(config.data);
        if (
          parsed &&
          typeof parsed === "object" &&
          parsed.password !== undefined
        ) {
          parsed.password = String(parsed.password);
          config.data = JSON.stringify(parsed);
        }
      } catch {
        // Ignore if not JSON
      }
    } else if (typeof config.data === "object") {
      if (config.data.password !== undefined && config.data.password !== null) {
        config.data.password = String(config.data.password);
      }
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      originalRequest.url !== "/auth/refresh" &&
      originalRequest.url !== "/auth/login"
    ) {
      originalRequest._retry = true;

      try {
        // Refresh will set a new access token cookie
        await refreshMerchantSession();

        // Retry the original request — cookie will now include new token
        return api(originalRequest);
      } catch (refreshError) {
        if (logoutHandler) logoutHandler();
        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  },
);

// api.interceptors.response.use(
//   (response) => response, // Simply return successful responses
//   async (error) => {
//     const originalRequest = error.config;
//     const url = originalRequest.url;

//     console.error(
//       `[API Error] ${error.response?.status || "Unknown Status"} ${url}`,
//       error.response?.data || error.message,
//     );

//     // Check if it's a 401, not a retry, and not for auth endpoints that handle tokens
//     if (
//       error.response?.status === 401 &&
//       !originalRequest._retry &&
//       url !== "/auth/refresh" &&
//       url !== "/auth/login"
//     ) {
//       originalRequest._retry = true; // Mark that we've tried to refresh

//       try {
//         // Attempt to refresh the token
//         await api.post("/auth/refresh");

//         // Retry the original request. The new access token should be in an httpOnly cookie.
//         return api(originalRequest);
//       } catch (refreshError) {
//         // If refreshing the token fails, the user's session is truly expired.
//         console.error("Session expired. Refresh token failed.", refreshError);
//         if (logoutHandler) {
//           logoutHandler();
//         }
//         // We must reject the promise to prevent the original caller from receiving a resolved promise.
//         return Promise.reject(refreshError);
//       }
//     }

//     // Enhance error object with server message if available
//     if (error.response?.data && typeof error.response.data === "object") {
//       const serverMessage =
//         error.response.data.message || error.response.data.error;
//       if (serverMessage) {
//         error.message = Array.isArray(serverMessage)
//           ? serverMessage.join(", ")
//           : String(serverMessage);
//       }
//     }

//     // For all other errors, just pass them along
//     return Promise.reject(error);
//   },
// );

// --- API Functions ---

export const checkSession = async () => {
  const { data } = await api.get("/companies/me/profile");
  return { user: data };
};

export const logout = async () => {
  // This tells the backend to invalidate the refresh token.
  await api.post("/auth/logout");
};

export const apiFetch = api;

export default api;
