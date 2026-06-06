from django.urls import path

from .views import (
    DriverZonePostDetailView,
    DriverZonePostKindListView,
    DriverZonePostListView,
)

urlpatterns = [
    path("posts/", DriverZonePostListView.as_view(), name="driver-zone-post-list"),
    path(
        "posts/<uuid:post_uuid>/",
        DriverZonePostDetailView.as_view(),
        name="driver-zone-post-detail",
    ),
    path("post-kinds/", DriverZonePostKindListView.as_view(), name="driver-zone-post-kind-list"),
]
