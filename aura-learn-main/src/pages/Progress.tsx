import { DashboardLayout } from "@/components/DashboardLayout";
import { Flame, Clock } from "lucide-react";

export default function Progress() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-heading font-bold">Прогресс обучения</h1>
        <div className="grid md:grid-cols-3 gap-4">
          <div className="stat-card text-center">
            <div className="w-24 h-24 rounded-full border-4 border-primary mx-auto mb-3 flex items-center justify-center relative">
              <span className="text-2xl font-heading font-bold">72%</span>
              <svg className="absolute inset-0 -rotate-90" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="46" fill="none" stroke="hsl(var(--primary))" strokeWidth="8" strokeDasharray="289" strokeDashoffset="81" strokeLinecap="round" className="opacity-30" />
              </svg>
            </div>
            <p className="text-sm font-medium">Общий прогресс</p>
          </div>
          <div className="stat-card text-center">
            <Flame className="w-10 h-10 text-warning mx-auto mb-2" />
            <p className="text-2xl font-heading font-bold">23</p>
            <p className="text-sm text-muted-foreground">Дней подряд</p>
          </div>
          <div className="stat-card text-center">
            <Clock className="w-10 h-10 text-primary mx-auto mb-2" />
            <p className="text-2xl font-heading font-bold">47 ч</p>
            <p className="text-sm text-muted-foreground">За этот месяц</p>
          </div>
        </div>
        <div className="glass card-elevated rounded-2xl p-6">
          <h3 className="font-heading font-semibold mb-4">Прогресс по курсам</h3>
          {[
            { name: "Продвинутые паттерны React", progress: 72 },
            { name: "Основы веб-разработки", progress: 45 },
            { name: "Проектирование систем", progress: 28 },
            { name: "TypeScript углублённо", progress: 100 },
            { name: "Структуры данных", progress: 88 },
          ].map((c) => (
            <div key={c.name} className="flex items-center gap-4 py-3 border-b border-border/30 last:border-0">
              <span className="text-sm font-medium flex-1">{c.name}</span>
              <div className="w-48 h-2 bg-secondary rounded-full overflow-hidden">
                <div className="h-full gradient-bg rounded-full" style={{ width: `${c.progress}%` }} />
              </div>
              <span className="text-sm font-medium w-12 text-right">{c.progress}%</span>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
