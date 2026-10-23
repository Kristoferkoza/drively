from datetime import date

import pytest
from django.contrib.auth.models import Permission
from django.core.cache import cache

from apps.schools.models import (
    ContentReport,
    ContentReportReason,
    ContentReportStatus,
    SchoolReview,
    SchoolReviewStatus,
)
from apps.schools.permissions import OWNER_WORK_PERMISSIONS
from apps.schools.services.course_chat import send_course_chat_message
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user, get_category
from tests.helpers.throttling import throttle_rate
from tests.schools.lessons.test_student_booking import _create_student_booking_fixture

pytestmark = pytest.mark.django_db


@pytest.fixture(autouse=True)
def _clear_throttle_cache():
    cache.clear()
    yield
    cache.clear()


def _grant_content_moderator(user):
    user.is_staff = True
    user.user_permissions.add(Permission.objects.get(codename="manage_content_moderation"))
    user.save(update_fields=["is_staff"])
    return user


def _create_review(*, school=None, status=SchoolReviewStatus.PUBLIC, author=None):
    school = school or create_school("OSK Zgloszenia")
    return SchoolReview.objects.create(
        school=school,
        author=author,
        author_name="Kursant Testowy",
        category=get_category("B"),
        rating=3,
        date=date(2026, 5, 1),
        comment="Treść wymagająca zgłoszenia.",
        status=status,
    )


def test_any_signed_in_user_can_report_a_public_review_not_only_its_author():
    author = create_user("review-author@example.com")
    reporter = create_user("review-reporter@example.com")
    review = _create_review(author=author)
    client = authenticated_client(reporter)

    response = client.post(
        f"/api/v1/schools/reviews/{review.uuid}/report/",
        {"reason": ContentReportReason.OFFENSIVE, "note": "Obraźliwy komentarz."},
        format="json",
    )

    assert response.status_code == 201
    report = ContentReport.objects.get(uuid=response.data["uuid"])
    assert report.reporter == reporter
    assert report.content_object == review
    assert report.reason == ContentReportReason.OFFENSIVE
    assert report.status == ContentReportStatus.NEW


def test_reporting_a_hidden_review_returns_404():
    reporter = create_user("hidden-review-reporter@example.com")
    review = _create_review(status=SchoolReviewStatus.HIDDEN)
    client = authenticated_client(reporter)

    response = client.post(
        f"/api/v1/schools/reviews/{review.uuid}/report/",
        {"reason": ContentReportReason.SPAM},
        format="json",
    )

    assert response.status_code == 404


def test_student_can_report_a_chat_message_from_their_own_course():
    student, _school, enrollment, instructor, *_ = _create_student_booking_fixture()
    message = send_course_chat_message(
        enrollment=enrollment, sender=instructor.user, body="Wiadomość do zgłoszenia"
    )
    client = authenticated_client(student)

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/chat/messages/{message.uuid}/report/",
        {"reason": ContentReportReason.HARASSMENT},
        format="json",
    )

    assert response.status_code == 201
    report = ContentReport.objects.get(uuid=response.data["uuid"])
    assert report.content_object == message
    assert report.reporter == student


def test_student_cannot_report_their_own_chat_message():
    student, _school, enrollment, *_ = _create_student_booking_fixture()
    message = send_course_chat_message(enrollment=enrollment, sender=student, body="Moja wiadomość")
    client = authenticated_client(student)

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/chat/messages/{message.uuid}/report/",
        {"reason": ContentReportReason.SPAM},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == ["own_message_not_reportable"]
    assert not ContentReport.objects.exists()


def test_stranger_cannot_report_a_message_in_someone_elses_course_chat():
    _student, _school, enrollment, instructor, *_ = _create_student_booking_fixture()
    message = send_course_chat_message(
        enrollment=enrollment, sender=instructor.user, body="Wiadomość"
    )
    stranger = create_user("obcy-zglaszajacy@example.com")
    client = authenticated_client(stranger)

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/chat/messages/{message.uuid}/report/",
        {"reason": ContentReportReason.SPAM},
        format="json",
    )

    assert response.status_code == 404
    assert not ContentReport.objects.exists()


def test_assigned_staff_can_report_a_message_from_their_course_thread():
    student, school, enrollment, instructor, *_ = _create_student_booking_fixture()
    message = send_course_chat_message(enrollment=enrollment, sender=student, body="Halo")
    client = authenticated_client(instructor.user)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}"
        f"/chat/messages/{message.uuid}/report/",
        {"reason": ContentReportReason.OTHER, "note": "Prośba o kontakt poza aplikacją."},
        format="json",
    )

    assert response.status_code == 201
    report = ContentReport.objects.get(uuid=response.data["uuid"])
    assert report.content_object == message
    assert report.reporter == instructor.user


@pytest.mark.parametrize("author", ["instructor", "reporter"])
def test_staff_cannot_report_a_message_written_by_the_schools_own_staff(author):
    _student, school, enrollment, instructor, *_ = _create_student_booking_fixture()
    owner = create_user("wlasciciel-zglaszajacy@example.com")
    create_membership(owner, school, {**OWNER_WORK_PERMISSIONS})
    sender = instructor.user if author == "instructor" else owner
    message = send_course_chat_message(enrollment=enrollment, sender=sender, body="Odpowiedź")
    client = authenticated_client(owner)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}"
        f"/chat/messages/{message.uuid}/report/",
        {"reason": ContentReportReason.HARASSMENT},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"] == ["staff_message_not_reportable"]
    assert not ContentReport.objects.exists()


def test_unrelated_staff_cannot_report_a_message_outside_their_assigned_course():
    _student, school, enrollment, _instructor, *_ = _create_student_booking_fixture()
    message = send_course_chat_message(enrollment=enrollment, sender=enrollment.user, body="Halo")
    other_instructor_user = create_user("other-instructor@example.com")
    create_membership(other_instructor_user, school, {"canTeachLessons": True})
    client = authenticated_client(other_instructor_user)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}"
        f"/chat/messages/{message.uuid}/report/",
        {"reason": ContentReportReason.SPAM},
        format="json",
    )

    assert response.status_code == 404


def test_content_moderation_queue_rejects_school_staff_without_the_permission():
    manager = create_user("moderation-queue-manager@example.com")
    school = create_school("OSK Bez moderacji")
    create_membership(manager, school, {"canManageStudents": True, "canManageStaff": True})
    client = authenticated_client(manager)

    response = client.get("/api/v1/schools/admin/content-reports/")

    assert response.status_code == 403


def test_content_moderation_queue_rejects_staff_user_without_permission():
    staff_user = create_user("plain-staff@example.com", is_staff=True)
    client = authenticated_client(staff_user)

    response = client.get("/api/v1/schools/admin/content-reports/")

    assert response.status_code == 403


def test_content_moderator_can_list_and_resolve_a_review_report_as_founded():
    moderator = _grant_content_moderator(create_user("content-moderator@example.com"))
    reporter = create_user("founded-report-reporter@example.com")
    review = _create_review()
    client = authenticated_client(reporter)
    create_response = client.post(
        f"/api/v1/schools/reviews/{review.uuid}/report/",
        {"reason": ContentReportReason.OFFENSIVE},
        format="json",
    )
    report_uuid = create_response.data["uuid"]

    moderator_client = authenticated_client(moderator)
    list_response = moderator_client.get("/api/v1/schools/admin/content-reports/")
    assert list_response.status_code == 200
    assert any(item["uuid"] == report_uuid for item in list_response.data)

    resolve_response = moderator_client.post(
        f"/api/v1/schools/admin/content-reports/{report_uuid}/resolve/",
        {"resolutionNote": "Potwierdzona obraźliwa treść.", "hideContent": True},
        format="json",
    )

    assert resolve_response.status_code == 200
    assert resolve_response.data["status"] == ContentReportStatus.RESOLVED
    review.refresh_from_db()
    assert review.status == SchoolReviewStatus.HIDDEN


def test_dismissing_a_review_report_does_not_hide_the_review():
    moderator = _grant_content_moderator(create_user("content-moderator-dismiss@example.com"))
    reporter = create_user("dismissed-report-reporter@example.com")
    review = _create_review()
    client = authenticated_client(reporter)
    create_response = client.post(
        f"/api/v1/schools/reviews/{review.uuid}/report/",
        {"reason": ContentReportReason.OTHER},
        format="json",
    )
    report_uuid = create_response.data["uuid"]

    moderator_client = authenticated_client(moderator)
    resolve_response = moderator_client.post(
        f"/api/v1/schools/admin/content-reports/{report_uuid}/resolve/",
        {"resolutionNote": "Brak naruszenia."},
        format="json",
    )

    assert resolve_response.status_code == 200
    review.refresh_from_db()
    assert review.status == SchoolReviewStatus.PUBLIC


def test_content_moderator_sees_the_real_chat_message_in_the_queue():
    """Chat messages sit under row-level security and the moderation queue has no school in
    scope, so without ``operator_scope`` a reported message would read back as deleted.
    """
    student, school, enrollment, instructor, *_ = _create_student_booking_fixture()
    message = send_course_chat_message(
        enrollment=enrollment, sender=instructor.user, body="Sprośna wiadomość"
    )
    reporter_client = authenticated_client(student)
    create_response = reporter_client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/chat/messages/{message.uuid}/report/",
        {"reason": ContentReportReason.HARASSMENT},
        format="json",
    )
    report_uuid = create_response.data["uuid"]

    moderator = _grant_content_moderator(create_user("chat-report-moderator@example.com"))
    moderator_client = authenticated_client(moderator)
    list_response = moderator_client.get("/api/v1/schools/admin/content-reports/")

    assert list_response.status_code == 200
    item = next(row for row in list_response.data if row["uuid"] == report_uuid)
    assert item["targetType"] == "chat_message"
    assert item["targetPreview"] == "Sprośna wiadomość"
    assert item["targetAuthorName"] == "Adam Instruktor"
    assert item["schoolName"] == school.name


def test_reporting_the_same_review_twice_does_not_duplicate_the_queue_entry():
    reporter = create_user("repeat-reporter@example.com")
    review = _create_review()
    client = authenticated_client(reporter)

    first = client.post(
        f"/api/v1/schools/reviews/{review.uuid}/report/",
        {"reason": ContentReportReason.SPAM},
        format="json",
    )
    second = client.post(
        f"/api/v1/schools/reviews/{review.uuid}/report/",
        {"reason": ContentReportReason.OFFENSIVE},
        format="json",
    )

    assert first.status_code == 201
    assert second.status_code == 201
    assert first.data["uuid"] == second.data["uuid"]
    assert ContentReport.objects.filter(reporter=reporter).count() == 1


@throttle_rate("content_report")
def test_report_creation_is_rate_limited_per_account():
    reporter = create_user("throttled-reporter@example.com")
    review = _create_review()
    other_review = _create_review(school=review.school)
    client = authenticated_client(reporter)

    first = client.post(
        f"/api/v1/schools/reviews/{review.uuid}/report/",
        {"reason": ContentReportReason.SPAM},
        format="json",
    )
    second = client.post(
        f"/api/v1/schools/reviews/{other_review.uuid}/report/",
        {"reason": ContentReportReason.SPAM},
        format="json",
    )

    assert first.status_code == 201
    assert second.status_code == 429
    assert ContentReport.objects.count() == 1
