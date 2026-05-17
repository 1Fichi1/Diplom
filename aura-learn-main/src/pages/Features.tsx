import { Link } from "react-router-dom";
import { useState } from "react";
import { GraduationCap, BookOpen, BarChart3, Users, Shield, Zap, Star, Check, FileText, Calendar } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { PublicAuthLinks } from "@/components/PublicAuthLinks";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function Features() {
  const { t } = useLanguage();
  const [detail, setDetail] = useState<{ title: string; body: string } | null>(null);
  const studentFeatures = [
    {
      icon: BookOpen,
      title: "Курсы",
      desc: "Структура модулей, материалы и задания",
      body: "Маршрут обучения с разделами, лекциями и проверкой знаний. Доступ к материалам зависит от записи на курс и статуса занятия.",
    },
    {
      icon: BarChart3,
      title: "Прогресс",
      desc: "Наглядные индикаторы и владение навыками",
      body: "Дашборд и аналитика показывают средний прогресс, открытые задания и оценки — чтобы вы могли планировать нагрузку.",
    },
    {
      icon: Calendar,
      title: "Календарь",
      desc: "Дедлайны, занятия и экзамены в одном месте",
      body: "Календарь объединяет дедлайны заданий и записанные мероприятия. Расписание учебной группы задаётся администратором на платформе.",
    },
  ];
  const teacherFeatures = [
    {
      icon: FileText,
      title: "Конструктор курсов",
      desc: "Редактор программы с мультимедиа",
      body: "Создание разделов и лекций, вложения файлов и видео, задания с рубриками и дедлайнами. Есть личные заметки и комментарии для студентов.",
    },
    {
      icon: Shield,
      title: "Журнал оценок",
      desc: "Оценивание с рубриками",
      body: "Просмотр сдач, выставление баллов и зачёта, обратная связь по работе. История вложений студента сохраняется.",
    },
    {
      icon: BarChart3,
      title: "Аналитика",
      desc: "Вовлечённость и воронки прохождения",
      body: "Сводка по студентам, курсам и очереди на проверку; топ курсов по числу активных слушателей.",
    },
    {
      icon: Users,
      title: "Студенты",
      desc: "Приглашения, группы и учёт",
      body: "Список студентов по курсу, учебные группы и расписание. Администратор ведёт контингент и мероприятия.",
    },
    {
      icon: Zap,
      title: "Журнал заданий",
      desc: "Сдачи, дедлайны и проверка работ",
      body: "Единый список заданий с фильтрами по статусу; уведомления о новых сдачах через кабинет преподавателя.",
    },
    {
      icon: Star,
      title: "Отчёты",
      desc: "Отчёты по успеваемости",
      body: "Выгрузки и отчёты администратора; для преподавателя — оперативная аналитика по курсам в разделе «Аналитика».",
    },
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

      <section className="pt-32 pb-16 text-center relative noise-overlay">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <div className="container mx-auto px-6 relative z-10">
          <h1 className="text-4xl md:text-6xl font-heading font-bold mb-4">Сильные <span className="gradient-text">возможности</span></h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">Всё необходимое для каждой роли в образовании</p>
        </div>
      </section>

      {[
        { title: "Для студентов", features: studentFeatures },
        { title: "Для преподавателей", features: teacherFeatures },
      ].map((section, si) => (
        <section key={section.title} className={`py-20 ${si % 2 ? "bg-secondary/30" : ""}`}>
          <div className="container mx-auto px-6">
            <h2 className="text-3xl font-heading font-bold mb-12 text-center">{section.title}</h2>
            <div className="grid md:grid-cols-3 gap-6">
              {section.features.map((f) => (
                <button
                  key={f.title}
                  type="button"
                  onClick={() => setDetail({ title: f.title, body: f.body })}
                  className="text-left glass card-elevated rounded-2xl p-6 group hover:-translate-y-1 transition-all duration-300 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                    <f.icon className="w-6 h-6 text-primary" />
                  </div>
                  <h3 className="font-heading text-lg font-semibold mb-2">{f.title}</h3>
                  <p className="text-sm text-muted-foreground">{f.desc}</p>
                </button>
              ))}
            </div>
          </div>
        </section>
      ))}

      <section className="py-20">
        <div className="container mx-auto px-6 max-w-3xl">
          <h2 className="text-3xl font-heading font-bold text-center mb-12">Почему <span className="gradient-text">Mentora?</span></h2>
          <div className="glass card-elevated rounded-2xl overflow-hidden">
            <table className="w-full text-sm">
              <thead><tr className="border-b border-border">
                <th className="p-4 text-left font-medium text-muted-foreground">Функция</th>
                <th className="p-4 text-center font-medium gradient-text">Mentora</th>
                <th className="p-4 text-center font-medium text-muted-foreground">Другие</th>
              </tr></thead>
              <tbody>
                {[
                  "Роли и доступ", "Аналитика в реальном времени", "Современный интерфейс", "Задания и дедлайны",
                  "Встроенный чат", "Единые процессы",
                ].map((row) => (
                  <tr key={row} className="border-b border-border/50">
                    <td className="p-4">{row}</td>
                    <td className="p-4 text-center"><Check className="w-5 h-5 text-success mx-auto" /></td>
                    <td className="p-4 text-center text-muted-foreground">По-разному</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/50 py-8">
        <div className="container mx-auto px-6 text-center text-sm text-muted-foreground">
          © 2026 Mentora. <Link to="/" className="text-primary hover:underline ml-2">{t("common.home")}</Link>
        </div>
      </footer>
      <Dialog open={!!detail} onOpenChange={(o) => !o && setDetail(null)}>
        <DialogContent className="max-w-md">
          {detail ? (
            <DialogHeader>
              <DialogTitle>{detail.title}</DialogTitle>
              <DialogDescription className="text-left text-foreground/90 whitespace-pre-wrap leading-relaxed">
                {detail.body}
              </DialogDescription>
            </DialogHeader>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
