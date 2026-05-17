export function getInitials(
  firstName?: string | null,
  lastName?: string | null,
  fallback?: string | null
): string {
  const a = (firstName ?? "").trim().charAt(0);
  const b = (lastName ?? "").trim().charAt(0);
  if (a && b) return (a + b).toUpperCase();
  if (a) return a.toUpperCase();
  const f = (fallback ?? "").trim();
  if (f.length >= 2) return (f[0] + f[f.length - 1]).toUpperCase();
  if (f.length === 1) return f.toUpperCase();
  return "?";
}
