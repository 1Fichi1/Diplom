import { DashboardLayout } from "@/components/DashboardLayout";
import { StatusBadge } from "@/components/SharedUI";
import { Camera, MapPin, Calendar, BookOpen, Award, ClipboardList, Trophy, Flame, Star, MessageCircle, Target } from "lucide-react";

export default function Profile() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="glass card-elevated rounded-2xl overflow-hidden">
          <div className="h-40 gradient-bg relative noise-overlay">
            <button type="button" className="absolute top-4 right-4 glass rounded-lg px-3 py-1.5 text-xs text-primary-foreground/80 flex items-center gap-1">
              <Camera className="w-3 h-3" /> Сменить обложку
            </button>
          </div>
          <div className="px-6 pb-6 relative">
            <div className="w-24 h-24 rounded-2xl gradient-bg flex items-center justify-center text-3xl font-bold text-primary-foreground border-4 border-card -mt-12 relative z-10">
              А
            </div>
            <div className="mt-4 flex items-start justify-between">
              <div>
                <h1 className="text-xl font-heading font-bold">Алексей Иванов</h1>
                <p className="text-sm text-muted-foreground flex items-center gap-2 mt-1">
                  <MapPin className="w-3.5 h-3.5" /> Москва
                  <span className="text-border">•</span>
                  <Calendar className="w-3.5 h-3.5" /> С янв. 2024
                </p>
                <div className="mt-2">
                  <StatusBadge status="active">Студент</StatusBadge>
                </div>
              </div>
              <button type="button" className="px-4 py-2 rounded-xl border border-border text-sm font-medium hover:bg-secondary/50 transition-all">
                Редактировать профиль
              </button>
            </div>
            <p className="text-sm text-muted-foreground mt-4 max-w-2xl">
              Студент. Интересуюсь проектированием систем и веб-разработкой. Учусь на платформе Mentora.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-4">
          {[
            { icon: BookOpen, label: "Курсы", value: "12" },
            { icon: ClipboardList, label: "Задания", value: "48" },
            { icon: Award, label: "Сертификаты", value: "5" },
            { icon: Calendar, label: "Серия дней", value: "23" },
          ].map((s) => (
            <div key={s.label} className="stat-card text-center">
              <s.icon className="w-6 h-6 text-primary mx-auto mb-2" />
              <p className="text-lg font-heading font-bold">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>

        <div className="glass card-elevated rounded-2xl p-6">
          <h3 className="font-heading font-semibold mb-4">Активность</h3>
          <div className="grid grid-cols-[repeat(52,1fr)] gap-1">
            {Array(364)
              .fill(0)
              .map((_, i) => (
                <div key={i} className="w-full aspect-square rounded-sm" style={{ backgroundColor: `hsl(var(--primary) / ${Math.random() * 0.6 + 0.05})` }} />
              ))}
          </div>
        </div>

        <div className="glass card-elevated rounded-2xl p-6">
          <h3 className="font-heading font-semibold mb-4">Достижения</h3>
          <div className="grid grid-cols-6 gap-4">
            {[
              { Icon: Trophy, title: "Топ студент" },
              { Icon: Flame, title: "7 дней подряд" },
              { Icon: Star, title: "Первая отличная" },
              { Icon: BookOpen, title: "10 курсов" },
              { Icon: MessageCircle, title: "Помощник" },
              { Icon: Target, title: "Идеальный балл" },
            ].map((b) => (
              <div key={b.title} className="text-center glass rounded-xl p-3">
                <b.Icon className="w-8 h-8 mx-auto text-primary" />
                <p className="text-xs text-muted-foreground mt-1">{b.title}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
