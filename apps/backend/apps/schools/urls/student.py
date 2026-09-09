"""Authenticated student course routes."""

from django.urls import path

from ..api.candidate_profiles import (
    MyCandidateProfileDetailView,
    MyCandidateProfileListView,
)
from ..api.connections import UserConnectionsView
from ..api.course_chat import (
    MyCourseChatMessageCreateView,
    MyCourseChatReadView,
    MyCourseChatView,
)
from ..api.courses import (
    MyCourseEnrollmentDetailView,
    MyCourseEnrollmentListView,
    MyCourseInstructorProposalResponseView,
    MyCourseReadinessView,
)
from ..api.documents import (
    MyCourseDocumentAttachmentDownloadView,
    MyCourseDocumentUploadView,
)
from ..api.exams import MyCourseExamDetailView, MyCourseExamListCreateView
from ..api.join_requests import SchoolStaffJoinRequestListCreateView
from ..api.lessons import (
    MyCourseCalendarRangeView,
    MyCourseLessonAvailableSlotListView,
    MyCourseLessonCancelView,
    MyCourseLessonCardListView,
    MyCourseLessonProposalResponseView,
    MyCourseLessonRescheduleView,
    MyCourseLessonReservationView,
    MyCourseLessonSignatureView,
    MyUpcomingDrivingLessonListView,
)
from ..api.moderation import (
    MyCourseChatMessageReportCreateView,
    ReviewReportCreateView,
)
from ..api.reviews import MyCourseReviewCreateView
from ..api.service_orders import (
    MyDrivingHourBalanceListView,
    MySchoolServiceOrderDetailView,
    MySchoolServiceOrderListView,
)
from ..api.user_calendar import UserCalendarRangeView

urlpatterns = [
    path("calendar/range/", UserCalendarRangeView.as_view(), name="user-calendar-range"),
    path("connections/", UserConnectionsView.as_view(), name="user-connections"),
    path(
        "join-requests/",
        SchoolStaffJoinRequestListCreateView.as_view(),
        name="school-staff-join-request-list-create",
    ),
    # No course in the path on purpose: a profile exists before a school does.
    path(
        "my-candidate-profiles/",
        MyCandidateProfileListView.as_view(),
        name="my-candidate-profile-list",
    ),
    path(
        "my-candidate-profiles/<str:category>/",
        MyCandidateProfileDetailView.as_view(),
        name="my-candidate-profile-detail",
    ),
    path("my-courses/", MyCourseEnrollmentListView.as_view(), name="my-course-list"),
    path(
        "my-courses/<uuid:course_uuid>/",
        MyCourseEnrollmentDetailView.as_view(),
        name="my-course-detail",
    ),
    path(
        "my-courses/<uuid:course_uuid>/readiness/",
        MyCourseReadinessView.as_view(),
        name="my-course-readiness",
    ),
    path(
        "my-courses/<uuid:course_uuid>/instructor-proposals/<uuid:proposal_uuid>/response/",
        MyCourseInstructorProposalResponseView.as_view(),
        name="my-course-instructor-proposal-response",
    ),
    path(
        "my-courses/<uuid:course_uuid>/review/",
        MyCourseReviewCreateView.as_view(),
        name="my-course-review-create",
    ),
    path(
        "reviews/<uuid:review_uuid>/report/",
        ReviewReportCreateView.as_view(),
        name="review-report-create",
    ),
    path(
        "my-courses/<uuid:course_uuid>/calendar/range/",
        MyCourseCalendarRangeView.as_view(),
        name="my-course-calendar-range",
    ),
    path(
        "my-courses/<uuid:course_uuid>/lessons/available-slots/",
        MyCourseLessonAvailableSlotListView.as_view(),
        name="my-course-lesson-available-slots",
    ),
    path(
        "my-courses/<uuid:course_uuid>/lessons/",
        MyCourseLessonReservationView.as_view(),
        name="my-course-lesson-reservation",
    ),
    path(
        "my-courses/<uuid:course_uuid>/lessons/<uuid:lesson_uuid>/response/",
        MyCourseLessonProposalResponseView.as_view(),
        name="my-course-lesson-proposal-response",
    ),
    path(
        "my-courses/<uuid:course_uuid>/lesson-cards/",
        MyCourseLessonCardListView.as_view(),
        name="my-course-lesson-card-list",
    ),
    path(
        "my-courses/<uuid:course_uuid>/lessons/<uuid:lesson_uuid>/signature/",
        MyCourseLessonSignatureView.as_view(),
        name="my-course-lesson-signature",
    ),
    path(
        "my-courses/<uuid:course_uuid>/lessons/<uuid:lesson_uuid>/cancel/",
        MyCourseLessonCancelView.as_view(),
        name="my-course-lesson-cancel",
    ),
    path(
        "my-courses/<uuid:course_uuid>/lessons/<uuid:lesson_uuid>/reschedule/",
        MyCourseLessonRescheduleView.as_view(),
        name="my-course-lesson-reschedule",
    ),
    path(
        "my-courses/<uuid:course_uuid>/chat/",
        MyCourseChatView.as_view(),
        name="my-course-chat",
    ),
    path(
        "my-courses/<uuid:course_uuid>/chat/messages/",
        MyCourseChatMessageCreateView.as_view(),
        name="my-course-chat-message-create",
    ),
    path(
        "my-courses/<uuid:course_uuid>/chat/read/",
        MyCourseChatReadView.as_view(),
        name="my-course-chat-read",
    ),
    path(
        "my-courses/<uuid:course_uuid>/chat/messages/<uuid:message_uuid>/report/",
        MyCourseChatMessageReportCreateView.as_view(),
        name="my-course-chat-message-report",
    ),
    path(
        "my-courses/<uuid:course_uuid>/documents/<uuid:document_uuid>/upload/",
        MyCourseDocumentUploadView.as_view(),
        name="my-course-document-upload",
    ),
    path(
        "my-courses/<uuid:course_uuid>/documents/<uuid:document_uuid>"
        "/attachments/<uuid:attachment_uuid>/",
        MyCourseDocumentAttachmentDownloadView.as_view(),
        name="my-course-document-attachment",
    ),
    path(
        "my-courses/<uuid:course_uuid>/exams/",
        MyCourseExamListCreateView.as_view(),
        name="my-course-exam-list-create",
    ),
    path(
        "my-courses/<uuid:course_uuid>/exams/<uuid:exam_uuid>/",
        MyCourseExamDetailView.as_view(),
        name="my-course-exam-detail",
    ),
    path(
        "my-lessons/upcoming/",
        MyUpcomingDrivingLessonListView.as_view(),
        name="my-upcoming-driving-lessons",
    ),
    path(
        "my-service-orders/",
        MySchoolServiceOrderListView.as_view(),
        name="my-school-service-order-list",
    ),
    path(
        "my-service-orders/<uuid:order_uuid>/",
        MySchoolServiceOrderDetailView.as_view(),
        name="my-school-service-order-detail",
    ),
    path(
        "my-driving-hour-balances/",
        MyDrivingHourBalanceListView.as_view(),
        name="my-driving-hour-balance-list",
    ),
]
