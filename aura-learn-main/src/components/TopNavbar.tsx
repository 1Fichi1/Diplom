import { Moon, Sun, LogOut } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { useAuth } from "./AuthProvider";
import { useTheme } from "./ThemeProvider";
import { useLanguage } from "./LanguageProvider";
import { GlobalNavSearch } from "@/components/GlobalNavSearch";
import { useAuthStore } from "@/stores/authStore";
import { getInitials } from "@/lib/getInitials";
import { cn } from "@/lib/utils";

function settingsPathForRole(role: string): string {
  if (role === "admin") return "/admin/settings?tab=general";
  if (role === "teacher") return "/teacher/settings?tab=general";
  if (role === "student") return "/student/settings?tab=general";
  return "/login";
}

export function TopNavbar() {
  const { user, logout, role } = useAuth();
  const apiUser = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const { setTheme, resolvedTheme } = useTheme();
  const { t } = useLanguage();

  const displayName =
    [apiUser?.first_name, apiUser?.last_name].filter(Boolean).join(" ").trim() ||
    apiUser?.full_name?.trim() ||
    user.name;
  const initials = getInitials(apiUser?.first_name, apiUser?.last_name, displayName);

  async function onLogout() {
    await logout();
    toast.success(t("common.logoutSuccess"));
    navigate("/login");
  }

  return (
    <header className="h-16 border-b border-border/50 glass-strong flex items-center justify-between px-6 sticky top-0 z-30">
      <div className="flex items-center gap-3 flex-1 max-w-xl min-w-0">
        <GlobalNavSearch role={role} />
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-secondary/50 transition-all"
        >
          {resolvedTheme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>

        <div className="w-px h-6 bg-border/50 mx-1" />

        <Link
          to={settingsPathForRole(role)}
          className="flex items-center gap-3 px-2 py-1.5 rounded-xl hover:bg-secondary/50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
        >
          <div
            className={cn(
              "w-8 h-8 rounded-full shrink-0 flex items-center justify-center text-xs font-bold border border-border/50",
              "bg-primary/15 text-primary"
            )}
            aria-hidden
          >
            {initials}
          </div>
          <div className="hidden md:block text-left min-w-0">
            <p className="text-sm font-medium leading-none truncate">{displayName}</p>
            <p className="text-xs text-muted-foreground mt-0.5 truncate">{user.email}</p>
          </div>
        </Link>

        <button
          type="button"
          title={t("common.logout")}
          onClick={() => void onLogout()}
          className="w-9 h-9 rounded-xl flex items-center justify-center text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
