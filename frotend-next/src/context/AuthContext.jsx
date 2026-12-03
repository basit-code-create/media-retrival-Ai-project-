"use client";

import { createContext, useContext, useState, useEffect } from "react";
import { useRouter } from "next/navigation";

import { getMeApi } from "@/lib/services/auth";

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const router = useRouter();

  // =========================
  // CHECK AUTH ON APP LOAD
  // =========================
  useEffect(() => {
    const checkAuth = async () => {
      const currentToken = localStorage.getItem("token");

      if (currentToken && currentToken !== "undefined") {
        setToken(currentToken);

        try {
          const res = await getMeApi();

          const userData = res.data?.user || res.data;

          if (userData) {
            setUser(userData);

            localStorage.setItem("user", JSON.stringify(userData));
          }
        } catch (error) {
          console.error("Auth verification failed:", error);

          if (error.response?.status === 401) {
            logout();
          }
        }
      } else {
        // Token nahi hai
        setUser(null);
        setToken(null);
      }

      setLoading(false);
    };

    checkAuth();
  }, []);

  // =========================
  // LOGIN USER
  // =========================
  const loginUser = (firstParam, secondParam) => {
    let userData = null;
    let userToken = null;

    if (typeof firstParam === "object" && firstParam !== null) {
      userData =
        firstParam.user ||
        firstParam.data?.user ||
        firstParam.data ||
        firstParam;

      userToken =
        firstParam.token ||
        firstParam.accessToken ||
        firstParam.data?.token ||
        secondParam;
    } else {
      userData = firstParam;
      userToken = secondParam;
    }

    if (!userToken || typeof userToken !== "string") {
      console.error("No valid JWT token provided to loginUser", {
        firstParam,
        secondParam,
      });

      return false;
    }

    const validUser = userData || {
      authenticated: true,
    };

    setUser(validUser);
    setToken(userToken);

    // ✅ SAVE TO LOCAL STORAGE & COOKIE (Middleware ke liye zaroori hai)
    localStorage.setItem("user", JSON.stringify(validUser));
    localStorage.setItem("token", userToken);
    document.cookie = `auth_token=${userToken}; path=/; max-age=${7 * 24 * 60 * 60}; SameSite=Lax`;

    return true;
  };

  // =========================
  // LOGOUT
  // =========================
  const logout = () => {
    setUser(null);
    setToken(null);

    // ✅ REMOVE FROM LOCAL STORAGE & COOKIE
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    document.cookie = "auth_token=; path=/; max-age=0; SameSite=Lax";

    router.push("/login");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        loginUser,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

// =========================
// USE AUTH HOOK
// =========================

export const useAuth = () => {
  return useContext(AuthContext);
};
