import { create } from "zustand";
import { api } from "@/lib/api";
import { asList } from "@/lib/asList";

export type AdminRole = "student" | "teacher" | "admin";

export type AdminUser = {
  id: string;
  fullName: string;
  username: string;
  email: string;
  role: AdminRole;
  registrationDate: string;
  courses: string[];
  accountStatus: "active" | "blocked" | "inactive" | "deleted";
};

export type SupportTicketStatus = "unread" | "read" | "completed" | "closed";

export type SupportTicket = {
  id: string;
  subject: string;
  senderName: string;
  senderEmail: string;
  dateSubmitted: string;
  status: SupportTicketStatus;
  message: string;
};

export type CourseStatus = "active" | "draft" | "archived";

export type AdminCourse = {
  id: string;
  slug?: string;
  title: string;
  description: string;
  teacherIds: string[];
  enrolledStudentIds: string[];
  studentCount: number;
  teacherCount: number;
  status: CourseStatus;
};

export type AdminGroup = {
  id: string;
  name: string;
  specialty: string;
  studentIds: string[];
};

export type AdminCreateUserInput = {
  firstName: string;
  lastName: string;
  email: string;
  username: string;
  role: AdminRole;
  password: string;
};

type AdminStoreState = {
  users: AdminUser[];
  courses: AdminCourse[];
  tickets: SupportTicket[];
  groups: AdminGroup[];
  loading: boolean;
  loaded: boolean;
  error: string | null;
  loadAll: () => Promise<void>;
  updateUser: (id: string, patch: Partial<Pick<AdminUser, "fullName" | "username" | "role">>) => Promise<void>;
  setUserBlocked: (id: string, blocked: boolean) => Promise<void>;
  setUserAccountStatus: (id: string, status: "ACTIVE" | "INACTIVE" | "BLOCKED" | "DELETED") => Promise<void>;
  deleteUser: (id: string) => void;
  addUser: (input: AdminCreateUserInput) => void;
  updateCourse: (id: string, patch: Partial<Omit<AdminCourse, "id">>) => void;
  deleteCourse: (id: string) => Promise<void>;
  removeStudentFromCourse: (courseId: string, studentId: string) => void;
  addStudentToCourse: (courseId: string, studentId: string) => void;
  addTeacherToCourse: (courseId: string, teacherId: string) => void;
  removeTeacherFromCourse: (courseId: string, teacherId: string) => void;
  addStudentToGroup: (groupId: string, studentId: string) => void;
  removeStudentFromGroup: (groupId: string, studentId: string) => void;
  setTicketStatus: (id: string, status: SupportTicketStatus) => void;
  deleteTicket: (id: string) => void;
  isEmailBlocked: (email: string) => boolean;
  addCourse: (input: {
    title: string;
    description: string;
    teacherIds: string[];
    status: "active" | "draft";
  }) => void;
  addGroup: (input: { name: string; specialty: string; studentIds: string[] }) => void;
};

function mapApiRole(r: string): AdminRole {
  const u = String(r || "").toUpperCase();
  if (u === "TEACHER") return "teacher";
  if (u === "ADMIN" || u === "MODERATOR") return "admin";
  return "student";
}

function mapAccountStatus(u: Record<string, unknown>): AdminUser["accountStatus"] {
  const st = String(u.account_status || "").toUpperCase();
  if (st === "BLOCKED") return "blocked";
  if (st === "INACTIVE") return "inactive";
  if (st === "DELETED") return "deleted";
  return "active";
}

function mapCourseStatus(s: string): CourseStatus {
  if (s === "DRAFT") return "draft";
  if (s === "ARCHIVED" || s === "SUSPENDED") return "archived";
  return "active";
}

export const useAdminMockStore = create<AdminStoreState>((set, get) => ({
  users: [],
  courses: [],
  tickets: [],
  groups: [],
  loading: false,
  loaded: false,
  error: null,
  loadAll: async () => {
    set({ loading: true, error: null });
    try {
      const [usersRes, coursesRes, ticketsRes, groupsRes] = await Promise.all([
        api.get("/api/users/"),
        api.get("/api/courses/"),
        api.get("/api/admin/tickets/"),
        api.get("/api/groups/"),
      ]);
      const users = asList<Record<string, unknown>>(usersRes.data).map((u) => ({
        id: String(u.id),
        fullName: String(u.full_name || u.username || u.email || ""),
        username: String(u.username || ""),
        email: String(u.email || ""),
        role: mapApiRole(String(u.role || "STUDENT")),
        registrationDate: String(u.date_joined || new Date().toISOString()),
        courses: [],
        accountStatus: mapAccountStatus(u),
      })) as AdminUser[];
      const courses = asList<Record<string, unknown>>(coursesRes.data).map((c) => {
        const tid = c.teacher_ids as string[] | undefined;
        const eid = c.enrolled_student_ids as string[] | undefined;
        const enrolledStudentIds = Array.isArray(eid) ? eid.map(String) : [];
        const teacherIds =
          Array.isArray(tid) && tid.length ? tid.map(String) : c.teacher ? [String(c.teacher)] : [];
        const sc = Number(c.student_count ?? c.active_enrollment_count);
        const tc = Number(c.teacher_count);
        return {
          id: String(c.id),
          slug: String(c.slug || ""),
          title: String(c.title || ""),
          description: String(c.description || ""),
          teacherIds,
          enrolledStudentIds,
          studentCount: Number.isFinite(sc) && sc >= 0 ? sc : enrolledStudentIds.length,
          teacherCount: Number.isFinite(tc) && tc >= 0 ? tc : teacherIds.length || (c.teacher ? 1 : 0),
          status: mapCourseStatus(String(c.status || "PUBLISHED")),
        } as AdminCourse;
      });
      const tickets = asList<Record<string, unknown>>(ticketsRes.data).map((t) => {
        const createdBy = t.created_by != null ? String(t.created_by) : "";
        const sender = createdBy ? users.find((u) => u.id === createdBy) : undefined;
        const guestName = String(t.guest_name || "").trim();
        const guestEmail = String(t.guest_email || "").trim();
        const st = String(t.status || "").toUpperCase();
        return {
          id: String(t.id),
          subject: String(t.subject || ""),
          senderName: guestName || sender?.fullName || "—",
          senderEmail: guestEmail || sender?.email || "—",
          dateSubmitted: String(t.created_at || new Date().toISOString()),
          status:
            st === "OPEN"
              ? "unread"
              : st === "IN_PROGRESS"
                ? "read"
                : st === "RESOLVED"
                  ? "completed"
                  : "closed",
          message: String(t.initial_body || ""),
        } as SupportTicket;
      });
      const groups = asList<Record<string, unknown>>(groupsRes.data).map((g) => ({
        id: String(g.id),
        name: String(g.name || ""),
        specialty: String(g.description || ""),
        studentIds: Array.isArray(g.student_ids) ? (g.student_ids as unknown[]).map(String) : [],
      })) as AdminGroup[];
      set({ users, courses, tickets, groups, loading: false, loaded: true, error: null });
    } catch (e) {
      set({
        loading: false,
        loaded: false,
        error: e instanceof Error ? e.message : "Failed to load",
      });
    }
  },
  updateUser: async (id, patch) => {
    await api.patch(`/api/admin/users/${id}/`, {
      full_name: patch.fullName,
      username: patch.username,
      role: patch.role?.toUpperCase(),
    });
    await get().loadAll();
  },
  setUserBlocked: (id, blocked) =>
    api.patch(`/api/admin/users/${id}/`, { account_status: blocked ? "BLOCKED" : "ACTIVE" }).then(() => get().loadAll()),
  setUserAccountStatus: (id, status) =>
    api.patch(`/api/admin/users/${id}/`, { account_status: status }).then(() => get().loadAll()),
  deleteUser: (id) => void api.delete(`/api/admin/users/${id}/`).then(() => get().loadAll()),
  addUser: (input: AdminCreateUserInput) => {
    const payload = {
      email: input.email.trim().toLowerCase(),
      username: input.username.trim(),
      full_name: `${input.firstName.trim()} ${input.lastName.trim()}`.trim(),
      password: input.password,
      role: input.role.toUpperCase(),
    };
    void api.post("/api/admin/users/", payload).then(() => get().loadAll());
  },
  updateCourse: (id, patch) => {
    const statusMap: Record<CourseStatus, string> = {
      active: "PUBLISHED",
      draft: "DRAFT",
      archived: "ARCHIVED",
    };
    const body: Record<string, unknown> = {};
    if (patch.title !== undefined) body.title = patch.title;
    if (patch.description !== undefined) body.description = patch.description;
    if (patch.status !== undefined) body.status = statusMap[patch.status];
    if (patch.teacherIds !== undefined) {
      const tid = patch.teacherIds[0];
      if (tid) body.teacher_id = tid;
    }
    if (patch.enrolledStudentIds !== undefined) body.enrolled_student_ids = patch.enrolledStudentIds;
    void api.patch(`/api/courses/${id}/`, body).then(() => get().loadAll());
  },
  deleteCourse: async (id) => {
    await api.delete(`/api/courses/${id}/`);
    await get().loadAll();
  },
  removeStudentFromCourse: (courseId, studentId) => {
    const next = get().courses.find((c) => c.id === courseId);
    if (!next) return;
    const enrolledStudentIds = next.enrolledStudentIds.filter((sid) => sid !== studentId);
    get().updateCourse(courseId, { enrolledStudentIds });
  },
  addStudentToCourse: (courseId, studentId) => {
    const next = get().courses.find((c) => c.id === courseId);
    if (!next || next.enrolledStudentIds.includes(studentId)) return;
    get().updateCourse(courseId, { enrolledStudentIds: [...next.enrolledStudentIds, studentId] });
  },
  addTeacherToCourse: (courseId, teacherId) => {
    void get().updateCourse(courseId, { teacherIds: [teacherId] });
  },
  removeTeacherFromCourse: (courseId, teacherId) => {
    const c = get().courses.find((x) => x.id === courseId);
    if (!c) return;
    const teacherIds = c.teacherIds.filter((t) => t !== teacherId);
    if (teacherIds.length === 0) return;
    get().updateCourse(courseId, { teacherIds });
  },
  addStudentToGroup: (groupId, studentId) =>
    void api
      .post(`/api/groups/${groupId}/students/`, { studentId })
      .then(() => get().loadAll()),
  removeStudentFromGroup: (groupId, studentId) =>
    void api.delete(`/api/groups/${groupId}/students/${studentId}/`).then(() => get().loadAll()),
  setTicketStatus: (id, status) =>
    void api
      .patch(`/api/admin/tickets/${id}/`, {
        status:
          status === "unread"
            ? "OPEN"
            : status === "read"
              ? "IN_PROGRESS"
              : status === "completed"
                ? "RESOLVED"
                : "CLOSED",
      })
      .then(() => get().loadAll()),
  deleteTicket: (id) => set((s) => ({ tickets: s.tickets.filter((t) => t.id !== id) })),
  isEmailBlocked: (email) => {
    const e = email.trim().toLowerCase();
    return get().users.some((u) => u.email.toLowerCase() === e && u.accountStatus === "blocked");
  },
  addCourse: (input) => {
    void api
      .post("/api/admin/courses/", {
        title: input.title.trim(),
        slug: input.title
          .trim()
          .toLowerCase()
          .replace(/[^\w]+/g, "-")
          .replace(/^-+|-+$/g, "") || "course",
        description: input.description.trim(),
        status: input.status === "draft" ? "DRAFT" : "PUBLISHED",
        teacher_id: input.teacherIds[0] ?? null,
      })
      .then(() => get().loadAll());
  },
  addGroup: (input) => {
    void api
      .post("/api/groups/", {
        name: input.name.trim(),
        description: input.specialty.trim(),
        student_ids: [...new Set(input.studentIds)],
      })
      .then(() => get().loadAll());
  },
}));
