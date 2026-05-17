export type GradingType = "pass_fail" | "points";

export type DeskAssignment = {
  id: string;
  title: string;
  course: string;
  courseId?: string;
  dueISO: string;
  dueDisplay: string;
  status: "pending" | "active" | "completed" | "draft";
  gradingType: GradingType;
  score?: number;
  maxScore?: number;
};

export const ASSIGNMENTS_SEED: DeskAssignment[] = [
  {
    id: "1",
    title: "Эссе по React Hooks",
    course: "Продвинутый React",
    courseId: "intro-web",
    dueISO: "2026-05-14",
    dueDisplay: "14 мая, 23:59",
    status: "pending",
    gradingType: "points",
    score: undefined,
    maxScore: 100,
  },
  {
    id: "2",
    title: "Практическое задание",
    course: "Основы веб-разработки",
    courseId: "intro-web",
    dueISO: "2026-05-18",
    dueDisplay: "18 мая, 18:00",
    status: "pending",
    gradingType: "pass_fail",
  },
  {
    id: "3",
    title: "Тест по БД",
    course: "Проектирование систем",
    courseId: "systems-design",
    dueISO: "2026-05-20",
    dueDisplay: "20 мая, 09:00",
    status: "active",
    gradingType: "points",
    maxScore: 50,
  },
  {
    id: "4",
    title: "Лаба: дженерики TypeScript",
    course: "TypeScript",
    courseId: "typescript-advanced",
    dueISO: "2026-05-10",
    dueDisplay: "10 мая",
    status: "completed",
    gradingType: "points",
    score: 82,
    maxScore: 100,
  },
  {
    id: "5",
    title: "CSS Grid",
    course: "Frontend",
    courseId: "intro-web",
    dueISO: "2026-05-08",
    dueDisplay: "8 мая",
    status: "completed",
    gradingType: "pass_fail",
  },
  {
    id: "6",
    title: "Документ по API",
    course: "Проектирование систем",
    courseId: "systems-design",
    dueISO: "2026-05-25",
    dueDisplay: "25 мая",
    status: "draft",
    gradingType: "points",
    maxScore: 100,
  },
];
