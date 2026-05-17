import { create } from "zustand";

export type UiRole = "student" | "teacher" | "admin";

export type ApiUser = {
  id: string;
  email: string;
  username: string;
  first_name?: string;
  last_name?: string;
  full_name: string;
  role: string;
  bio?: string;
  language?: string;
  study_groups?: { id: string; name: string }[];
  enrolled_courses?: { id: string; title: string; status?: string }[];
  teaching_courses?: { id: string; title: string; status?: string }[];
};

function toUiRole(role: string): UiRole {
  const r = role?.toUpperCase();
  if (r === "TEACHER") return "teacher";
  if (r === "ADMIN" || r === "MODERATOR") return "admin";
  return "student";
}

type AuthState = {
  user: ApiUser | null;
  isAuthenticated: boolean;
  uiRole: UiRole;
  /** False until first `/api/users/me/` bootstrap completes (or fails). */
  authHydrated: boolean;
  setFromUser: (user: ApiUser | null) => void;
  setAuthHydrated: (v: boolean) => void;
  logout: () => void;
};

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: false,
  uiRole: "student",
  authHydrated: false,
  setFromUser: (user) =>
    set({
      user,
      isAuthenticated: !!user,
      uiRole: user ? toUiRole(user.role) : "student",
    }),
  setAuthHydrated: (v) => set({ authHydrated: v }),
  logout: () => set({ user: null, isAuthenticated: false, uiRole: "student", authHydrated: true }),
}));
