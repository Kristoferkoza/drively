from .editorial_drafts import DriverZoneEditorialDraftView
from .job_alerts import (
    DriverZoneJobAlertDetailView,
    DriverZoneJobAlertListCreateView,
)
from .jobs import (
    DriverZoneRenewJobOfferView,
    DriverZoneSavedJobOfferListView,
    DriverZoneSavedJobOfferView,
)
from .legal_update_subscriptions import (
    DriverZoneLegalUpdateSubscriptionDetailView,
    DriverZoneLegalUpdateSubscriptionListCreateView,
)
from .materials import (
    DriverZoneCompletedEducationalMaterialListView,
    DriverZoneCompletedEducationalMaterialView,
    DriverZoneEducationalMaterialRatingView,
    DriverZoneSavedEducationalMaterialListView,
    DriverZoneSavedEducationalMaterialView,
)
from .moderation import (
    DriverZoneModerationResolveSubmissionView,
    DriverZoneModerationReviseSubmissionView,
    DriverZoneModerationStatsView,
    DriverZoneModerationSubmissionQueueView,
)
from .options import (
    DriverZoneCareerGoalListView,
    DriverZoneExamMistakeListView,
    DriverZoneGlossaryTermListView,
    DriverZonePostFilterOptionsView,
    DriverZonePostKindListView,
    DriverZoneSubmissionLimitStatusView,
)
from .posts import (
    DriverZonePostCtaRedirectView,
    DriverZonePostDetailView,
    DriverZonePostListView,
)
from .preferences import DriverZoneUserPreferenceView
from .recommendations import DriverZoneRecommendationListView
from .reminders import (
    DriverZoneReminderDetailView,
    DriverZoneReminderListCreateView,
)
from .reports import (
    DriverZoneContentReportView,
    DriverZoneModerationReportQueueView,
    DriverZoneModerationResolveReportsView,
)
from .submissions import (
    DriverZoneEducationalMaterialSubmissionView,
    DriverZoneJobOfferSubmissionView,
    DriverZoneMySubmissionListView,
)

__all__ = [
    "DriverZoneEditorialDraftView",
    "DriverZoneModerationReviseSubmissionView",
    "DriverZoneCareerGoalListView",
    "DriverZoneCompletedEducationalMaterialListView",
    "DriverZoneCompletedEducationalMaterialView",
    "DriverZoneContentReportView",
    "DriverZoneEducationalMaterialRatingView",
    "DriverZoneEducationalMaterialSubmissionView",
    "DriverZoneExamMistakeListView",
    "DriverZoneGlossaryTermListView",
    "DriverZoneJobAlertDetailView",
    "DriverZoneJobAlertListCreateView",
    "DriverZoneJobOfferSubmissionView",
    "DriverZoneLegalUpdateSubscriptionDetailView",
    "DriverZoneLegalUpdateSubscriptionListCreateView",
    "DriverZoneModerationReportQueueView",
    "DriverZoneModerationResolveReportsView",
    "DriverZoneModerationResolveSubmissionView",
    "DriverZoneModerationStatsView",
    "DriverZoneModerationSubmissionQueueView",
    "DriverZoneMySubmissionListView",
    "DriverZonePostCtaRedirectView",
    "DriverZonePostDetailView",
    "DriverZonePostFilterOptionsView",
    "DriverZonePostKindListView",
    "DriverZonePostListView",
    "DriverZoneRecommendationListView",
    "DriverZoneUserPreferenceView",
    "DriverZoneReminderDetailView",
    "DriverZoneReminderListCreateView",
    "DriverZoneRenewJobOfferView",
    "DriverZoneSavedEducationalMaterialListView",
    "DriverZoneSavedEducationalMaterialView",
    "DriverZoneSavedJobOfferListView",
    "DriverZoneSavedJobOfferView",
    "DriverZoneSubmissionLimitStatusView",
]
