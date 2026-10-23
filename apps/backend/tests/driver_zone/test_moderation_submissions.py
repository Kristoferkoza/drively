import pytest

from apps.common.exceptions import StaleWrite
from apps.driver_zone.choices import (
    DriverZonePostStatus,
    DriverZoneSubmissionModerationAction,
    DriverZoneSubmissionRejectionReason,
)
from apps.driver_zone.models import (
    DriverZonePost,
    DriverZonePostStatusHistory,
)
from apps.driver_zone.services.editorial_revisions import revise_driver_zone_draft
from apps.driver_zone.services.submissions import moderate_driver_zone_submission
from apps.users.models import (
    UserNotification,
    UserNotificationStatus,
    UserNotificationType,
)
from tests.driver_zone.helpers import (
    authenticated_client,
    create_moderator,
    create_post,
    create_user,
)

pytestmark = pytest.mark.django_db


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
    # Migrations bring pending entries of their own, and the assertion means "the queue holds
    # what this test put there", so the starting state is emptied.
    DriverZonePost.objects.all().delete()
    author = create_user(email="pending-author@example.com")
    pending_post = create_post(
        title="Materiał oczekujący na akceptację",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        author=author,
        content="Opis materiału czekającego w kolejce moderacji." * 3,
    )
    DriverZonePostStatusHistory.objects.create(
        post=pending_post,
        new_status=DriverZonePostStatus.PENDING,
        actor=author,
        note="Zgłoszenie czeka na decyzję moderatora.",
    )
    client = authenticated_client(create_moderator(email="staff-submission-reader@example.com"))

    response = client.get("/api/v1/driver-zone/moderation/submissions/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    item = response.data["items"][0]
    assert item["uuid"] == str(pending_post.uuid)
    assert item["status"] == DriverZonePostStatus.PENDING
    assert item["authorEmail"] == author.email
    assert item["content"] == pending_post.content
    assert item["statusHistory"][0]["newStatus"] == DriverZonePostStatus.PENDING
    assert item["statusHistory"][0]["newStatusLabel"] == "Do weryfikacji"
    assert item["statusHistory"][0]["actorName"] == author.get_full_name()


def test_staff_user_can_publish_pending_driver_zone_submission():
    moderator = create_moderator(email="publish-submission-moderator@example.com")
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

    history_entry = DriverZonePostStatusHistory.objects.get(post=post)
    assert history_entry.old_status == DriverZonePostStatus.PENDING
    assert history_entry.new_status == DriverZonePostStatus.PUBLISHED
    assert history_entry.actor == moderator
    assert history_entry.note == "Zweryfikowano i zaakceptowano."


def test_publishing_submission_notifies_author():
    moderator = create_moderator(
        email="publish-notification-moderator@example.com",
    )
    author = create_user(email="publish-notification-author@example.com")
    post = create_post(
        title="Materiał z powiadomieniem po publikacji",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        author=author,
    )
    client = authenticated_client(moderator)

    response = client.post(
        f"/api/v1/driver-zone/moderation/submissions/{post.uuid}/resolve/",
        {"action": DriverZoneSubmissionModerationAction.PUBLISH},
        format="json",
    )

    assert response.status_code == 200
    history_entry = DriverZonePostStatusHistory.objects.get(post=post)
    assert history_entry.new_status == DriverZonePostStatus.PUBLISHED
    assert history_entry.actor == moderator

    notification = UserNotification.objects.get(user=author)
    assert notification.type == UserNotificationType.DRIVER_ZONE_SUBMISSION
    assert notification.status == UserNotificationStatus.SUCCESS
    assert notification.title == "Zgłoszenie zostało opublikowane"
    # There is no screen of one's own submissions; the published material is the destination.
    assert notification.action_url == f"/strefa-kierowcy/materialy/{post.uuid}"
    assert notification.action_label == "Zobacz publikację"
    assert notification.deliveries.count() == 1


def test_rejecting_submission_notifies_author_with_reason_and_note():
    moderator = create_moderator(
        email="reject-notification-moderator@example.com",
    )
    author = create_user(email="reject-notification-author@example.com")
    post = create_post(
        title="Materiał z powiadomieniem po odrzuceniu",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        author=author,
    )
    client = authenticated_client(moderator)

    response = client.post(
        f"/api/v1/driver-zone/moderation/submissions/{post.uuid}/resolve/",
        {
            "action": DriverZoneSubmissionModerationAction.REJECT,
            "rejectionReason": DriverZoneSubmissionRejectionReason.LOW_QUALITY,
            "note": "Brakuje konkretnych wskazówek dla kursanta.",
        },
        format="json",
    )

    assert response.status_code == 200
    history_entry = DriverZonePostStatusHistory.objects.get(post=post)
    assert history_entry.new_status == DriverZonePostStatus.REJECTED
    assert history_entry.rejection_reason == DriverZoneSubmissionRejectionReason.LOW_QUALITY
    assert history_entry.note == "Brakuje konkretnych wskazówek dla kursanta."

    notification = UserNotification.objects.get(user=author)
    assert notification.type == UserNotificationType.DRIVER_ZONE_SUBMISSION
    assert notification.status == UserNotificationStatus.WARNING
    assert notification.title == "Zgłoszenie zostało odrzucone"
    assert "Niska jakość" in notification.message
    assert "Brakuje konkretnych wskazówek" in notification.message


def test_requesting_submission_changes_notifies_author():
    moderator = create_moderator(
        email="changes-notification-moderator@example.com",
    )
    author = create_user(email="changes-notification-author@example.com")
    post = create_post(
        title="Materiał z prośbą o poprawki",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        author=author,
    )
    client = authenticated_client(moderator)

    response = client.post(
        f"/api/v1/driver-zone/moderation/submissions/{post.uuid}/resolve/",
        {
            "action": DriverZoneSubmissionModerationAction.REQUEST_CHANGES,
            "note": "Dopisz ćwiczenia do wykonania po obejrzeniu materiału.",
        },
        format="json",
    )

    assert response.status_code == 200
    history_entry = DriverZonePostStatusHistory.objects.get(post=post)
    assert history_entry.new_status == DriverZonePostStatus.CHANGES_REQUESTED
    assert history_entry.note == "Dopisz ćwiczenia do wykonania po obejrzeniu materiału."

    notification = UserNotification.objects.get(user=author)
    assert notification.type == UserNotificationType.DRIVER_ZONE_SUBMISSION
    assert notification.status == UserNotificationStatus.WARNING
    assert notification.title == "Zgłoszenie wymaga poprawek"
    assert "Dopisz ćwiczenia" in notification.message


def test_staff_user_can_reject_pending_driver_zone_submission_with_reason():
    moderator = create_moderator(email="reject-submission-moderator@example.com")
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
    moderator = create_moderator(
        email="changes-submission-moderator@example.com",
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
    assert post.moderation_note == ("Dopisz konkretny cel materiału i usuń ogólny opis oferty.")


def test_staff_user_cannot_request_changes_without_note():
    moderator = create_moderator(email="changes-no-note@example.com")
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
    client = authenticated_client(create_moderator(email="staff-changes-queue@example.com"))

    response = client.get("/api/v1/driver-zone/moderation/submissions/")

    assert response.status_code == 200
    item_uuids = {item["uuid"] for item in response.data["items"]}
    assert str(pending_post.uuid) in item_uuids
    assert str(changes_requested_post.uuid) not in item_uuids


def test_staff_user_cannot_reject_pending_submission_without_reason():
    moderator = create_moderator(email="reject-no-reason@example.com")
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


def test_a_second_decision_on_an_entry_already_settled_is_refused():
    author = create_user(email="second-decision-author@example.com")
    post = create_post(
        title="Wpis rozstrzygany dwa razy",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        author=author,
    )
    # What the second moderator's view read before the first decision landed.
    read_by_second_moderator = DriverZonePost.objects.get(pk=post.pk)
    moderate_driver_zone_submission(
        moderator=create_moderator(email="first-decision@example.com"),
        post=post,
        action=DriverZoneSubmissionModerationAction.PUBLISH,
    )

    with pytest.raises(StaleWrite) as refusal:
        moderate_driver_zone_submission(
            moderator=create_moderator(email="second-decision@example.com"),
            post=read_by_second_moderator,
            action=DriverZoneSubmissionModerationAction.REJECT,
            rejection_reason=DriverZoneSubmissionRejectionReason.SPAM,
        )

    assert refusal.value.get_codes() == "submission_not_pending"
    post.refresh_from_db()
    assert post.status == DriverZonePostStatus.PUBLISHED
    assert post.rejection_reason == ""
    assert DriverZonePostStatusHistory.objects.filter(post=post).count() == 1
    assert UserNotification.objects.filter(user=author).count() == 1


def test_a_correction_of_an_entry_published_meanwhile_is_refused():
    post = create_post(
        title="Wpis poprawiany po publikacji",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
    )
    read_for_correction = DriverZonePost.objects.get(pk=post.pk)
    moderate_driver_zone_submission(
        moderator=create_moderator(email="publishes-first@example.com"),
        post=post,
        action=DriverZoneSubmissionModerationAction.PUBLISH,
    )

    with pytest.raises(StaleWrite):
        revise_driver_zone_draft(
            moderator=create_moderator(email="corrects-too-late@example.com"),
            post=read_for_correction,
            data={"title": "Tytuł zmieniony po publikacji"},
        )

    post.refresh_from_db()
    assert post.title == "Wpis poprawiany po publikacji"
    assert DriverZonePostStatusHistory.objects.filter(post=post).count() == 1


@pytest.mark.parametrize("with_account", [True, False], ids=["account", "guest"])
def test_a_moderator_cannot_revise_an_entry_a_person_wrote(with_account):
    post = create_post(
        title="Wpis napisany przez autora",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        author=create_user(email="person-author@example.com") if with_account else None,
    )
    client = authenticated_client(create_moderator(email="revises-a-person@example.com"))

    response = client.patch(
        f"/api/v1/driver-zone/moderation/submissions/{post.uuid}/revise/",
        {"title": "Tytuł przepisany przez redakcję"},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == ["submission_not_revisable"]
    post.refresh_from_db()
    assert post.title == "Wpis napisany przez autora"
    assert not DriverZonePostStatusHistory.objects.filter(post=post).exists()
