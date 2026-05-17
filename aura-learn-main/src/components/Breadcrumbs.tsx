import { Link, useLocation } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { useAuth } from "@/components/AuthProvider";
import { homePathForRole } from "@/components/RoleRoute";
import { useAdminMockStore } from "@/stores/adminMockStore";

function segmentLabel(
  segment: string,
  t: (k: string) => string,
  opts: {
    paths: string[];
    index: number;
    adminUserName?: string | null;
    adminCourseTitle?: string | null;
    adminGroupName?: string | null;
  }
): string {
  const { paths, index, adminUserName, adminCourseTitle, adminGroupName } = opts;
  if (paths[0] === "admin" && paths[1] === "users" && paths.length >= 3 && index === paths.length - 1 && adminUserName) {
    return adminUserName;
  }
  if (
    ((paths[0] === "admin" && paths[1] === "courses") || (paths[0] === "teacher" && paths[1] === "courses")) &&
    index === 2 &&
    adminCourseTitle
  ) {
    return adminCourseTitle;
  }
  if (paths[0] === "admin" && paths[1] === "groups" && paths.length >= 3 && index === 2 && adminGroupName) {
    return adminGroupName;
  }
  if (paths[0] === "forgot-password" && segment === "verify") {
    return t("bc.forgot-verify");
  }
  if (paths[0] === "forgot-password" && segment === "reset") {
    return t("bc.forgot-reset");
  }
  if (paths[0] === "forgot-password" && index === 0) {
    return t("bc.forgot-password");
  }
  const key = `bc.${segment}`;
  const translated = t(key);
  if (translated !== key) return translated;
  return segment.replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());
}

export function Breadcrumbs() {
  const location = useLocation();
  const { t } = useLanguage();
  const { role } = useAuth();
  const paths = location.pathname.split("/").filter(Boolean);
  const adminUsers = useAdminMockStore((s) => s.users);
  const adminCourses = useAdminMockStore((s) => s.courses);
  const adminGroups = useAdminMockStore((s) => s.groups);

  if (paths.length === 0) return null;

  const crumbs = paths.map((p, i) => {
    const adminUser =
      paths[0] === "admin" && paths[1] === "users" && i === 2 ? adminUsers.find((u) => u.id === p) : undefined;
    const adminCourse =
      (paths[0] === "admin" || paths[0] === "teacher") && paths[1] === "courses" && i === 2
        ? adminCourses.find((c) => c.id === p)
        : undefined;
    const adminGroup =
      paths[0] === "admin" && paths[1] === "groups" && i === 2 ? adminGroups.find((g) => g.id === p) : undefined;
    return {
      label: segmentLabel(p, t, {
        paths,
        index: i,
        adminUserName: adminUser?.fullName ?? null,
        adminCourseTitle: adminCourse?.title ?? null,
        adminGroupName: adminGroup?.name ?? null,
      }),
      href: "/" + paths.slice(0, i + 1).join("/"),
    };
  });

  return (
    <nav className="flex items-center gap-1.5 text-sm text-muted-foreground mb-6">
      <Link to={homePathForRole(role)} className="hover:text-foreground transition-colors" title={t("nav.dashboard")}>
        <Home className="w-4 h-4" />
      </Link>
      {crumbs.map((crumb, i) => (
        <span key={crumb.href} className="flex items-center gap-1.5">
          <ChevronRight className="w-3.5 h-3.5" />
          {i === crumbs.length - 1 ? (
            <span className="text-foreground font-medium">{crumb.label}</span>
          ) : (
            <Link to={crumb.href} className="hover:text-foreground transition-colors">
              {crumb.label}
            </Link>
          )}
        </span>
      ))}
    </nav>
  );
}
