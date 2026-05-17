import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";

export function useCourses() {
  return useQuery({
    queryKey: ["courses"],
    queryFn: async () => {
      const { data } = await api.get("/api/courses/");
      return asList(data);
    },
  });
}

export function useMyEnrollments() {
  return useQuery({
    queryKey: ["my-courses"],
    queryFn: async () => {
      const { data } = await api.get("/api/my-courses/");
      return asList(data);
    },
  });
}
