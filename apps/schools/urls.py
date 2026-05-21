from django.urls import path

from .views import (
    CourseOfferEnrollmentCreateView,
    MyCourseEnrollmentListView,
    PublicCourseOfferDetailView,
    PublicDrivingSchoolDetailView,
    PublicDrivingSchoolSearchView,
    SchoolMembershipDetailView,
    SchoolMembershipListView,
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
