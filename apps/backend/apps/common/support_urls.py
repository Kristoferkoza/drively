from django.urls import path

from .support import SupportReportCreateView

urlpatterns = [
    path("reports/", SupportReportCreateView.as_view(), name="support-report-create"),
]
