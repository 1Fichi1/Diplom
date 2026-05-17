import { Navigate } from "react-router-dom";
import { useAuth } from "@/components/AuthProvider";
import { homePathForRole } from "@/components/RoleRoute";

/** Authenticated users hitting `/dashboard` land on their role home. */
export default function RoleDashboardRedirect() {
  const { isAuthenticated, role } = useAuth();
  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={homePathForRole(role)} replace />;
}
