import { Link } from "react-router-dom";
import { useLanguage } from "@/components/LanguageProvider";

/** Shared auth actions for public marketing pages (do not change layout classes here). */
export function PublicAuthLinks({ className }: { className?: string }) {
  const { t } = useLanguage();
  return (
    <div className={className ?? "flex flex-col sm:flex-row items-stretch sm:items-center gap-2 sm:gap-3"}>
      <Link
        to="/login"
        className="text-sm px-4 py-2 rounded-xl border border-border text-foreground hover:bg-secondary/50 transition-colors"
      >
        {t("pub.signIn")}
      </Link>
      <Link to="/register" className="text-sm font-medium gradient-bg text-primary-foreground px-4 py-2 rounded-xl hover:opacity-90 transition-opacity">
        {t("pub.register")}
      </Link>
    </div>
  );
}
