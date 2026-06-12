from datetime import timedelta

import pytest
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneContentReportReason,
    DriverZonePostKind,
    DriverZonePostStatus,
    DriverZoneSubmissionRejectionReason,
)
from apps.driver_zone.models import (
    DriverZoneContentReport,
    DriverZonePost,
)
from tests.driver_zone.helpers import (
    authenticated_client,
    create_post,
    create_user,
)

pytestmark = pytest.mark.django_db


def test_non_staff_user_cannot_read_driver_zone_moderation_stats():
    client = authenticated_client(
        create_user(email="regular-stats-reader@example.com")
    )

    response = client.get("/api/v1/driver-zone/moderation/stats/")

    assert response.status_code == 403

def test_staff_user_can_read_driver_zone_moderation_stats():
    now = timezone.now()
    create_post(
        title="Materiał czekający w statystykach",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
    )
    create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Oferta czekająca w statystykach",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
    )
    create_post(
        title="Materiał oddany do poprawek w statystykach",
        status=DriverZonePostStatus.CHANGES_REQUESTED,
        published_at=None,
        moderation_note="Doprecyzuj opis i źródła.",
    )
    published_post = create_post(
        title="Materiał opublikowany w tym tygodniu",
        status=DriverZonePostStatus.PUBLISHED,
        published_at=now - timedelta(days=1),
        reviewed_at=now - timedelta(hours=2),
    )
    rejected_post = create_post(
        title="Materiał odrzucony w tym tygodniu",
        status=DriverZonePostStatus.REJECTED,
        published_at=None,
        reviewed_at=now - timedelta(hours=4),
        rejection_reason=DriverZoneSubmissionRejectionReason.WRONG_CATEGORY,
    )
    archived_post = create_post(
        title="Materiał zarchiwizowany w tym tygodniu",
        status=DriverZonePostStatus.ARCHIVED,
        reviewed_at=now - timedelta(hours=6),
    )
    reported_post = create_post(
        title="Materiał z największą liczbą zgłoszeń",
        report_count=2,
    )
    DriverZoneContentReport.objects.create(
        user=create_user(email="stats-reporter-one@example.com"),
        post=reported_post,
        reason=DriverZoneContentReportReason.SPAM,
    )
    DriverZoneContentReport.objects.create(
        user=create_user(email="stats-reporter-two@example.com"),
        post=reported_post,
        reason=DriverZoneContentReportReason.OUTDATED,
    )
    DriverZonePost.objects.filter(pk=published_post.pk).update(
        created_at=now - timedelta(hours=6),
    )
    DriverZonePost.objects.filter(pk=rejected_post.pk).update(
        created_at=now - timedelta(hours=8),
    )
    DriverZonePost.objects.filter(pk=archived_post.pk).update(
        created_at=now - timedelta(hours=10),
    )
    client = authenticated_client(
        create_user(email="staff-stats@example.com", is_staff=True)
    )

    response = client.get("/api/v1/driver-zone/moderation/stats/")

    assert response.status_code == 200
    assert response.data["pendingSubmissionsCount"] == 2
    assert response.data["changesRequestedCount"] == 1
    assert response.data["reportedPostsCount"] == 1
    assert response.data["openReportsCount"] == 2
    assert response.data["publishedLast7DaysCount"] == 2
    assert response.data["rejectedLast7DaysCount"] == 1
    assert response.data["archivedLast7DaysCount"] == 1
    assert response.data["averageReviewHours"] == 4.0
    assert response.data["oldestPendingSubmissionCreatedAt"] is not None
    assert response.data["mostReportedPost"] == {
        "uuid": str(reported_post.uuid),
        "title": "Materiał z największą liczbą zgłoszeń",
        "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
        "kindLabel": "Materiał edukacyjny",
        "reportCount": 2,
    }
    pending_by_kind = {
        item["value"]: item["count"] for item in response.data["pendingByKind"]
    }
    assert pending_by_kind[DriverZonePostKind.EDUCATIONAL_MATERIAL] == 1
    assert pending_by_kind[DriverZonePostKind.JOB_OFFER] == 1
    assert response.data["rejectionReasons"] == [
        {
            "value": DriverZoneSubmissionRejectionReason.WRONG_CATEGORY,
            "label": "Błędna kategoria",
            "count": 1,
        }
    ]
