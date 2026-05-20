from django.urls import path

from .views import DashboardNavStateView

urlpatterns = [
    path("nav/", DashboardNavStateView.as_view(), name="dashboard-nav-state"),
]
