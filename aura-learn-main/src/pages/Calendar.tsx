import { DashboardLayout } from "@/components/DashboardLayout";
import { Calendar as CalendarIcon } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";

export default function Calendar() {
  const { data, isLoading } = useQuery({
    queryKey: ["events"],
    queryFn: async () => {
      const res = await api.get("/api/events/");
      return asList<{ id: number; title: string; starts_at: string }>(res.data);
    },
  });

  return (
    <DashboardLayout>
      <div className="space-y-4">
        <h1 className="text-2xl font-heading font-bold">Календарь</h1>
        <p className="text-muted-foreground text-sm max-w-xl">
          Здесь отображаются события курсов и дедлайны из вашего расписания.
        </p>
        <div className="glass card-elevated rounded-2xl p-8 flex flex-col items-center justify-center text-center text-muted-foreground">
          <CalendarIcon className="w-12 h-12 mb-4 text-primary/60" />
          {isLoading ? (
            <p className="text-sm">Загрузка событий...</p>
          ) : data && data.length > 0 ? (
            <ul className="w-full text-left space-y-2">
              {data.slice(0, 10).map((e) => (
                <li key={e.id} className="border border-border/40 rounded-lg px-3 py-2">
                  <p className="text-foreground text-sm font-medium">{e.title}</p>
                  <p className="text-xs">{new Date(e.starts_at).toLocaleString()}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm">Событий пока нет.</p>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
