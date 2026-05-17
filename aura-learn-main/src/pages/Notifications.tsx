import { DashboardLayout } from "@/components/DashboardLayout";
import { Check, MessageSquare, BookOpen, AlertCircle, Settings } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const notifications = [
  { id: 1, type: "assignment", title: "Скоро дедлайн", desc: "Эссе по React Hooks — сегодня до 23:59", time: "1 ч назад", read: false, icon: AlertCircle },
  { id: 2, type: "message", title: "Новое сообщение от Сары Чен", desc: "Отличная работа над заданием! Есть пара замечаний…", time: "2 ч назад", read: false, icon: MessageSquare },
  { id: 3, type: "course", title: "Доступен новый урок", desc: "Основы веб-разработки: новая тема уже в курсе", time: "5 ч назад", read: false, icon: BookOpen },
  { id: 4, type: "system", title: "Плановое обслуживание", desc: "15 апр., 02:00–04:00 платформа будет недоступна", time: "Вчера", read: true, icon: Settings },
  { id: 5, type: "assignment", title: "Выставлена оценка", desc: "Отлично за лабораторную по дженерикам TypeScript", time: "Вчера", read: true, icon: AlertCircle },
  { id: 6, type: "message", title: "Ответ в обсуждении", desc: "Джеймс ответил в теме «Проектирование систем»", time: "2 дня назад", read: true, icon: MessageSquare },
];

const tabs = ["Все", "Непрочитанные", "Упоминания", "Системные"];

export default function Notifications() {
  const [activeTab, setActiveTab] = useState("Все");
  const [items, setItems] = useState(notifications);

  const filtered = items.filter((n) => {
    if (activeTab === "Непрочитанные") return !n.read;
    if (activeTab === "Системные") return n.type === "system";
    if (activeTab === "Упоминания") return n.type === "message";
    return true;
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-heading font-bold">Уведомления</h1>
          <button type="button" onClick={() => setItems(items.map((n) => ({ ...n, read: true })))} className="text-sm text-primary hover:underline flex items-center gap-1">
            <Check className="w-4 h-4" /> Прочитать все
          </button>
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
              {tabLabel === "Непрочитанные" ? (
                <span className="tab-badge">{items.filter((n) => !n.read).length}</span>
              ) : null}
            </button>
          ))}
        </div>

        <div className="space-y-2">
          {filtered.map((n) => (
            <div
              key={n.id}
              className={cn("glass rounded-xl p-4 flex items-start gap-4 cursor-pointer transition-all hover:bg-secondary/30", !n.read && "border-l-2 border-l-primary")}
            >
              <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0", !n.read ? "bg-primary/10" : "bg-secondary/50")}>
                <n.icon className={cn("w-5 h-5", !n.read ? "text-primary" : "text-muted-foreground")} />
              </div>
              <div className="flex-1 min-w-0">
                <p className={cn("text-sm", !n.read ? "font-semibold" : "font-medium")}>{n.title}</p>
                <p className="text-sm text-muted-foreground line-clamp-1">{n.desc}</p>
                <p className="text-xs text-muted-foreground mt-1">{n.time}</p>
              </div>
              {!n.read && <div className="w-2.5 h-2.5 rounded-full bg-primary flex-shrink-0 mt-2" />}
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
