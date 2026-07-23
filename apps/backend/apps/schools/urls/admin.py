"""Drively-internal admin routes for the schools domain (IsAdminUser)."""

from django.urls import path

from ..api.admin import LeakageReportView

urlpatterns = [
    path(
        "admin/leakage-report/",
        LeakageReportView.as_view(),
        name="school-admin-leakage-report",
    ),
]
