import { DashboardLayout } from "@/components/DashboardLayout";
import { Award, Download, Share2 } from "lucide-react";
import { StatusBadge } from "@/components/SharedUI";

const certs = [
  { title: "Продвинутые паттерны React", date: "мар. 2026", status: "completed" as const },
  { title: "TypeScript углублённо", date: "фев. 2026", status: "completed" as const },
  { title: "Структуры данных и алгоритмы", date: "янв. 2026", status: "completed" as const },
  { title: "Основы веб-разработки", date: "В процессе", status: "pending" as const },
  { title: "Проектирование систем", date: "В процессе", status: "pending" as const },
];

export default function Certificates() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <h1 className="text-2xl font-heading font-bold">Сертификаты</h1>
        <div className="grid md:grid-cols-3 gap-4">
          {certs.map((c) => (
            <div key={c.title} className="glass card-elevated rounded-2xl overflow-hidden group hover:-translate-y-1 transition-all duration-300">
              <div className="h-32 gradient-bg flex items-center justify-center relative noise-overlay">
                <Award className="w-12 h-12 text-primary-foreground/80 relative z-10" />
              </div>
              <div className="p-4">
                <h3 className="font-heading font-semibold text-sm mb-1">{c.title}</h3>
                <p className="text-xs text-muted-foreground mb-3">{c.date}</p>
                <div className="flex items-center justify-between">
                  <StatusBadge status={c.status}>{c.status === "completed" ? "Получен" : "В процессе"}</StatusBadge>
                  {c.status === "completed" && (
                    <div className="flex gap-1">
                      <button type="button" className="w-8 h-8 rounded-lg hover:bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground" aria-label="Скачать">
                        <Download className="w-4 h-4" />
                      </button>
                      <button type="button" className="w-8 h-8 rounded-lg hover:bg-secondary/50 flex items-center justify-center text-muted-foreground hover:text-foreground" aria-label="Поделиться">
                        <Share2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
}
