import { Link, useLocation } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { useAuth } from "./AuthProvider";
import { cn } from "@/lib/utils";
import { roleNavigation } from "@/config/roleNavigation";
import { useLanguage } from "@/components/LanguageProvider";

interface AppSidebarProps {
  collapsed: boolean;
  onToggle: () => void;
}

export function AppSidebar({ collapsed, onToggle }: AppSidebarProps) {
  const { role } = useAuth();
  const location = useLocation();
  const { t } = useLanguage();
  const items = roleNavigation[role];

  return (
    <aside
      className={cn(
        "fixed left-0 top-0 z-40 h-screen glass-strong transition-all duration-300 flex flex-col",
        collapsed ? "w-16" : "w-64"
      )}
    >
      <div className="flex items-center gap-3 px-4 h-16 border-b border-border/50">
        <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center flex-shrink-0">
          <GraduationCap className="w-5 h-5 text-primary-foreground" />
        </div>
        {!collapsed && <span className="font-heading text-lg font-bold">{t("brand.name")}</span>}
      </div>

      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-0.5">
        {items.map((item) => {
          const isActive =
            location.pathname === item.href ||
            (item.href.length > 1 && location.pathname.startsWith(`${item.href}/`));
          return (
            <Link
              key={item.href}
              to={item.href}
              title={collapsed ? t(item.labelKey) : undefined}
              className={cn("sidebar-nav-link group relative", isActive && "sidebar-nav-link-active")}
            >
              <item.icon className={cn("w-5 h-5 flex-shrink-0", isActive && "text-primary")} />
              {!collapsed && <span>{t(item.labelKey)}</span>}
            </Link>
          );
        })}
      </nav>

      <button
        onClick={onToggle}
        className="absolute -right-3 top-20 w-6 h-6 rounded-full bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors shadow-sm"
        type="button"
        aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
      >
        <span className={cn("text-xs transition-transform", collapsed && "rotate-180")}>‹</span>
      </button>
    </aside>
  );
}
