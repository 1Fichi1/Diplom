import { Link } from "react-router-dom";
import { GraduationCap, BookOpen, Settings, HelpCircle } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { PublicAuthLinks } from "@/components/PublicAuthLinks";

export default function Support() {
  const { t } = useLanguage();
  const categories = [
    { icon: BookOpen, title: "Первые шаги", count: 12, desc: "Руководства и обучение" },
    { icon: Settings, title: "Техника", count: 15, desc: "Устранение неполадок" },
    { icon: HelpCircle, title: "Аккаунт", count: 6, desc: "Профиль и доступ" },
  ];

  const articles = [
    { title: "Как записаться на первый курс", category: "Первые шаги", date: "2 дня назад" },
    { title: "Как читать ведомость", category: "Техника", date: "неделю назад" },
    { title: "Двухфакторная аутентификация", category: "Аккаунт", date: "неделю назад" },
    { title: "Как работают приглашения", category: "Аккаунт", date: "2 недели назад" },
  ];

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 w-full z-50 glass-strong">
        <div className="container mx-auto flex items-center justify-between h-16 px-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center"><GraduationCap className="w-5 h-5 text-primary-foreground" /></div>
            <span className="font-heading text-lg font-bold">Mentora</span>
          </Link>
          <PublicAuthLinks />
        </div>
      </nav>

      <section className="pt-32 pb-12">
        <div className="container mx-auto px-6">
          <div className="grid md:grid-cols-4 gap-6 mb-16">
            {categories.map((c) => (
              <div key={c.title} className="glass card-elevated rounded-2xl p-6 group hover:-translate-y-1 transition-all duration-300 cursor-pointer">
                <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-3"><c.icon className="w-6 h-6 text-primary" /></div>
                <h3 className="font-heading font-semibold mb-1">{c.title}</h3>
                <p className="text-xs text-muted-foreground mb-2">{c.desc}</p>
                <span className="text-xs text-primary">{c.count} статей</span>
              </div>
            ))}
          </div>

          <h2 className="text-xl font-heading font-semibold mb-6">Недавние статьи</h2>
          <div className="space-y-3">
            {articles.map((a) => (
              <div key={a.title} className="glass rounded-xl p-4 flex items-center justify-between hover:bg-secondary/50 transition-all cursor-pointer">
                <div><p className="text-sm font-medium">{a.title}</p><p className="text-xs text-muted-foreground">{a.category}</p></div>
                <span className="text-xs text-muted-foreground">{a.date}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className="border-t border-border/50 py-8"><div className="container mx-auto px-6 text-center text-sm text-muted-foreground">© 2026 Mentora. <Link to="/" className="text-primary hover:underline ml-2">{t("common.home")}</Link></div></footer>
    </div>
  );
}
