from django.urls import path

from .views import (
    CourseOfferEnrollmentCreateView,
    MyCourseEnrollmentListView,
    PublicCourseOfferDetailView,
    PublicDrivingSchoolDetailView,
    PublicDrivingSchoolSearchView,
    SchoolMembershipDetailView,
    SchoolMembershipListView,
    SchoolStaffJoinRequestApproveView,
    SchoolStaffJoinRequestCreateView,
    SchoolStaffJoinRequestListView,
    SchoolStaffJoinRequestRejectView,
    SchoolStaffListView,
    UserConnectionsView,
)

urlpatterns = [
    path(
        "memberships/",
        SchoolMembershipListView.as_view(),
        name="school-membership-list",
    ),
    path(
        "memberships/<uuid:school_uuid>/",
        SchoolMembershipDetailView.as_view(),
        name="school-membership-detail",
    ),
    path("connections/", UserConnectionsView.as_view(), name="user-connections"),
    path(
        "join-requests/",
        SchoolStaffJoinRequestCreateView.as_view(),
        name="school-staff-join-request-create",
    ),
    path(
        "memberships/<uuid:school_uuid>/staff/",
        SchoolStaffListView.as_view(),
        name="school-staff-list",
    ),
    path(
        "memberships/<uuid:school_uuid>/join-requests/",
        SchoolStaffJoinRequestListView.as_view(),
        name="school-staff-join-request-list",
    ),
    path(
        "memberships/<uuid:school_uuid>/join-requests/<uuid:request_uuid>/approve/",
        SchoolStaffJoinRequestApproveView.as_view(),
        name="school-staff-join-request-approve",
    ),
    path(
        "memberships/<uuid:school_uuid>/join-requests/<uuid:request_uuid>/reject/",
        SchoolStaffJoinRequestRejectView.as_view(),
        name="school-staff-join-request-reject",
    ),
    path("my-courses/", MyCourseEnrollmentListView.as_view(), name="my-course-list"),
    path(
        "search/", PublicDrivingSchoolSearchView.as_view(), name="public-school-search"
    ),
    path(
        "public/<uuid:school_uuid>/",
        PublicDrivingSchoolDetailView.as_view(),
        name="public-school-detail",
    ),
    path(
        "course-offers/<uuid:course_uuid>/",
        PublicCourseOfferDetailView.as_view(),
        name="public-course-offer-detail",
    ),
    path(
        "course-offers/<uuid:course_uuid>/enroll/",
        CourseOfferEnrollmentCreateView.as_view(),
        name="course-offer-enrollment-create",
    ),
]
