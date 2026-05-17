import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/components/AuthProvider";
import { LanguageProvider } from "@/components/LanguageProvider";
import { RoleRoute } from "@/components/RoleRoute";

import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/auth/ForgotPassword";
import ForgotPasswordVerify from "./pages/auth/ForgotPasswordVerify";
import ForgotPasswordReset from "./pages/auth/ForgotPasswordReset";
import About from "./pages/About";
import Features from "./pages/Features";
import Contact from "./pages/Contact";
import Support from "./pages/Support";
import FAQ from "./pages/FAQ";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import Dashboard from "./pages/Dashboard";
import Grades from "./pages/Grades";
import Schedule from "./pages/Schedule";
import Assignments from "./pages/Assignments";
import Settings from "./pages/Settings";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminUsers from "./pages/admin/AdminUsers";
import AdminUserDetail from "./pages/admin/AdminUserDetail";
import AdminSupport from "./pages/admin/AdminSupport";
import AdminCourses from "./pages/admin/AdminCourses";
import AdminCourseManage from "./pages/admin/AdminCourseManage";
import AdminReports from "./pages/admin/AdminReports";
import AdminEvents from "./pages/admin/AdminEvents";
import TeacherCourses from "./pages/teacher/TeacherCourses";
import TeacherStudents from "./pages/teacher/TeacherStudents";
import TeacherCourseManage from "./pages/teacher/TeacherCourseManage";
import TeacherAnalytics from "./pages/teacher/TeacherAnalytics";
import StudentCourses from "./pages/student/StudentCourses";
import StudentCourseDetail from "./pages/student/StudentCourseDetail";
import StudentCalendar from "./pages/student/StudentCalendar";
import StudentEvents from "./pages/student/StudentEvents";
import StudentAnalytics from "./pages/student/StudentAnalytics";
import MessagesPage from "./pages/MessagesPage";
import NotFound from "./pages/NotFound";
import RoleDashboardRedirect from "./pages/RoleDashboardRedirect";

const queryClient = new QueryClient();

const App = () => (
  <LanguageProvider>
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <AuthProvider>
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/forgot-password/verify" element={<ForgotPasswordVerify />} />
                <Route path="/forgot-password/reset" element={<ForgotPasswordReset />} />
                <Route path="/about" element={<About />} />
                <Route path="/features" element={<Features />} />
                <Route path="/contact" element={<Contact />} />
                <Route path="/support" element={<Support />} />
                <Route path="/faq" element={<FAQ />} />
                <Route path="/privacy" element={<Privacy />} />
                <Route path="/terms" element={<Terms />} />
                <Route path="/dashboard" element={<RoleDashboardRedirect />} />

                <Route
                  path="/admin"
                  element={
                    <RoleRoute allow={["admin"]}>
                      <Navigate to="/admin/dashboard" replace />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/dashboard"
                  element={
                    <RoleRoute allow={["admin"]}>
                      <AdminDashboard />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <RoleRoute allow={["admin"]}>
                      <AdminUsers />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/users/:userId"
                  element={
                    <RoleRoute allow={["admin"]}>
                      <AdminUserDetail />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/messages"
                  element={
                    <RoleRoute allow={["admin"]}>
                      <MessagesPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/support"
                  element={
                    <RoleRoute allow={["admin"]}>
                      <AdminSupport />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/courses/:courseId/manage/lectures/:lectureId"
                  element={
                    <RoleRoute allow={["admin"]}>
                      <AdminCourseManage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/courses/:courseId/manage/assignments/:assignmentId/review/:studentId"
                  element={
                    <RoleRoute allow={["admin"]}>
                      <AdminCourseManage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/courses/:courseId/manage/assignments/:assignmentId"
                  element={
                    <RoleRoute allow={["admin"]}>
                      <AdminCourseManage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/courses/:courseId/manage"
                  element={
                    <RoleRoute allow={["admin"]}>
                      <AdminCourseManage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/courses"
                  element={
                    <RoleRoute allow={["admin"]}>
                      <AdminCourses />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/schedule"
                  element={
                    <RoleRoute allow={["admin"]}>
                      <Schedule />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/events"
                  element={
                    <RoleRoute allow={["admin"]}>
                      <AdminEvents />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/reports"
                  element={
                    <RoleRoute allow={["admin"]}>
                      <AdminReports />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/admin/settings"
                  element={
                    <RoleRoute allow={["admin"]}>
                      <Settings />
                    </RoleRoute>
                  }
                />

                <Route
                  path="/teacher"
                  element={
                    <RoleRoute allow={["teacher"]}>
                      <Navigate to="/teacher/dashboard" replace />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/teacher/dashboard"
                  element={
                    <RoleRoute allow={["teacher"]}>
                      <Dashboard />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/teacher/schedule"
                  element={
                    <RoleRoute allow={["teacher"]}>
                      <Schedule />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/teacher/students"
                  element={
                    <RoleRoute allow={["teacher"]}>
                      <TeacherStudents />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/teacher/courses"
                  element={
                    <RoleRoute allow={["teacher"]}>
                      <TeacherCourses />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/teacher/courses/:courseId/manage/lectures/:lectureId"
                  element={
                    <RoleRoute allow={["teacher"]}>
                      <TeacherCourseManage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/teacher/courses/:courseId/manage/assignments/:assignmentId/review/:studentId"
                  element={
                    <RoleRoute allow={["teacher"]}>
                      <TeacherCourseManage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/teacher/courses/:courseId/manage/assignments/:assignmentId"
                  element={
                    <RoleRoute allow={["teacher"]}>
                      <TeacherCourseManage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/teacher/courses/:courseId/manage"
                  element={
                    <RoleRoute allow={["teacher"]}>
                      <TeacherCourseManage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/teacher/settings"
                  element={
                    <RoleRoute allow={["teacher"]}>
                      <Settings />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/teacher/assignments"
                  element={
                    <RoleRoute allow={["teacher"]}>
                      <Assignments />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/teacher/analytics"
                  element={
                    <RoleRoute allow={["teacher"]}>
                      <TeacherAnalytics />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/teacher/messages"
                  element={
                    <RoleRoute allow={["teacher"]}>
                      <MessagesPage />
                    </RoleRoute>
                  }
                />

                <Route
                  path="/student"
                  element={
                    <RoleRoute allow={["student"]}>
                      <Navigate to="/student/dashboard" replace />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/student/dashboard"
                  element={
                    <RoleRoute allow={["student"]}>
                      <Dashboard />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/student/settings"
                  element={
                    <RoleRoute allow={["student"]}>
                      <Settings />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/student/grades"
                  element={
                    <RoleRoute allow={["student"]}>
                      <Grades />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/student/analytics"
                  element={
                    <RoleRoute allow={["student"]}>
                      <StudentAnalytics />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/student/messages"
                  element={
                    <RoleRoute allow={["student"]}>
                      <MessagesPage />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/student/schedule"
                  element={
                    <RoleRoute allow={["student"]}>
                      <Schedule />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/student/events"
                  element={
                    <RoleRoute allow={["student"]}>
                      <StudentEvents />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/student/calendar"
                  element={
                    <RoleRoute allow={["student"]}>
                      <StudentCalendar />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/student/assignments"
                  element={
                    <RoleRoute allow={["student"]}>
                      <Assignments />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/student/courses"
                  element={
                    <RoleRoute allow={["student"]}>
                      <StudentCourses />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/student/courses/:courseId"
                  element={
                    <RoleRoute allow={["student"]}>
                      <StudentCourseDetail />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/student/courses/:courseId/lectures/:lectureId"
                  element={
                    <RoleRoute allow={["student"]}>
                      <StudentCourseDetail />
                    </RoleRoute>
                  }
                />
                <Route
                  path="/student/courses/:courseId/assignments/:assignmentId"
                  element={
                    <RoleRoute allow={["student"]}>
                      <StudentCourseDetail />
                    </RoleRoute>
                  }
                />

                <Route path="*" element={<NotFound />} />
              </Routes>
            </AuthProvider>
          </BrowserRouter>
        </TooltipProvider>
      </QueryClientProvider>
    </ThemeProvider>
  </LanguageProvider>
);

export default App;
