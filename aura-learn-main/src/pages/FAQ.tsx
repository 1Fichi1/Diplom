import { Link } from "react-router-dom";
import { GraduationCap, ChevronDown, Search, MessageCircle } from "lucide-react";
import { useState } from "react";
import { useLanguage } from "@/components/LanguageProvider";
import { PublicAuthLinks } from "@/components/PublicAuthLinks";

const faqDataRu = [
  {
    category: "Общее",
    items: [
      { q: "Что такое Mentora?", a: "Современная LMS для студентов, преподавателей и учреждений: курсы, оценки, общение и аналитика." },
      { q: "Кто может пользоваться Mentora?", a: "Школы, вузы и команды, которым нужны роли студента, преподавателя и администратора." },
      { q: "На каких устройствах работает?", a: "В любом современном браузере на ПК, планшете и телефоне. Интерфейс адаптивный." },
    ],
  },
  {
    category: "Аккаунт",
    items: [
      { q: "Как сбросить или сменить пароль?", a: "Самостоятельное восстановление по email временно отключено. Обратитесь к администратору учебного заведения или смените пароль в «Настройки», если у вас уже есть доступ." },
      { q: "Можно ли сменить роль позже?", a: "Да. Администратор может менять роли, преподаватель — права в курсе." },
      { q: "Как подтвердить email?", a: "Если администратор создал аккаунт с подтверждением по почте, следуйте инструкции из письма." },
    ],
  },
  {
    category: "Курсы и обучение",
    items: [
      { q: "Как записаться на курс?", a: "Откройте курс и нажмите «Записаться». Иногда нужно приглашение от преподавателя." },
      { q: "Можно ли скачивать материалы?", a: "Если преподаватель разрешил — у материала будет кнопка загрузки." },
      { q: "Как получить сертификат?", a: "При выполнении всех требований курса сертификат появится в разделе «Сертификаты»." },
    ],
  },
];

const faqDataEn = [
  {
    category: "General",
    items: [
      { q: "What is Mentora?", a: "A modern LMS for students, teachers, and institutions." },
      { q: "Who can use Mentora?", a: "Schools and teams that need student, teacher, and admin roles." },
      { q: "What devices are supported?", a: "Any modern browser on desktop, tablet, and mobile." },
    ],
  },
  {
    category: "Account",
    items: [
      { q: "How do I reset or change my password?", a: "Self-service email reset is temporarily disabled. Contact your school admin, or change your password in Settings if you can sign in." },
      { q: "Can I switch roles later?", a: "Yes. Admins can adjust roles." },
      { q: "How do I verify my email?", a: "If your school sent a verification email, follow the link or code in that message." },
    ],
  },
  {
    category: "Courses",
    items: [
      { q: "How do I enroll?", a: "Open the course and enroll; some require an invite." },
      { q: "Can I download materials?", a: "If the teacher allows it, a download button appears." },
      { q: "How do certificates work?", a: "Complete course requirements to earn a certificate." },
    ],
  },
];

export default function FAQ() {
  const { language, t } = useLanguage();
  const faqData = language === "en" ? faqDataEn : faqDataRu;
  const [openItems, setOpenItems] = useState<Set<string>>(new Set());
  const [search, setSearch] = useState("");

  const toggle = (key: string) => {
    const next = new Set(openItems);
    // FIXED: ternary was a no-op expression; actually toggle membership.
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setOpenItems(next);
  };

  const filtered = faqData.map((cat) => ({
    ...cat,
    items: cat.items.filter((i) => !search || i.q.toLowerCase().includes(search.toLowerCase()) || i.a.toLowerCase().includes(search.toLowerCase())),
  })).filter((cat) => cat.items.length > 0);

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

      <section className="pt-32 pb-16 text-center">
        <h1 className="text-4xl font-heading font-bold mb-4">
          {language === "en" ? <>Frequently Asked <span className="gradient-text">Questions</span></> : <>Частые <span className="gradient-text">вопросы</span></>}
        </h1>
        <p className="text-muted-foreground mb-8">{language === "en" ? "Find answers to common questions" : "Ответы на типовые вопросы"}</p>
        <div className="relative max-w-md mx-auto">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} type="text" placeholder={language === "en" ? "Search FAQ..." : "Поиск по вопросам..."} className="w-full h-11 pl-11 pr-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30" />
        </div>
      </section>

      <section className="pb-20">
        <div className="container mx-auto px-6 max-w-2xl space-y-10">
          {filtered.map((cat) => (
            <div key={cat.category}>
              <h2 className="text-lg font-heading font-semibold mb-4">{cat.category}</h2>
              <div className="space-y-2">
                {cat.items.map((item) => {
                  const key = `${cat.category}-${item.q}`;
                  const isOpen = openItems.has(key);
                  return (
                    <div key={key} className="glass rounded-xl overflow-hidden">
                      <button type="button" onClick={() => toggle(key)} className="w-full flex items-center justify-between p-4 text-sm font-medium text-left hover:bg-secondary/30 transition-colors">
                        {item.q}
                        <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${isOpen ? "rotate-180" : ""}`} />
                      </button>
                      {isOpen && <div className="px-4 pb-4 text-sm text-muted-foreground leading-relaxed">{item.a}</div>}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="pb-20">
        <div className="container mx-auto px-6 max-w-2xl">
          <div className="glass card-elevated rounded-2xl p-8 text-center">
            <MessageCircle className="w-10 h-10 text-primary mx-auto mb-3" />
            <h3 className="font-heading text-lg font-semibold mb-2">{language === "en" ? "Still have questions?" : "Остались вопросы?"}</h3>
            <p className="text-sm text-muted-foreground mb-4">{language === "en" ? "Our team can help" : "Напишите в поддержку"}</p>
            <Link to="/contact" className="inline-block gradient-bg text-primary-foreground px-6 py-2.5 rounded-xl text-sm font-medium hover:opacity-90 transition-opacity">{language === "en" ? "Contact" : "Связаться"}</Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/50 py-8"><div className="container mx-auto px-6 text-center text-sm text-muted-foreground">© 2026 Mentora. <Link to="/" className="text-primary hover:underline ml-2">{t("common.home")}</Link></div></footer>
    </div>
  );
}
