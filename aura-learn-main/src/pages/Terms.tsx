import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { PublicAuthLinks } from "@/components/PublicAuthLinks";

export default function Terms() {
  const { t } = useLanguage();
  return (
    <div className="min-h-screen bg-background">
      <nav className="border-b border-border/50 glass-strong">
        <div className="container mx-auto flex items-center justify-between h-16 px-6 gap-4 flex-wrap">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-heading text-lg font-bold">Mentora</span>
          </Link>
          <div className="flex items-center gap-3 flex-wrap justify-end">
            <Link to="/" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
              {t("common.home")}
            </Link>
            <PublicAuthLinks />
          </div>
        </div>
      </nav>
      <main className="container mx-auto px-6 py-12 max-w-3xl">
        <h1 className="text-3xl font-heading font-bold mb-6">Условия</h1>
        <div className="text-muted-foreground space-y-4 text-sm leading-relaxed">
          <p>
            Используя Mentora, вы соглашаетесь с условиями обслуживания учебного заведения или организации,
            подключившей платформу. Здесь размещается краткое резюме; полный текст условий предоставляет
            администратор вашей организации.
          </p>
          <p>
            Запрещается использовать платформу в целях, противоречащих законодательству, а также распространять вредоносное
            ПО или пытаться получить несанкционированный доступ к данным других пользователей.
          </p>
          <p>
            Администрация оставляет за собой право приостановить доступ при нарушении правил. За содержание учебных
            материалов и оценивание отвечают преподаватели и учебное заведение.
          </p>
        </div>
      </main>
    </div>
  );
}
