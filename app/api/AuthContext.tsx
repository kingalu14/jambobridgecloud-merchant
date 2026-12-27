"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react";
import { useRouter } from "next/navigation";
import {
  checkSession,
  logout as apiLogout,
  setLogoutHandler,
  startMerchantSessionRefresh,
} from "./client";

interface User {
  id: string;
  email: string;
  name: string;
  is_super_user?: boolean;
  companies?: unknown[];
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (user: User) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  // This function is for the interceptor. It only handles client-side state and redirection.
  const clientSideLogout = useCallback(() => {
    setUser(null);
    router.push("/signin");
  }, [router]);

  // This is the full logout function for user actions (e.g., clicking a button).
  const fullLogout = useCallback(async () => {
    try {
      await apiLogout();
    } catch (error) {
      console.error(
        "API logout failed, proceeding with client-side logout",
        error,
      );
    } finally {
      clientSideLogout();
    }
  }, [clientSideLogout]);

  useEffect(() => {
    startMerchantSessionRefresh();
    // Register the client-side-only logout handler with the API client.
    // This is called by the interceptor when a refresh token fails.
    setLogoutHandler(clientSideLogout);

    const initAuth = async () => {
      try {
        const data = await checkSession();
        if (data && data.user) {
          setUser(data.user);
        }
      } catch (error) {
        // The interceptor will handle 401s and call clientSideLogout.
        // We only log if it's not a 401, or for debugging.
        if (
          typeof error === "object" &&
          error !== null &&
          "response" in error &&
          (error as { response?: { status?: number } }).response?.status !== 401
        ) {
          console.log(
            "No active session found or other error during session check:",
            error,
          );
        }
      } finally {
        setLoading(false);
      }
    };

    initAuth();

    // Cleanup on unmount
    return () => {
      setLogoutHandler(() => {}); // Clear handler
    };
  }, [clientSideLogout]);

  const login = (userData: User) => {
    setUser(userData);
    router.push("/dashboard");
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout: fullLogout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};
