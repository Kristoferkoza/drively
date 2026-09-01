from django.urls import path

from .api.dashboard import DashboardNavStateView, WorkDayView

urlpatterns = [
    path("nav/", DashboardNavStateView.as_view(), name="dashboard-nav-state"),
    path("praca/", WorkDayView.as_view(), name="dashboard-work-day"),
]
