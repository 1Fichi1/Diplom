import { createContext, useCallback, useContext, useEffect, useMemo, type ReactNode } from "react";
import { api, clearTokens, setTokens } from "@/lib/api";
import { useAuthStore, type ApiUser, type UiRole } from "@/stores/authStore";
import { useAdminMockStore } from "@/stores/adminMockStore";

export type UserRole = UiRole;

interface AuthContextType {
  isAuthenticated: boolean;
  role: UserRole;
  user: { name: string; email: string };
  refreshMe: () => Promise<void>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};

export function AuthProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, uiRole, setFromUser, logout: storeLogout, setAuthHydrated } = useAuthStore();

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem("access_token");
    if (!token) {
      setFromUser(null);
      return;
    }
    try {
      const { data } = await api.get<ApiUser>("/api/users/me/");
      setFromUser(data);
      if (String(data.role).toUpperCase() === "ADMIN") {
        void useAdminMockStore.getState().loadAll();
      }
    } catch {
      clearTokens();
      storeLogout();
    }
  }, [setFromUser, storeLogout]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        await refreshMe();
      } finally {
        if (!cancelled) setAuthHydrated(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshMe, setAuthHydrated]);

  const login = useCallback(
    async (email: string, password: string) => {
      const normalizedEmail = email.trim().toLowerCase();
      const { data } = await api.post<{ access: string; refresh: string }>("/api/auth/login/", {
        email: normalizedEmail,
        password,
      });
      setTokens(data.access, data.refresh);
      try {
        await refreshMe();
      } catch {
        clearTokens();
        storeLogout();
        throw new Error("PROFILE_LOAD_FAILED");
      }
    },
    [refreshMe, storeLogout]
  );

  const logout = useCallback(async () => {
    const refresh = localStorage.getItem("refresh_token");
    try {
      if (refresh) await api.post("/api/auth/logout/", { refresh });
    } catch {
      /* ignore */
    }
    clearTokens();
    storeLogout();
  }, [storeLogout]);

  const value = useMemo<AuthContextType>(
    () => ({
      isAuthenticated,
      role: uiRole,
      user: {
        name:
          user?.full_name?.trim() ||
          [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim() ||
          user?.username ||
          user?.email ||
          "User",
        email: user?.email || "",
      },
      refreshMe,
      login,
      logout,
    }),
    [isAuthenticated, uiRole, user, refreshMe, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
