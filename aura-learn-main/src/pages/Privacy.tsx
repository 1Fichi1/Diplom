import { Link } from "react-router-dom";
import { GraduationCap } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { PublicAuthLinks } from "@/components/PublicAuthLinks";

export default function Privacy() {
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
        <h1 className="text-3xl font-heading font-bold mb-6">Конфиденциальность</h1>
        <div className="text-muted-foreground space-y-4 text-sm leading-relaxed">
          <p>
            Мы обрабатываем персональные данные в соответствии с применимым законодательством. На этой странице
            приведена краткая справка; полная политика конфиденциальности будет доступна в вашем личном кабинете
            после регистрации.
          </p>
          <p>
            Мы собираем только те данные, которые необходимы для работы учебной платформы: учётная запись, контактная
            информация, материалы курсов и результаты обучения. Данные не передаются третьим лицам без вашего согласия,
            за исключением случаев, предусмотренных законом.
          </p>
          <p>
            Вы можете запросить доступ к своим данным, их исправление или удаление, обратившись к администратору вашей
            организации или в службу поддержки Mentora.
          </p>
        </div>
      </main>
    </div>
  );
}
