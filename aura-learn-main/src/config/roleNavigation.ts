import {
  BarChart2,
  BookOpen,
  Calendar,
  CalendarDays,
  ClipboardList,
  GraduationCap,
  LayoutDashboard,
  MessageCircle,
  MessageSquare,
  PartyPopper,
  Settings,
  Users,
} from "lucide-react";
import type { ElementType } from "react";
import type { UserRole } from "@/components/AuthProvider";

export type RoleNavItem = {
  labelKey: string;
  href: string;
  icon: ElementType;
};

export const roleHomePath: Record<UserRole, string> = {
  admin: "/admin/dashboard",
  teacher: "/teacher/dashboard",
  student: "/student/dashboard",
};

export const roleNavigation: Record<UserRole, RoleNavItem[]> = {
  admin: [
    { labelKey: "nav.dashboard", href: "/admin/dashboard", icon: LayoutDashboard },
    { labelKey: "nav.users", href: "/admin/users", icon: Users },
    { labelKey: "nav.courses", href: "/admin/courses", icon: BookOpen },
    { labelKey: "nav.schedule", href: "/admin/schedule", icon: Calendar },
    { labelKey: "nav.events", href: "/admin/events", icon: PartyPopper },
    { labelKey: "nav.reports", href: "/admin/reports", icon: BarChart2 },
    { labelKey: "nav.support", href: "/admin/support", icon: MessageCircle },
    { labelKey: "nav.chat", href: "/admin/messages", icon: MessageSquare },
    { labelKey: "settings.title", href: "/admin/settings", icon: Settings },
  ],
  teacher: [
    { labelKey: "nav.dashboard", href: "/teacher/dashboard", icon: LayoutDashboard },
    { labelKey: "nav.myCourses", href: "/teacher/courses", icon: BookOpen },
    { labelKey: "nav.myStudents", href: "/teacher/students", icon: Users },
    { labelKey: "nav.assignments", href: "/teacher/assignments", icon: ClipboardList },
    { labelKey: "nav.analytics", href: "/teacher/analytics", icon: BarChart2 },
    { labelKey: "nav.schedule", href: "/teacher/schedule", icon: Calendar },
    { labelKey: "nav.chat", href: "/teacher/messages", icon: MessageSquare },
    { labelKey: "settings.title", href: "/teacher/settings", icon: Settings },
  ],
  student: [
    { labelKey: "nav.dashboard", href: "/student/dashboard", icon: LayoutDashboard },
    { labelKey: "nav.studentCourses", href: "/student/courses", icon: BookOpen },
    { labelKey: "nav.grades", href: "/student/grades", icon: GraduationCap },
    { labelKey: "nav.analytics", href: "/student/analytics", icon: BarChart2 },
    { labelKey: "nav.calendar", href: "/student/calendar", icon: CalendarDays },
    { labelKey: "nav.events", href: "/student/events", icon: CalendarDays },
    { labelKey: "nav.schedule", href: "/student/schedule", icon: Calendar },
    { labelKey: "nav.assignments", href: "/student/assignments", icon: ClipboardList },
    { labelKey: "nav.chat", href: "/student/messages", icon: MessageSquare },
    { labelKey: "settings.title", href: "/student/settings", icon: Settings },
  ],
};
