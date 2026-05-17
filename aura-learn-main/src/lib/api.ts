import axios, { AxiosError, AxiosHeaders, InternalAxiosRequestConfig } from "axios";
import { getApiBaseUrl } from "./getApiBaseUrl";

const baseURL = getApiBaseUrl();

export const api = axios.create({
  baseURL: baseURL || undefined,
  headers: { "Content-Type": "application/json" },
});

function getAccess(): string | null {
  return getAccessToken();
}

function getRefresh(): string | null {
  return localStorage.getItem("refresh_token");
}

function setTokens(access: string, refresh: string) {
  localStorage.setItem("access_token", access);
  localStorage.setItem("refresh_token", refresh);
}

export function clearTokens() {
  localStorage.removeItem("access_token");
  localStorage.removeItem("refresh_token");
}

export function getAccessToken(): string | null {
  return localStorage.getItem("access_token");
}

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = getAccess();
  if (token) {
    const headers = AxiosHeaders.from(config.headers);
    headers.set("Authorization", `Bearer ${token}`);
    config.headers = headers;
  }
  return config;
});

let refreshPromise: Promise<string> | null = null;

async function refreshAccess(): Promise<string> {
  const refresh = getRefresh();
  if (!refresh) throw new Error("no refresh");
  // FIXED: persist rotated refresh token (SimpleJWT ROTATE_REFRESH_TOKENS + BLACKLIST_AFTER_ROTATION).
  const tokenUrl = baseURL ? `${baseURL}/api/auth/token/refresh/` : "/api/auth/token/refresh/";
  const { data } = await axios.post<{ access: string; refresh?: string }>(tokenUrl, { refresh });
  localStorage.setItem("access_token", data.access);
  if (data.refresh) localStorage.setItem("refresh_token", data.refresh);
  return data.access;
}

api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const status = error.response?.status;
    const original = error.config as InternalAxiosRequestConfig & { _retry?: boolean };
    if (status === 401 && original && !original._retry && getRefresh()) {
      original._retry = true;
      try {
        refreshPromise ??= refreshAccess();
        const access = await refreshPromise;
        refreshPromise = null;
        const headers = AxiosHeaders.from(original.headers);
        headers.set("Authorization", `Bearer ${access}`);
        original.headers = headers;
        return api(original);
      } catch {
        refreshPromise = null;
        clearTokens();
        if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
          window.location.assign("/login");
        }
      }
    }
    return Promise.reject(error);
  }
);

export { setTokens };
