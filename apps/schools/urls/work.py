"""Operational school work routes scoped to a staff membership."""

from django.urls import path

from ..api.availability import (
    InstructorAvailabilityDetailView,
    MyInstructorAvailabilityView,
    SchoolAvailabilityView,
)
from ..api.documents import (
    SchoolCourseDocumentDetailView,
    SchoolCourseDocumentListView,
    SchoolCourseDocumentUploadView,
)
from ..api.exams import (
    SchoolCourseExamDetailView,
    SchoolCourseExamListCreateView,
    SchoolPracticalExamAttemptListView,
)
from ..api.lessons import (
    SchoolDrivingLessonCancelView,
    SchoolDrivingLessonCompleteView,
    SchoolDrivingLessonDetailView,
    SchoolDrivingLessonListView,
    SchoolDrivingLessonNoShowView,
    SchoolDrivingLessonOptionsView,
)
from ..api.reviews import SchoolReviewListView

urlpatterns = [
    path(
        "memberships/<uuid:school_uuid>/availability/",
        SchoolAvailabilityView.as_view(),
        name="school-availability",
    ),
    path(
        "memberships/<uuid:school_uuid>/reviews/",
        SchoolReviewListView.as_view(),
        name="school-review-list",
    ),
    path(
        "memberships/<uuid:school_uuid>/practical-exam-attempts/",
        SchoolPracticalExamAttemptListView.as_view(),
        name="school-practical-exam-attempt-list",
    ),
    path(
        "memberships/<uuid:school_uuid>/availability/me/",
        MyInstructorAvailabilityView.as_view(),
        name="my-instructor-availability",
    ),
    path(
        "memberships/<uuid:school_uuid>/availability/instructors/<uuid:instructor_uuid>/",
        InstructorAvailabilityDetailView.as_view(),
        name="instructor-availability",
    ),
    path(
        "memberships/<uuid:school_uuid>/exams/",
        SchoolCourseExamListCreateView.as_view(),
        name="school-course-exam-list-create",
    ),
    path(
        "memberships/<uuid:school_uuid>/exams/<uuid:exam_uuid>/",
        SchoolCourseExamDetailView.as_view(),
        name="school-course-exam-detail",
    ),
    path(
        "memberships/<uuid:school_uuid>/documents/",
        SchoolCourseDocumentListView.as_view(),
        name="school-course-document-list",
    ),
    path(
        "memberships/<uuid:school_uuid>/documents/<uuid:document_uuid>/",
        SchoolCourseDocumentDetailView.as_view(),
        name="school-course-document-detail",
    ),
    path(
        "memberships/<uuid:school_uuid>/documents/<uuid:document_uuid>/upload/",
        SchoolCourseDocumentUploadView.as_view(),
        name="school-course-document-upload",
    ),
    path(
        "memberships/<uuid:school_uuid>/lessons/options/",
        SchoolDrivingLessonOptionsView.as_view(),
        name="school-driving-lesson-options",
    ),
    path(
        "memberships/<uuid:school_uuid>/lessons/",
        SchoolDrivingLessonListView.as_view(),
        name="school-driving-lesson-list",
    ),
    path(
        "memberships/<uuid:school_uuid>/lessons/<uuid:lesson_uuid>/",
        SchoolDrivingLessonDetailView.as_view(),
        name="school-driving-lesson-detail",
    ),
    path(
        "memberships/<uuid:school_uuid>/lessons/<uuid:lesson_uuid>/cancel/",
        SchoolDrivingLessonCancelView.as_view(),
        name="school-driving-lesson-cancel",
    ),
    path(
        "memberships/<uuid:school_uuid>/lessons/<uuid:lesson_uuid>/complete/",
        SchoolDrivingLessonCompleteView.as_view(),
        name="school-driving-lesson-complete",
    ),
    path(
        "memberships/<uuid:school_uuid>/lessons/<uuid:lesson_uuid>/no-show/",
        SchoolDrivingLessonNoShowView.as_view(),
        name="school-driving-lesson-no-show",
    ),
]
