import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { useState } from "react";
import { GraduationCap, BookOpen, Users, BarChart3, Shield, Zap, ArrowRight, Moon, Sun } from "lucide-react";
import { useLanguage } from "@/components/LanguageProvider";
import { useTheme } from "@/components/ThemeProvider";
import { PublicAuthLinks } from "@/components/PublicAuthLinks";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const fadeUp = { hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } };

export default function Landing() {
  const { t } = useLanguage();
  const { resolvedTheme, setTheme } = useTheme();
  const isDark = resolvedTheme === "dark";
  const [featureDetail, setFeatureDetail] = useState<{ title: string; body: string } | null>(null);

  return (
    <motion.div
      className="min-h-screen bg-background"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <nav className="fixed top-0 w-full z-50 glass-strong">
        <div className="container mx-auto flex items-center justify-between h-16 px-6">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center">
              <GraduationCap className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-heading text-lg font-bold">Mentora</span>
          </Link>
          <div className="hidden md:flex items-center gap-8 text-sm text-muted-foreground">
            <Link to="/features" className="hover:text-foreground transition-colors">{t("pub.features")}</Link>
            <Link to="/about" className="hover:text-foreground transition-colors">{t("pub.about")}</Link>
            <Link to="/contact" className="hover:text-foreground transition-colors">{t("pub.contact")}</Link>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => setTheme(isDark ? "light" : "dark")}
              className="w-10 h-10 rounded-xl border border-border bg-card/70 hover:bg-secondary/60 transition-colors inline-flex items-center justify-center"
              aria-label={isDark ? "Включить светлую тему" : "Включить тёмную тему"}
              title={isDark ? "Светлая тема" : "Тёмная тема"}
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <PublicAuthLinks />
          </div>
        </div>
      </nav>

      <section className="relative pt-32 pb-20 overflow-hidden noise-overlay">
        <motion.div
          className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
        />
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-primary/10 rounded-full blur-[120px]" />
        <div className="container mx-auto px-6 relative z-10">
          <motion.div initial="hidden" animate="visible" variants={fadeUp} transition={{ duration: 0.6 }} className="text-center max-w-4xl mx-auto">
            <motion.div
              className="inline-flex items-center gap-2 bg-primary/10 border border-primary/20 rounded-full px-4 py-1.5 text-sm text-primary mb-6"
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
            >
              <Zap className="w-3.5 h-3.5" /> Курсы, задания и оценки в одном месте
            </motion.div>
            <h1 className="text-5xl md:text-7xl font-heading font-bold mb-6 leading-[1.1]">
              Учитесь <span className="gradient-text">без границ</span>
            </h1>
            <p className="text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
              Современная платформа для студентов, преподавателей и учебных заведений. Быстро, удобно и готово к будущему.
            </p>
            <div className="flex items-center justify-center gap-4">
              <Link to="/login" className="gradient-bg text-primary-foreground px-8 py-3.5 rounded-xl font-medium text-base hover:opacity-90 transition-opacity glow-primary inline-flex items-center gap-2">
                {t("common.signIn")} <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/features" className="px-8 py-3.5 rounded-xl font-medium text-base border border-border hover:bg-secondary/50 transition-all inline-flex items-center gap-2">
                Смотреть возможности
              </Link>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
            className="mt-16 flex flex-col items-center gap-4"
          >
            <img
              src="/mentora-logo.svg"
              alt="Mentora"
              className="w-40 h-40 sm:w-48 sm:h-48 drop-shadow-lg"
              width={192}
              height={192}
            />
            <p className="font-heading text-3xl sm:text-4xl font-bold tracking-tight lowercase">mentora</p>
          </motion.div>
        </div>
      </section>

      <section className="py-24">
        <div className="container mx-auto px-6">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-heading font-bold mb-4">Всё для <span className="gradient-text">успеха</span></h2>
            <p className="text-muted-foreground max-w-xl mx-auto">Инструменты для каждой роли в образовании</p>
          </div>
          <motion.div
            className="grid md:grid-cols-3 gap-6"
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.3 }}
          >
            {[
              {
                icon: BookOpen,
                title: "Структурированные курсы",
                desc: "Модули, материалы и задания с понятным прогрессом.",
                detail:
                  "Каждый курс делится на разделы и занятия: текст, файлы, видеоссылки и задания с дедлайнами. Студент видит прогресс, преподаватель — журнал сдач и комментарии.",
              },
              {
                icon: BarChart3,
                title: "Аналитика",
                desc: "Прогресс, вовлечённость и результаты наглядно.",
                detail:
                  "Панели для студента и преподавателя показывают активность, просрочки и загрузку по курсам. Администратор видит сводку по платформе.",
              },
              {
                icon: Users,
                title: "Совместная работа",
                desc: "Проекты и совместные задания с прозрачным прогрессом.",
                detail:
                  "Расписание по группам и мероприятия с записью. Роли студент, преподаватель и администратор разграничивают доступ.",
              },
              {
                icon: Shield,
                title: "Роли и доступ",
                desc: "Гибкие права для студентов, преподавателей и админов.",
                detail:
                  "Отдельные кабинеты и меню для каждой роли. Администратор управляет пользователями, курсами и расписанием.",
              },
              {
                icon: Zap,
                title: "Скорость",
                desc: "Современный стек и отзывчивый интерфейс.",
                detail:
                  "Интерфейс на React, быстрый REST API и чат с уведомлениями. Поддержка тёмной темы и адаптивной вёрстки.",
              },
            ].map((f) => (
              <button
                key={f.title}
                type="button"
                onClick={() => setFeatureDetail({ title: f.title, body: f.detail })}
                className="text-left glass card-elevated rounded-2xl p-6 group hover:-translate-y-1 transition-all duration-300 w-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <motion.div
                  className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors"
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.8, delay: 0.3 }}
                >
                  <f.icon className="w-6 h-6 text-primary" />
                </motion.div>
                <h3 className="font-heading text-lg font-semibold mb-2">{f.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
              </button>
            ))}
          </motion.div>
        </div>
      </section>

      <section className="py-24">
        <div className="container mx-auto px-6">
          <div className="gradient-bg rounded-3xl p-12 text-center relative overflow-hidden noise-overlay">
            <div className="relative z-10">
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-primary-foreground mb-4">Готовы менять обучение?</h2>
              <p className="text-primary-foreground/80 mb-8 max-w-lg mx-auto">Подключайтесь к платформе, которую уже используют учебные заведения.</p>
              <Link to="/login" className="inline-flex items-center gap-2 bg-background text-foreground px-8 py-3.5 rounded-xl font-medium hover:opacity-90 transition-opacity">
                Войти в систему <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-border/60 bg-card/30">
        <motion.div
          className="container mx-auto px-6 py-12"
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.3 }}
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-10 lg:gap-8">
            <div className="sm:col-span-2 lg:col-span-1">
              <Link to="/" className="inline-block rounded-lg outline-none ring-offset-background focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2">
                <div className="flex items-center gap-2 mb-4">
                  <motion.div
                    className="w-8 h-8 rounded-lg gradient-bg flex items-center justify-center"
                    initial={{ opacity: 0, y: 40 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.8, delay: 0.3 }}
                  >
                    <GraduationCap className="w-5 h-5 text-primary-foreground" />
                  </motion.div>
                  <span className="font-heading font-bold hover:text-primary transition-colors">Mentora</span>
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed hover:text-foreground/90 transition-colors">
                  Современная платформа для цифрового образования.
                </p>
              </Link>
            </div>
            <div>
              <h4 className="font-heading font-semibold text-sm mb-4 text-foreground">Разделы</h4>
              <ul className="space-y-3">
                <li>
                  <Link to="/features" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    Возможности
                  </Link>
                </li>
                <li>
                  <Link to="/about" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    О платформе
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-heading font-semibold text-sm mb-4 text-foreground">Связь</h4>
              <ul className="space-y-3">
                <li>
                  <Link to="/faq" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    Вопросы
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    Контакты
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <h4 className="font-heading font-semibold text-sm mb-4 text-foreground">Правовая информация</h4>
              <ul className="space-y-3">
                <li>
                  <Link to="/privacy" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    Конфиденциальность
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                    Условия
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="text-center text-sm text-muted-foreground pt-10 mt-10 border-t border-border/50">
            © 2024 Mentora. Все права защищены.
          </div>
        </motion.div>
      </footer>
      <Dialog open={!!featureDetail} onOpenChange={(o) => !o && setFeatureDetail(null)}>
        <DialogContent className="max-w-md">
          {featureDetail ? (
            <DialogHeader>
              <DialogTitle>{featureDetail.title}</DialogTitle>
              <DialogDescription className="text-left text-foreground/90 whitespace-pre-wrap leading-relaxed">
                {featureDetail.body}
              </DialogDescription>
            </DialogHeader>
          ) : null}
        </DialogContent>
      </Dialog>
    </motion.div>
  );
}
