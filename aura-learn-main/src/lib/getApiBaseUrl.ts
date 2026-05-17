/**
 * Базовый URL бэкенда без суффикса /api.
 * Пустая строка — запросы идут на тот же origin (прокси Vite: /api → :8000).
 * Если в .env ошибочно указали .../api, суффикс отрезаем (иначе получится /api/api/...).
 */
export function getApiBaseUrl(): string {
  let base = import.meta.env.VITE_API_URL?.trim() ?? "";
  base = base.replace(/\/+$/, "");
  if (base.endsWith("/api")) base = base.slice(0, -4).replace(/\/+$/, "");
  return base;
}
