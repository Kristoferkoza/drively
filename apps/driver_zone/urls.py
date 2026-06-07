from django.urls import path

from apps.driver_zone.views import (
    DriverZoneEducationalMaterialSubmissionView,
    DriverZoneJobOfferSubmissionView,
    DriverZonePostDetailView,
    DriverZonePostFilterOptionsView,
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
    path(
        "educational-material-submissions/",
        DriverZoneEducationalMaterialSubmissionView.as_view(),
        name="driver-zone-educational-material-submission",
    ),
    path(
        "job-offer-submissions/",
        DriverZoneJobOfferSubmissionView.as_view(),
        name="driver-zone-job-offer-submission",
    ),
    path(
        "post-kinds/",
        DriverZonePostKindListView.as_view(),
        name="driver-zone-post-kind-list",
    ),
    path(
        "post-filters/",
        DriverZonePostFilterOptionsView.as_view(),
        name="driver-zone-post-filter-options",
    ),
]
