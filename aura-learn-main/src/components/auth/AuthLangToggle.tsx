import { cn } from "@/lib/utils";
import { useLanguage } from "@/components/LanguageProvider";

export function AuthLangToggle() {
  const { language, setLanguage, t } = useLanguage();
  return (
    <div className="flex items-center gap-1 rounded-xl border border-border p-0.5 bg-secondary/40 text-xs">
      <button
        type="button"
        onClick={() => setLanguage("ru")}
        className={cn(
          "px-2.5 py-1 rounded-lg transition-colors",
          language === "ru" ? "bg-card shadow-sm font-medium text-foreground" : "text-muted-foreground hover:text-foreground"
        )}
      >
        {t("auth.langShortRu")}
      </button>
      <button
        type="button"
        onClick={() => setLanguage("en")}
        className={cn(
          "px-2.5 py-1 rounded-lg transition-colors",
          language === "en" ? "bg-card shadow-sm font-medium text-foreground" : "text-muted-foreground hover:text-foreground"
        )}
      >
        {t("auth.langShortEn")}
      </button>
    </div>
  );
}
