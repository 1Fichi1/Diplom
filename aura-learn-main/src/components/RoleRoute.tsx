import { Navigate, useLocation } from "react-router-dom";
import { useAuth, type UserRole } from "@/components/AuthProvider";
import { useLanguage } from "@/components/LanguageProvider";
import { roleHomePath } from "@/config/roleNavigation";
import { useAuthStore } from "@/stores/authStore";

export function homePathForRole(role: UserRole): string {
  return roleHomePath[role];
}

export function RoleRoute({
  allow,
  children,
}: {
  allow: readonly UserRole[];
  children: React.ReactNode;
}) {
  const { isAuthenticated, role } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const authHydrated = useAuthStore((s) => s.authHydrated);

  if (!authHydrated) {
    return <div className="p-8 text-center text-sm text-muted-foreground">{t("common.loading")}</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (!allow.includes(role)) {
    return (
      <Navigate
        to={homePathForRole(role)}
        replace
        state={{ accessDenied: true, tried: location.pathname }}
      />
    );
  }

  return <>{children}</>;
}
