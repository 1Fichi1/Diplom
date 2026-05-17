import { DashboardLayout } from "@/components/DashboardLayout";
import { CourseCard, EmptyState } from "@/components/SharedUI";
import { BookOpen, Search, SlidersHorizontal } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const courses = [
  { title: "Продвинутые паттерны React", instructor: "Сара Чен", progress: 72, category: "Фронтенд", students: 342 },
  { title: "Основы веб-разработки", instructor: "Преподаватель", progress: 45, category: "Разработка", students: 120 },
  { title: "Проектирование систем", instructor: "Алекс Ривера", progress: 28, category: "Архитектура", students: 890 },
  { title: "TypeScript углублённо", instructor: "Мария Сантос", progress: 100, category: "Фронтенд", students: 567 },
  { title: "Структуры данных и алгоритмы", instructor: "Проф. Ли", progress: 88, category: "Информатика", students: 2100 },
  { title: "Облачная архитектура (AWS)", instructor: "Джеймс Парк", progress: 15, category: "DevOps", students: 430 },
];

const tabs = ["Все", "В процессе", "Завершённые", "Архив"];

export default function MyCourses() {
  const [activeTab, setActiveTab] = useState("Все");

  const filtered = courses.filter((c) => {
    if (activeTab === "В процессе") return c.progress > 0 && c.progress < 100;
    if (activeTab === "Завершённые") return c.progress === 100;
    return true;
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-heading font-bold">Мои курсы</h1>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input type="text" placeholder="Поиск курсов…" className="h-10 pl-10 pr-4 rounded-xl bg-secondary/50 border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 w-56" />
            </div>
            <button type="button" className="h-10 px-3 rounded-xl border border-border hover:bg-secondary/50 transition-all" aria-label="Фильтры">
              <SlidersHorizontal className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="tabs-primary-row">
          {tabs.map((tabLabel) => (
            <button
              key={tabLabel}
              type="button"
              onClick={() => setActiveTab(tabLabel)}
              className={cn("tab-primary-btn", activeTab === tabLabel && "tab-primary-btn-active")}
            >
              {tabLabel}
            </button>
          ))}
        </div>

        {filtered.length ? (
          <div className="grid md:grid-cols-3 gap-4">
            {filtered.map((c) => (
              <CourseCard key={c.title} {...c} />
            ))}
          </div>
        ) : (
          <EmptyState icon={BookOpen} title="Курсы не найдены" description="Измените фильтры или запишитесь на новые курсы." />
        )}
      </div>
    </DashboardLayout>
  );
}
