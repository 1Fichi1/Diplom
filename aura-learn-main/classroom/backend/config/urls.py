from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from django.views.generic import RedirectView
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView
from rest_framework.routers import DefaultRouter
from rest_framework_simplejwt.views import TokenRefreshView

from apps.administration import views as adminv
from apps.analytics import views as analyticsv
from apps.assignments import views as assignv
from apps.calendar_events import community_views as communityv
from apps.calendar_events import platform_schedule_views as schedulev
from apps.calendar_events import views as calv
from apps.certificates import views as certv
from apps.chat import views as chatv
from apps.courses import views as coursev
from apps.discussions import views as discv
from apps.materials import views as matv
from apps.notifications import views as notifv
from apps.users import views as userv

router = DefaultRouter()
router.register(r"courses", coursev.CourseViewSet, basename="course")
router.register(r"categories", coursev.CategoryViewSet, basename="category")

urlpatterns = [
    path("", RedirectView.as_view(url="/api/docs/", permanent=False)),
    path("admin/", admin.site.urls),
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path("api/docs/", SpectacularSwaggerView.as_view(url_name="schema"), name="swagger"),
    path("api/auth/login/", userv.LoginView.as_view(), name="token_obtain_pair"),
    path("api/auth/register/", userv.PublicRegisterView.as_view()),
    path("api/contact/", adminv.GuestContactCreateView.as_view()),
    path("api/auth/recovery/request/", userv.RecoveryCodeRequestView.as_view()),
    path("api/auth/recovery/verify/", userv.RecoveryCodeVerifyView.as_view()),
    path("api/auth/recovery/reset/", userv.RecoveryPasswordResetView.as_view()),
    path("api/auth/token/refresh/", TokenRefreshView.as_view(), name="token_refresh"),
    path("api/auth/logout/", userv.LogoutView.as_view()),
    path("api/auth/me/", userv.MeView.as_view()),
    path("api/users/me/", userv.MeView.as_view()),
    path("api/users/", adminv.AdminAllUsersListView.as_view()),
    path("api/auth/password/reset/", userv.PasswordResetRequestView.as_view()),
    path("api/auth/password/reset/confirm/", userv.PasswordResetConfirmView.as_view()),
    path("api/auth/email/verify/", userv.EmailVerifyView.as_view()),
    path("api/auth/email/resend/", userv.EmailResendView.as_view()),
    path("api/users/<uuid:pk>/", userv.UserDetailView.as_view()),
    path("api/users/<uuid:pk>/profile/", userv.UserProfileView.as_view()),
    path("api/users/<uuid:pk>/activity/", userv.UserActivityView.as_view()),
    path("api/courses/<uuid:pk>/", coursev.CourseAdminHubDetailView.as_view()),
    path("api/groups/", coursev.StudyGroupListCreateView.as_view()),
    path("api/groups/<uuid:pk>/", coursev.StudyGroupDetailView.as_view()),
    path("api/groups/<uuid:pk>/students/", coursev.StudyGroupStudentAddView.as_view()),
    path(
        "api/groups/<uuid:pk>/students/<uuid:student_id>/",
        coursev.StudyGroupStudentRemoveView.as_view(),
    ),
    path("api/groups/<uuid:pk>/schedule/", schedulev.StudyGroupScheduleView.as_view()),
    path("api/", include(router.urls)),
    path("api/my-courses/", coursev.MyCoursesView.as_view()),
    path("api/teacher/courses/", coursev.TeacherCoursesView.as_view()),
    path("api/teacher/stats/", coursev.TeacherStatsView.as_view()),
    path("api/teacher/roster/", coursev.TeacherRosterView.as_view()),
    path("api/teacher/students-directory/", userv.TeacherStudentDirectoryView.as_view()),
    path("api/staff/user-directory/", userv.StaffUserDirectoryView.as_view()),
    path(
        "api/courses/<slug:slug>/students/",
        coursev.TeacherAddStudentEnrollmentView.as_view(),
    ),
    path(
        "api/courses/<slug:slug>/students/<uuid:student_id>/",
        coursev.TeacherRemoveStudentEnrollmentView.as_view(),
    ),
    path("api/upload/", matv.MediaUploadView.as_view()),
    path("api/courses/<slug:slug>/lectures/", matv.CourseLectureCreateView.as_view()),
    path(
        "api/courses/<slug:slug>/lectures/<int:lecture_id>/",
        matv.CourseLessonDestroyView.as_view(),
    ),
    path("api/courses/<slug:slug>/sections/", coursev.CourseSectionListCreateView.as_view()),
    path("api/courses/<slug:slug>/sections/reorder/", coursev.SectionReorderView.as_view()),
    path(
        "api/courses/<slug:slug>/sections/<int:section_id>/",
        coursev.CourseSectionDetailView.as_view(),
    ),
    path("api/sections/<int:section_id>/lessons/", matv.SectionLessonListCreateView.as_view()),
    path("api/lessons/<int:pk>/", matv.LessonDetailView.as_view()),
    path("api/lessons/<int:pk>/complete/", matv.LessonCompleteView.as_view()),
    path("api/lessons/reorder/", matv.LessonReorderView.as_view()),
    path("api/courses/<slug:slug>/assignments/", assignv.CourseAssignmentListCreateView.as_view()),
    path("api/assignments/<int:pk>/", assignv.AssignmentDetailView.as_view()),
    path("api/assignments/<int:pk>/submissions/", assignv.AssignmentSubmissionsListView.as_view()),
    path("api/assignments/<int:pk>/submit/", assignv.AssignmentSubmitView.as_view()),
    path("api/assignments/<int:pk>/my-submission/", assignv.MySubmissionView.as_view()),
    path("api/submissions/<int:pk>/", assignv.SubmissionDetailView.as_view()),
    path("api/submissions/<int:pk>/files/", assignv.SubmissionAttachmentCreateView.as_view()),
    path("api/submissions/<int:pk>/grade/", assignv.SubmissionGradeView.as_view()),
    path("api/my-submissions/", assignv.MySubmissionsView.as_view()),
    path("api/student/stats/", assignv.StudentStatsView.as_view()),
    path("api/grades/", assignv.GradesListView.as_view()),
    path("api/teacher/gradebook/<slug:course_slug>/", assignv.TeacherGradebookView.as_view()),
    path("api/courses/<slug:slug>/forums/", discv.CourseForumListCreateView.as_view()),
    path("api/forums/<int:forum_id>/threads/", discv.ForumThreadListCreateView.as_view()),
    path("api/threads/<int:pk>/", discv.ThreadDetailView.as_view()),
    path("api/threads/<int:pk>/pin/", discv.ThreadPinView.as_view()),
    path("api/threads/<int:pk>/lock/", discv.ThreadLockView.as_view()),
    path("api/threads/<int:pk>/replies/", discv.ThreadReplyListCreateView.as_view()),
    path("api/threads/<int:pk>/vote/", discv.ThreadVoteView.as_view()),
    path("api/replies/<int:pk>/", discv.ReplyDetailView.as_view()),
    path("api/chat/direct/", chatv.ChatDirectEnsureView.as_view()),
    path("api/chat/rooms/", chatv.ChatRoomListCreateView.as_view()),
    path("api/chat/rooms/<int:pk>/", chatv.ChatRoomDetailView.as_view()),
    path("api/chat/rooms/<int:room_id>/messages/", chatv.ChatMessageListCreateView.as_view()),
    path("api/chat/rooms/<int:room_id>/read/", chatv.ChatRoomReadView.as_view()),
    path("api/chat/messages/<int:pk>/", chatv.ChatMessageDeleteView.as_view()),
    path("api/notifications/", notifv.NotificationListView.as_view()),
    path("api/notifications/mark-read/", notifv.NotificationMarkReadView.as_view()),
    path("api/notifications/<int:pk>/read/", notifv.NotificationReadOneView.as_view()),
    path("api/notifications/<int:pk>/", notifv.NotificationDeleteView.as_view()),
    path("api/notifications/unread-count/", notifv.UnreadCountView.as_view()),
    path("api/events/", calv.EventListCreateView.as_view()),
    path("api/events/upcoming/", calv.UpcomingEventsView.as_view()),
    path("api/events/<int:pk>/", calv.EventDetailView.as_view()),
    path("api/community-events/<int:pk>/register/", communityv.CommunityEventRegisterView.as_view()),
    path(
        "api/community-events/<int:pk>/attendees/<uuid:student_id>/",
        communityv.CommunityEventAdminAttendeeRemoveView.as_view(),
    ),
    path("api/community-events/<int:pk>/attendees/", communityv.CommunityEventAdminAttendeeView.as_view()),
    path("api/community-events/<int:pk>/", communityv.CommunityEventDetailView.as_view()),
    path("api/community-events/", communityv.CommunityEventListCreateView.as_view()),
    path("api/courses/<slug:slug>/schedule/", coursev.CourseScheduleView.as_view()),
    path("api/certificates/", certv.CertificateListView.as_view()),
    path("api/certificates/<int:pk>/", certv.CertificateDetailView.as_view()),
    path("api/certificates/<int:pk>/download/", certv.CertificateDownloadView.as_view()),
    path("api/verify/<uuid:certificate_id>/", certv.VerifyCertificateView.as_view()),
    path("api/progress/", analyticsv.MyProgressView.as_view()),
    path("api/admin/analytics/platform/", analyticsv.PlatformAnalyticsView.as_view()),
    path("api/admin/analytics/users/", analyticsv.AdminUsersAnalyticsView.as_view()),
    path("api/admin/analytics/dashboard/", analyticsv.AdminUsersAnalyticsView.as_view()),
    path("api/teacher/analytics/", analyticsv.TeacherAnalyticsView.as_view()),
    path("api/student/analytics/", analyticsv.StudentAnalyticsView.as_view()),
    path("api/admin/analytics/revenue/", analyticsv.AdminRevenueView.as_view()),
    path("api/admin/users/", adminv.AdminUserListCreateView.as_view()),
    path("api/admin/users/<uuid:pk>/", adminv.AdminUserDetailView.as_view()),
    path("api/admin/users/bulk-action/", adminv.AdminBulkActionView.as_view()),
    path("api/admin/roles/", adminv.AdminRolesView.as_view()),
    path("api/admin/courses/", adminv.AdminCourseListView.as_view()),
    path("api/admin/courses/<slug:slug>/", adminv.AdminCourseDetailView.as_view()),
    path("api/admin/courses/<slug:slug>/suspend/", adminv.AdminCourseSuspendView.as_view()),
    path("api/admin/categories/", adminv.AdminCategoryViewSet.as_view()),
    path("api/admin/categories/<int:pk>/", adminv.AdminCategoryDetailView.as_view()),
    path("api/admin/logs/", adminv.AdminLogsView.as_view()),
    path("api/admin/tickets/", adminv.AdminTicketsView.as_view()),
    path("api/admin/tickets/<int:pk>/reply/", adminv.AdminTicketReplyView.as_view()),
    path("api/admin/tickets/<int:pk>/", adminv.AdminTicketPatchView.as_view()),
    path("api/admin/flagged-content/", adminv.AdminFlaggedListView.as_view()),
    path("api/admin/flagged-content/<int:pk>/review/", adminv.AdminFlaggedReviewView.as_view()),
    path("api/admin/notifications/broadcast/", adminv.AdminBroadcastView.as_view()),
    path("api/admin/settings/", adminv.AdminSettingsView.as_view()),
    path("api/stats/courses-count", adminv.AdminCoursesCountView.as_view()),
    path("api/stats/users-count", adminv.AdminUsersCountView.as_view()),
    path("api/stats/tickets-count", adminv.AdminTicketsCountView.as_view()),
    path("api/stats/submissions-by-day", adminv.AdminSubmissionsByDayView.as_view()),
]

urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
