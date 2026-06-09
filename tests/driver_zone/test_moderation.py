from datetime import timedelta

import pytest
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneContentReportReason,
    DriverZoneContentReportStatus,
    DriverZoneModerationAction,
    DriverZonePostKind,
    DriverZonePostStatus,
    DriverZoneSubmissionModerationAction,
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


def test_user_can_report_published_driver_zone_post():
    user = create_user(email="reporter@example.com")
    post = create_post(title="Materiał do zgłoszenia")
    client = authenticated_client(user)

    response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/report/",
        {
            "reason": DriverZoneContentReportReason.FACTUAL_ERROR,
            "note": "W treści jest nieaktualna informacja o egzaminie.",
        },
        format="json",
    )

    post.refresh_from_db()
    report = DriverZoneContentReport.objects.get(user=user, post=post)
    assert response.status_code == 201
    assert response.data == {
        "isReportedByMe": True,
        "reportCount": 1,
        "wasAutoHidden": False,
    }
    assert report.reason == DriverZoneContentReportReason.FACTUAL_ERROR
    assert report.status == DriverZoneContentReportStatus.OPEN
    assert report.note == "W treści jest nieaktualna informacja o egzaminie."
    assert post.report_count == 1
    assert post.status == DriverZonePostStatus.PUBLISHED


def test_reporting_same_post_updates_existing_report():
    user = create_user(email="repeat-reporter@example.com")
    post = create_post(title="Materiał z jednym zgłoszeniem")
    client = authenticated_client(user)

    first_response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/report/",
        {"reason": DriverZoneContentReportReason.SPAM, "note": "Podejrzany opis."},
        format="json",
    )
    second_response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/report/",
        {
            "reason": DriverZoneContentReportReason.OUTDATED,
            "note": "Zmieniam powód zgłoszenia.",
        },
        format="json",
    )

    post.refresh_from_db()
    report = DriverZoneContentReport.objects.get(user=user, post=post)
    assert first_response.status_code == 201
    assert second_response.status_code == 201
    assert second_response.data["reportCount"] == 1
    assert report.reason == DriverZoneContentReportReason.OUTDATED
    assert report.status == DriverZoneContentReportStatus.OPEN
    assert report.note == "Zmieniam powód zgłoszenia."
    assert DriverZoneContentReport.objects.filter(post=post).count() == 1
    assert post.report_count == 1


def test_reported_driver_zone_post_is_marked_for_current_user():
    user = create_user(email="reported-flag@example.com")
    post = create_post(title="Materiał już zgłoszony")
    DriverZoneContentReport.objects.create(
        user=user,
        post=post,
        reason=DriverZoneContentReportReason.SPAM,
    )
    post.report_count = 1
    post.save(update_fields=["report_count"])
    client = authenticated_client(user)

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 200
    assert response.data["isReportedByMe"] is True


def test_reporting_threshold_auto_hides_published_driver_zone_post():
    post = create_post(title="Materiał ukrywany po zgłoszeniach")

    for index in range(5):
        user = create_user(email=f"auto-hide-reporter-{index}@example.com")
        client = authenticated_client(user)
        response = client.post(
            f"/api/v1/driver-zone/posts/{post.uuid}/report/",
            {"reason": DriverZoneContentReportReason.SPAM},
            format="json",
        )

    post.refresh_from_db()
    assert response.status_code == 201
    assert response.data == {
        "isReportedByMe": True,
        "reportCount": 5,
        "wasAutoHidden": True,
    }
    assert post.status == DriverZonePostStatus.PENDING
    assert post.report_count == 5
    assert "Automatycznie ukryto" in post.moderation_note

    hidden_response = authenticated_client().get(
        f"/api/v1/driver-zone/posts/{post.uuid}/"
    )
    assert hidden_response.status_code == 404


def test_user_cannot_report_unpublished_driver_zone_post():
    post = create_post(status=DriverZonePostStatus.PENDING, published_at=None)
    client = authenticated_client()

    response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/report/",
        {"reason": DriverZoneContentReportReason.SPAM},
        format="json",
    )

    assert response.status_code == 404
    assert DriverZoneContentReport.objects.count() == 0


def test_resolved_report_can_be_reopened_by_same_user():
    user = create_user(email="reopen-reporter@example.com")
    moderator = create_user(email="reopen-moderator@example.com", is_staff=True)
    post = create_post(title="Materiał po rozwiązanym zgłoszeniu")
    DriverZoneContentReport.objects.create(
        user=user,
        post=post,
        reason=DriverZoneContentReportReason.SPAM,
        status=DriverZoneContentReportStatus.RESOLVED,
        resolved_by=moderator,
        resolved_at=timezone.now(),
    )
    client = authenticated_client(user)

    response = client.post(
        f"/api/v1/driver-zone/posts/{post.uuid}/report/",
        {"reason": DriverZoneContentReportReason.OUTDATED},
        format="json",
    )

    post.refresh_from_db()
    report = DriverZoneContentReport.objects.get(user=user, post=post)
    assert response.status_code == 201
    assert response.data["reportCount"] == 1
    assert report.status == DriverZoneContentReportStatus.OPEN
    assert report.resolved_by is None
    assert report.resolved_at is None
    assert post.report_count == 1


def test_non_staff_user_cannot_read_driver_zone_moderation_queue():
    post = create_post(title="Zgłoszenie niewidoczne dla zwykłego użytkownika")
    DriverZoneContentReport.objects.create(
        user=create_user(email="non-staff-reporter@example.com"),
        post=post,
        reason=DriverZoneContentReportReason.SPAM,
    )
    post.report_count = 1
    post.save(update_fields=["report_count"])
    client = authenticated_client(create_user(email="regular-reader@example.com"))

    response = client.get("/api/v1/driver-zone/moderation/reports/")

    assert response.status_code == 403


def test_staff_user_can_read_driver_zone_moderation_queue():
    reporter = create_user(email="queue-reporter@example.com")
    post = create_post(
        title="Materiał w kolejce moderacji",
        status=DriverZonePostStatus.PENDING,
        moderation_note="Automatycznie ukryto po zgłoszeniach użytkowników.",
    )
    DriverZoneContentReport.objects.create(
        user=reporter,
        post=post,
        reason=DriverZoneContentReportReason.FACTUAL_ERROR,
        note="Nieprawidłowy opis procedury.",
    )
    post.report_count = 1
    post.save(update_fields=["report_count"])
    client = authenticated_client(
        create_user(email="staff-reader@example.com", is_staff=True)
    )

    response = client.get("/api/v1/driver-zone/moderation/reports/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    item = response.data["items"][0]
    assert item["uuid"] == str(post.uuid)
    assert item["status"] == DriverZonePostStatus.PENDING
    assert item["reportCount"] == 1
    assert (
        item["latestReports"][0]["reason"]
        == DriverZoneContentReportReason.FACTUAL_ERROR
    )
    assert item["latestReports"][0]["userEmail"] == reporter.email


def test_staff_user_can_restore_auto_hidden_driver_zone_post():
    moderator = create_user(email="restore-moderator@example.com", is_staff=True)
    reporter = create_user(email="restore-reporter@example.com")
    post = create_post(
        title="Materiał przywracany po zgłoszeniach",
        status=DriverZonePostStatus.PENDING,
        reviewed_at=None,
        reviewed_by=None,
        report_count=1,
        moderation_note="Automatycznie ukryto po zgłoszeniach użytkowników.",
    )
    DriverZoneContentReport.objects.create(
        user=reporter,
        post=post,
        reason=DriverZoneContentReportReason.SPAM,
    )
    client = authenticated_client(moderator)

    response = client.post(
        f"/api/v1/driver-zone/moderation/posts/{post.uuid}/resolve-reports/",
        {
            "action": DriverZoneModerationAction.RESTORE,
            "note": "Sprawdzono zgłoszenie, treść jest poprawna.",
        },
        format="json",
    )

    post.refresh_from_db()
    report = DriverZoneContentReport.objects.get(post=post)
    assert response.status_code == 200
    assert response.data["status"] == DriverZonePostStatus.PUBLISHED
    assert response.data["resolvedCount"] == 1
    assert post.status == DriverZonePostStatus.PUBLISHED
    assert post.report_count == 0
    assert post.reviewed_by == moderator
    assert post.moderation_note == "Sprawdzono zgłoszenie, treść jest poprawna."
    assert report.status == DriverZoneContentReportStatus.RESOLVED
    assert report.resolved_by == moderator


def test_staff_user_can_archive_reported_driver_zone_post():
    moderator = create_user(email="archive-moderator@example.com", is_staff=True)
    post = create_post(title="Materiał archiwizowany po zgłoszeniach", report_count=1)
    DriverZoneContentReport.objects.create(
        user=create_user(email="archive-reporter@example.com"),
        post=post,
        reason=DriverZoneContentReportReason.SCAM,
    )
    client = authenticated_client(moderator)

    response = client.post(
        f"/api/v1/driver-zone/moderation/posts/{post.uuid}/resolve-reports/",
        {
            "action": DriverZoneModerationAction.ARCHIVE,
            "note": "Oferta narusza zasady publikacji.",
        },
        format="json",
    )

    post.refresh_from_db()
    assert response.status_code == 200
    assert response.data["status"] == DriverZonePostStatus.ARCHIVED
    assert post.status == DriverZonePostStatus.ARCHIVED
    assert post.report_count == 0
    assert post.moderation_note == "Oferta narusza zasady publikacji."
    assert DriverZoneContentReport.objects.filter(
        post=post,
        status=DriverZoneContentReportStatus.OPEN,
    ).count() == 0


def test_non_staff_user_cannot_read_driver_zone_submission_moderation_queue():
    create_post(
        title="Zgłoszenie oczekujące na moderację",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
    )
    client = authenticated_client(create_user(email="regular-submission-reader@example.com"))

    response = client.get("/api/v1/driver-zone/moderation/submissions/")

    assert response.status_code == 403


def test_staff_user_can_read_pending_driver_zone_submission_moderation_queue():
    author = create_user(email="pending-author@example.com")
    pending_post = create_post(
        title="Materiał oczekujący na akceptację",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        author=author,
        content="Opis materiału czekającego w kolejce moderacji." * 3,
    )
    reported_post = create_post(
        title="Materiał ukryty przez zgłoszenia",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        report_count=2,
    )
    DriverZoneContentReport.objects.create(
        user=create_user(email="pending-report@example.com"),
        post=reported_post,
        reason=DriverZoneContentReportReason.SPAM,
    )
    client = authenticated_client(
        create_user(email="staff-submission-reader@example.com", is_staff=True)
    )

    response = client.get("/api/v1/driver-zone/moderation/submissions/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    item = response.data["items"][0]
    assert item["uuid"] == str(pending_post.uuid)
    assert item["status"] == DriverZonePostStatus.PENDING
    assert item["authorEmail"] == author.email
    assert item["content"] == pending_post.content


def test_staff_user_can_publish_pending_driver_zone_submission():
    moderator = create_user(email="publish-submission-moderator@example.com", is_staff=True)
    post = create_post(
        title="Materiał publikowany z kolejki",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        reviewed_at=None,
        reviewed_by=None,
        rejection_reason=DriverZoneSubmissionRejectionReason.LOW_QUALITY,
        moderation_note="Poprzednia notatka.",
    )
    client = authenticated_client(moderator)

    response = client.post(
        f"/api/v1/driver-zone/moderation/submissions/{post.uuid}/resolve/",
        {
            "action": DriverZoneSubmissionModerationAction.PUBLISH,
            "note": "Zweryfikowano i zaakceptowano.",
        },
        format="json",
    )

    post.refresh_from_db()
    assert response.status_code == 200
    assert response.data["status"] == DriverZonePostStatus.PUBLISHED
    assert response.data["rejectionReason"] == ""
    assert post.status == DriverZonePostStatus.PUBLISHED
    assert post.reviewed_by == moderator
    assert post.reviewed_at is not None
    assert post.published_at is not None
    assert post.rejection_reason == ""
    assert post.moderation_note == "Zweryfikowano i zaakceptowano."


def test_staff_user_can_reject_pending_driver_zone_submission_with_reason():
    moderator = create_user(email="reject-submission-moderator@example.com", is_staff=True)
    post = create_post(
        title="Materiał odrzucany z kolejki",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        reviewed_at=None,
        reviewed_by=None,
    )
    client = authenticated_client(moderator)

    response = client.post(
        f"/api/v1/driver-zone/moderation/submissions/{post.uuid}/resolve/",
        {
            "action": DriverZoneSubmissionModerationAction.REJECT,
            "rejectionReason": DriverZoneSubmissionRejectionReason.WRONG_CATEGORY,
            "note": "Materiał nie pasuje do wybranej kategorii.",
        },
        format="json",
    )

    post.refresh_from_db()
    assert response.status_code == 200
    assert response.data["status"] == DriverZonePostStatus.REJECTED
    assert response.data["rejectionReason"] == DriverZoneSubmissionRejectionReason.WRONG_CATEGORY
    assert post.status == DriverZonePostStatus.REJECTED
    assert post.reviewed_by == moderator
    assert post.reviewed_at is not None
    assert post.rejection_reason == DriverZoneSubmissionRejectionReason.WRONG_CATEGORY
    assert post.moderation_note == "Materiał nie pasuje do wybranej kategorii."


def test_staff_user_can_request_changes_for_pending_driver_zone_submission():
    moderator = create_user(
        email="changes-submission-moderator@example.com",
        is_staff=True,
    )
    post = create_post(
        title="Materiał wymagający doprecyzowania",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        reviewed_at=None,
        reviewed_by=None,
        rejection_reason=DriverZoneSubmissionRejectionReason.LOW_QUALITY,
    )
    client = authenticated_client(moderator)

    response = client.post(
        f"/api/v1/driver-zone/moderation/submissions/{post.uuid}/resolve/",
        {
            "action": DriverZoneSubmissionModerationAction.REQUEST_CHANGES,
            "note": "Dopisz konkretny cel materiału i usuń ogólny opis oferty.",
        },
        format="json",
    )

    post.refresh_from_db()
    assert response.status_code == 200
    assert response.data["status"] == DriverZonePostStatus.CHANGES_REQUESTED
    assert response.data["statusLabel"] == "Wymaga poprawek"
    assert response.data["rejectionReason"] == ""
    assert post.status == DriverZonePostStatus.CHANGES_REQUESTED
    assert post.reviewed_by == moderator
    assert post.reviewed_at is not None
    assert post.rejection_reason == ""
    assert post.moderation_note == (
        "Dopisz konkretny cel materiału i usuń ogólny opis oferty."
    )


def test_staff_user_cannot_request_changes_without_note():
    moderator = create_user(email="changes-no-note@example.com", is_staff=True)
    post = create_post(
        title="Materiał bez notatki do poprawek",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
    )
    client = authenticated_client(moderator)

    response = client.post(
        f"/api/v1/driver-zone/moderation/submissions/{post.uuid}/resolve/",
        {"action": DriverZoneSubmissionModerationAction.REQUEST_CHANGES},
        format="json",
    )

    post.refresh_from_db()
    assert response.status_code == 400
    assert "note" in response.data
    assert post.status == DriverZonePostStatus.PENDING


def test_staff_submission_queue_excludes_changes_requested_submissions():
    pending_post = create_post(
        title="Materiał nadal do decyzji",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
    )
    changes_requested_post = create_post(
        title="Materiał oddany autorowi do poprawek",
        status=DriverZonePostStatus.CHANGES_REQUESTED,
        published_at=None,
        moderation_note="Doprecyzuj opis i prześlij ponownie.",
    )
    client = authenticated_client(
        create_user(email="staff-changes-queue@example.com", is_staff=True)
    )

    response = client.get("/api/v1/driver-zone/moderation/submissions/")

    assert response.status_code == 200
    item_uuids = {item["uuid"] for item in response.data["items"]}
    assert str(pending_post.uuid) in item_uuids
    assert str(changes_requested_post.uuid) not in item_uuids


def test_staff_user_cannot_reject_pending_submission_without_reason():
    moderator = create_user(email="reject-no-reason@example.com", is_staff=True)
    post = create_post(
        title="Materiał bez powodu odrzucenia",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
    )
    client = authenticated_client(moderator)

    response = client.post(
        f"/api/v1/driver-zone/moderation/submissions/{post.uuid}/resolve/",
        {
            "action": DriverZoneSubmissionModerationAction.REJECT,
            "note": "Brakuje powodu.",
        },
        format="json",
    )

    post.refresh_from_db()
    assert response.status_code == 400
    assert post.status == DriverZonePostStatus.PENDING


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
