from django.urls import path

from .views import DriverZonePostKindListView, DriverZonePostListView

urlpatterns = [
    path("posts/", DriverZonePostListView.as_view(), name="driver-zone-post-list"),
    path("post-kinds/", DriverZonePostKindListView.as_view(), name="driver-zone-post-kind-list"),
]
