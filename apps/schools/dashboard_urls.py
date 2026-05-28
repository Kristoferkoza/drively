from django.urls import path

from .api.dashboard import DashboardNavStateView

urlpatterns = [
    path("nav/", DashboardNavStateView.as_view(), name="dashboard-nav-state"),
]
