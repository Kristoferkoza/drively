import pytest
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneContentReportReason,
    DriverZoneContentReportStatus,
    DriverZoneModerationAction,
    DriverZonePostStatus,
)
from apps.driver_zone.models import DriverZoneContentReport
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
