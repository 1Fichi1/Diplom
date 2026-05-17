import { api } from "@/lib/api";

export type AdminStatsUsers = { students: number; teachers: number; admins: number; count: number };
export type AdminStatsCount = { count: number };
export type AdminSubmissionsByDay = { items: Array<{ day: string; count: number }> };

export async function fetchUsersCount(): Promise<AdminStatsUsers> {
  const { data } = await api.get<AdminStatsUsers>("/api/stats/users-count");
  return data;
}

export async function fetchCoursesCount(): Promise<AdminStatsCount> {
  const { data } = await api.get<AdminStatsCount>("/api/stats/courses-count");
  return data;
}

export async function fetchTicketsCount(): Promise<AdminStatsCount> {
  const { data } = await api.get<AdminStatsCount>("/api/stats/tickets-count");
  return data;
}

export async function fetchSubmissionsByDay(days = 7): Promise<AdminSubmissionsByDay> {
  const { data } = await api.get<AdminSubmissionsByDay>("/api/stats/submissions-by-day", { params: { days } });
  return data;
}
