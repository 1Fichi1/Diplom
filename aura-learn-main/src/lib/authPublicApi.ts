import axios from "axios";
import { getApiBaseUrl } from "@/lib/getApiBaseUrl";

function apiRoot(): string {
  const b = getApiBaseUrl().replace(/\/+$/, "");
  return b ? `${b}/api` : "/api";
}

/** Unauthenticated JSON calls (register, recovery). */
export async function postAuthJson<T>(path: string, body: unknown): Promise<{ status: number; data: T }> {
  const url = `${apiRoot()}${path.startsWith("/") ? path : `/${path}`}`;
  const res = await axios.post<T>(url, body, {
    headers: { "Content-Type": "application/json" },
    validateStatus: () => true,
  });
  return { status: res.status, data: res.data as T };
}

/** Public JSON POST (contact form, etc.). Same transport as {@link postAuthJson}. */
export const postPublicJson = postAuthJson;
