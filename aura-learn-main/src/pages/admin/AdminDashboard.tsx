import { DashboardLayout } from "@/components/DashboardLayout";
import { StatCard } from "@/components/SharedUI";
import { Users, BookOpen, HeadphonesIcon } from "lucide-react";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";

export default function AdminDashboard() {
  const [usersCount, setUsersCount] = useState(0);
  const [courseCount, setCourseCount] = useState(0);
  const [ticketCount, setTicketCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    void Promise.all([
      api.get("/api/stats/users-count"),
      api.get("/api/stats/courses-count"),
      api.get("/api/stats/tickets-count"),
    ]).then(([u, c, t]) => {
      if (cancelled) return;
      setUsersCount(Number(u.data?.count || 0));
      setCourseCount(Number(c.data?.count || 0));
      setTicketCount(Number(t.data?.count || 0));
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <DashboardLayout>
      <div className="space-y-8">
        <h1 className="text-2xl font-heading font-bold">Панель администратора</h1>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 max-w-3xl">
          <StatCard label="Пользователи" value={usersCount} icon={Users} change="" trend="neutral" href="/admin/users" />
          <StatCard label="Активных курсов" value={courseCount} icon={BookOpen} change="" trend="neutral" href="/admin/courses" />
          <StatCard label="Обращения в поддержку" value={ticketCount} icon={HeadphonesIcon} change="" trend="neutral" href="/admin/support" />
        </div>
      </div>
    </DashboardLayout>
  );
}
