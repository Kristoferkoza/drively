"""Drively-internal admin routes for the schools domain (IsAdminUser)."""

from django.urls import path

from ..api.admin import (
    CourseOfferVerificationView,
    LeakageReportView,
    SchoolFunnelReportView,
)
from ..api.moderation import ContentReportAdminListView, ContentReportAdminResolveView

urlpatterns = [
    path(
        "admin/content-reports/",
        ContentReportAdminListView.as_view(),
        name="school-admin-content-report-list",
    ),
    path(
        "admin/content-reports/<uuid:report_uuid>/resolve/",
        ContentReportAdminResolveView.as_view(),
        name="school-admin-content-report-resolve",
    ),
    path(
        "admin/leakage-report/",
        LeakageReportView.as_view(),
        name="school-admin-leakage-report",
    ),
    path(
        "admin/schools/<uuid:school_uuid>/funnel/",
        SchoolFunnelReportView.as_view(),
        name="school-admin-funnel-report",
    ),
    path(
        "admin/course-offers/<uuid:offer_uuid>/verification/",
        CourseOfferVerificationView.as_view(),
        name="school-admin-course-offer-verification",
    ),
]
