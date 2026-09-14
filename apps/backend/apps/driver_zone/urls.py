from django.urls import path

from apps.driver_zone.api.declarations import (
    LearnerDeclarationDetailView,
    LearnerDeclarationListCreateView,
)
from apps.driver_zone.api.editorial_drafts import DriverZoneEditorialDraftView
from apps.driver_zone.api.legal_update_subscriptions import (
    DriverZoneLegalUpdateSubscriptionDetailView,
    DriverZoneLegalUpdateSubscriptionListCreateView,
)
from apps.driver_zone.api.materials import (
    DriverZoneCompletedEducationalMaterialListView,
    DriverZoneCompletedEducationalMaterialView,
    DriverZoneSavedEducationalMaterialListView,
    DriverZoneSavedEducationalMaterialView,
)
from apps.driver_zone.api.moderation import (
    DriverZoneModerationResolveSubmissionView,
    DriverZoneModerationReviseSubmissionView,
    DriverZoneModerationStatsView,
    DriverZoneModerationSubmissionQueueView,
)
from apps.driver_zone.api.options import (
    DriverZoneExamMistakeListView,
    DriverZoneGlossaryTermListView,
    DriverZonePostFilterOptionsView,
    DriverZonePostKindListView,
)
from apps.driver_zone.api.posts import DriverZonePostDetailView, DriverZonePostListView
from apps.driver_zone.api.reminders import (
    DriverZoneReminderDetailView,
    DriverZoneReminderListCreateView,
)

urlpatterns = [
    path("posts/", DriverZonePostListView.as_view(), name="driver-zone-post-list"),
    path(
        "declarations/",
        LearnerDeclarationListCreateView.as_view(),
        name="driver-zone-declaration-list",
    ),
    path(
        "declarations/<uuid:declaration_uuid>/",
        LearnerDeclarationDetailView.as_view(),
        name="driver-zone-declaration-detail",
    ),
    path(
        "editorial/legal-updates/",
        DriverZoneEditorialDraftView.as_view(),
        name="driver-zone-editorial-draft",
    ),
    path(
        "exam-mistakes/",
        DriverZoneExamMistakeListView.as_view(),
        name="driver-zone-exam-mistake-list",
    ),
    path(
        "glossary/",
        DriverZoneGlossaryTermListView.as_view(),
        name="driver-zone-glossary",
    ),
    path(
        "posts/<uuid:post_uuid>/",
        DriverZonePostDetailView.as_view(),
        name="driver-zone-post-detail",
    ),
    path(
        "saved-materials/",
        DriverZoneSavedEducationalMaterialListView.as_view(),
        name="driver-zone-saved-material-list",
    ),
    path(
        "posts/<uuid:post_uuid>/saved-material/",
        DriverZoneSavedEducationalMaterialView.as_view(),
        name="driver-zone-saved-material",
    ),
    path(
        "completed-materials/",
        DriverZoneCompletedEducationalMaterialListView.as_view(),
        name="driver-zone-completed-material-list",
    ),
    path(
        "posts/<uuid:post_uuid>/completed-material/",
        DriverZoneCompletedEducationalMaterialView.as_view(),
        name="driver-zone-completed-material",
    ),
    path(
        "legal-update-subscriptions/",
        DriverZoneLegalUpdateSubscriptionListCreateView.as_view(),
        name="driver-zone-legal-update-subscription-list",
    ),
    path(
        "legal-update-subscriptions/<uuid:subscription_uuid>/",
        DriverZoneLegalUpdateSubscriptionDetailView.as_view(),
        name="driver-zone-legal-update-subscription-detail",
    ),
    path(
        "reminders/",
        DriverZoneReminderListCreateView.as_view(),
        name="driver-zone-reminder-list",
    ),
    path(
        "reminders/<uuid:reminder_uuid>/",
        DriverZoneReminderDetailView.as_view(),
        name="driver-zone-reminder-detail",
    ),
    path(
        "moderation/stats/",
        DriverZoneModerationStatsView.as_view(),
        name="driver-zone-moderation-stats",
    ),
    path(
        "moderation/submissions/",
        DriverZoneModerationSubmissionQueueView.as_view(),
        name="driver-zone-moderation-submission-queue",
    ),
    path(
        "moderation/submissions/<uuid:post_uuid>/revise/",
        DriverZoneModerationReviseSubmissionView.as_view(),
        name="driver-zone-moderation-revise-submission",
    ),
    path(
        "moderation/submissions/<uuid:post_uuid>/resolve/",
        DriverZoneModerationResolveSubmissionView.as_view(),
        name="driver-zone-moderation-resolve-submission",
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
