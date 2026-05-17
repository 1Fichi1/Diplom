import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { GraduationCap, Target, Heart, Lightbulb } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { PublicAuthLinks } from "@/components/PublicAuthLinks";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const VALUE_BLOCKS = [
  {
    icon: Target,
    title: "Целенаправленность",
    desc: "Каждая функция — для учебы и преподавания.",
    detail:
      "Мы не перегружаем интерфейс лишним: курсы, задания, расписание, общение и аналитика связаны одной логикой учебного процесса. Преподаватель и студент видят только то, что нужно для занятий и контроля прогресса.",
  },
  {
    icon: Heart,
    title: "Инклюзивность",
    desc: "Единая платформа для разных форматов обучения.",
    detail:
      "Очная, смешанная и дистанционная модели поддерживаются одинаково: доступ с разных устройств, тёмная тема, понятная навигация по ролям. Платформа масштабируется от небольших групп до потоков и факультетов.",
  },
  {
    icon: Lightbulb,
    title: "Инновации",
    desc: "Развиваем возможности LMS вместе с вами.",
    detail:
      "Современный стек (React, быстрый API, уведомления в реальном времени) позволяет быстро добавлять сценарии: от расписания и календаря до отчётов и интеграций. Обратная связь администраторов и преподавателей напрямую влияет на дорожную карту.",
  },
] as const;

export default function About() {
  const { t } = useLanguage();
  const [detail, setDetail] = useState<{ title: string; body: string } | null>(null);

  return (
    <div className="min-h-screen bg-background">
      <nav className="fixed top-0 w-full z-50 glass-strong">
        <div className="container mx-auto flex items-center justify-between h-16 px-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-heading text-lg font-bold">Mentora</span>
          </Link>
          <PublicAuthLinks />
        </div>
      </nav>

      <section className="pt-32 pb-16 relative noise-overlay">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <div className="container mx-auto px-6 relative z-10 text-center">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <h1 className="text-4xl md:text-6xl font-heading font-bold mb-6">
              Наша <span className="gradient-text">миссия</span>
            </h1>
            <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
              Образование должно быть доступным и эффективным. Mentora помогает вузам и школам достигать этого в цифровой среде.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-20">
        <div className="container mx-auto px-6 grid md:grid-cols-3 gap-6">
          {VALUE_BLOCKS.map((v) => (
            <button
              key={v.title}
              type="button"
              onClick={() => setDetail({ title: v.title, body: v.detail })}
              className="text-left glass card-elevated rounded-2xl p-6 text-center md:text-left group hover:-translate-y-1 transition-all duration-300 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mx-auto md:mx-0 mb-4 group-hover:bg-primary/20 transition-colors">
                <v.icon className="w-6 h-6 text-primary" />
              </div>
              <h3 className="font-heading text-lg font-semibold mb-2">{v.title}</h3>
              <p className="text-sm text-muted-foreground">{v.desc}</p>
              <p className="text-xs text-primary mt-3 opacity-0 group-hover:opacity-100 transition-opacity">Подробнее</p>
            </button>
          ))}
        </div>
      </section>

      <footer className="border-t border-border/50 py-8">
        <div className="container mx-auto px-6 text-center text-sm text-muted-foreground">
          © 2026 Mentora.{" "}
          <Link to="/" className="text-primary hover:underline ml-2">
            {t("common.home")}
          </Link>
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
