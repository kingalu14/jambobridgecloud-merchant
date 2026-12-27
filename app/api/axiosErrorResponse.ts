interface AxiosErrorConfig {
  url?: string;
  baseURL?: string;
  method?: string;
  timeout?: number;
  [key: string]: any;
}

interface AxiosErrorResponseData {
  message?: string;
  details?: string[] | string;
  [key: string]: any;
}

interface AxiosErrorResponseObj {
  status: number;
  data: AxiosErrorResponseData;
  [key: string]: any;
}

interface AxiosError {
  code?: string;
  message?: string;
  config?: AxiosErrorConfig;
  request?: any;
  response?: AxiosErrorResponseObj;
  [key: string]: any;
}

export default function axiosErrorResponse(err: AxiosError): never {
  // console.error("Full error object:", err);
  // console.error("Error code:", err.code);
  // console.error("Error message:", err.message);

  // if (!err?.response) {
  //   // No server response at all
  //   if (err.request) {
  //     console.error("No response received. Request details:", {
  //       url: err.config?.url,
  //       baseURL: err.config?.baseURL,
  //       fullURL: `${err.config?.baseURL}${err.config?.url}`,
  //       method: err.config?.method,
  //       timeout: err.config?.timeout,
  //     });
  //     throw new Error("Network error. Please try again.");
  //   } else {
  //     //console.error("Unexpected error occurred:", err.message);
  //     throw new Error(err.message || "Unexpected error occurred");
  //   }
  // }
  if (!err?.response) {
    // Handle the case where there is no response
    if (err.request) {
      throw new Error("Network error. Please try again.");
    }
  }

  const status = err?.response?.status;
  const data = err?.response?.data;

  switch (status) {
    case 400: {
      // Check for unique constraint error in message
      if (
        typeof data?.message === "string" &&
        data.message.toLowerCase().includes("unique constraint failed")
      ) {
        throw new Error(
          "This email is already registered. Please use a different email address.",
        );
      }
      let message = data?.message || "Bad Request";
      if (Array.isArray(message)) {
        message = message.join(", ");
      }
      const details = Array.isArray(data?.details)
        ? data.details.join(", ")
        : "";
      throw new Error(`${message}${details ? ": " + details : ""}`);
    }

    case 401:
      throw new Error(data?.message || "Unauthorized");

    case 403:
      throw new Error(data?.message || "Forbidden");

    case 404:
      throw new Error(data?.message || "Resource not found");

    case 405:
      console.error("Method Not Allowed:", {
        url: err.config?.url,
        method: err.config?.method,
        baseURL: err.config?.baseURL,
        fullURL: `${err.config?.baseURL ?? ""}${err.config?.url ?? ""}`,
      });
      throw new Error(
        data?.message ||
          "Method Not Allowed - The HTTP method is not supported for this endpoint",
      );

    case 500: {
      console.error("Server Error:", data);
      const message =
        data?.message ||
        "Internal Server Error. Something went wrong on the server.";
      throw new Error(message);
    }

    default: {
      // console.error(`Unhandled Error [${status}]:`, data);
      const fallback =
        data?.message || err.message || "Unexpected error occurred";
      throw new Error(fallback);
    }
  }
}
