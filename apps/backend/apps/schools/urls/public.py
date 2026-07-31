"""Public school discovery and course enrollment routes."""

from django.urls import path

from ..api.courses import CourseOfferEnrollmentCreateView
from ..api.funnel import FunnelEventView
from ..api.leads import PublicSchoolLeadCreateView
from ..api.public_search import (
    PublicCityListView,
    PublicCourseOfferDetailView,
    PublicDrivingSchoolBySlugView,
    PublicDrivingSchoolDetailView,
    PublicDrivingSchoolReviewListView,
    PublicDrivingSchoolSearchView,
    PublicSitemapView,
)
from ..api.student_leads import PublicStudentLeadCreateView

urlpatterns = [
    path(
        "search/",
        PublicDrivingSchoolSearchView.as_view(),
        name="public-school-search",
    ),
    path(
        "public/funnel-events/",
        FunnelEventView.as_view(),
        name="public-funnel-event",
    ),
    path(
        "public/school-leads/",
        PublicSchoolLeadCreateView.as_view(),
        name="public-school-lead-create",
    ),
    path(
        "public/cities/",
        PublicCityListView.as_view(),
        name="public-city-list",
    ),
    path(
        "public/sitemap/",
        PublicSitemapView.as_view(),
        name="public-sitemap",
    ),
    path(
        "public/by-slug/<slug:school_slug>/",
        PublicDrivingSchoolBySlugView.as_view(),
        name="public-school-by-slug",
    ),
    path(
        "public/<uuid:school_uuid>/",
        PublicDrivingSchoolDetailView.as_view(),
        name="public-school-detail",
    ),
    path(
        "public/<uuid:school_uuid>/leads/",
        PublicStudentLeadCreateView.as_view(),
        name="public-student-lead-create",
    ),
    path(
        "public/<uuid:school_uuid>/reviews/",
        PublicDrivingSchoolReviewListView.as_view(),
        name="public-school-review-list",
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
