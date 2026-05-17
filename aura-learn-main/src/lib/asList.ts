/**
 * Django REST Framework default page-number pagination returns
 * `{ count, next, previous, results }`. Several API consumers expect a plain array.
 */
export function asList<T>(data: unknown): T[] {
  if (Array.isArray(data)) return data as T[];
  if (data && typeof data === "object" && "results" in data) {
    const r = (data as { results: unknown }).results;
    if (Array.isArray(r)) return r as T[];
  }
  return [];
}
