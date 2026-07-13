from datetime import timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import LessonOfficialEntryStatus, SchoolStaffMembership
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user
from tests.schools.lessons.factories import LessonOfficialEntryFactory

pytestmark = pytest.mark.django_db


def _make_manager(school):
    manager = create_user(f"inbox-manager-{school.pk}@example.com")
    return manager, SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        position="Kierownik",
        permissions=MANAGER_WORK_PERMISSIONS,
    )


def _inbox(client, school):
    return client.get(f"/api/v1/schools/memberships/{school.uuid}/operations/inbox/")


def _item(response, event_type):
    return next(item for item in response.data["items"] if item["eventType"] == event_type)


def test_lesson_documentation_missing_appears_and_vanishes_when_resolved():
    now = timezone.now()
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.DRAFT,
        ended_at=now - timedelta(hours=200),
    )
    manager, _ = _make_manager(entry.school)
    client = APIClient()
    client.force_authenticate(user=manager)

    response = _inbox(client, entry.school)

    assert response.status_code == 200
    item = _item(response, "LESSON_DOCUMENTATION_MISSING")
    assert item["bucket"] == "PRZETERMINOWANE"
    assert item["pilne"] is True
    assert item["subjectType"] == "lesson_official_entry"
    assert item["subjectUuid"] == str(entry.uuid)
    assert item["student"]["uuid"] == str(entry.enrollment.user.uuid)
    assert item["instructor"]["uuid"] == str(entry.lesson.instructor.user.uuid)
    assert item["owner"]["membershipUuid"] == str(entry.lesson.instructor.user.uuid)

    entry.status = LessonOfficialEntryStatus.SIGNED
    entry.save(update_fields=["status", "updated_at"])

    response = _inbox(client, entry.school)
    assert all(row["eventType"] != "LESSON_DOCUMENTATION_MISSING" for row in response.data["items"])


def test_lesson_signature_missing_uses_instructor_overdue_bucket():
    now = timezone.now()
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=now - timedelta(hours=80),
    )
    manager, _ = _make_manager(entry.school)
    client = APIClient()
    client.force_authenticate(user=manager)

    response = _inbox(client, entry.school)

    item = _item(response, "LESSON_SIGNATURE_MISSING")
    assert item["bucket"] == "DZIS"
    assert item["pilne"] is True


def test_documentation_items_hidden_without_permission():
    now = timezone.now()
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.DRAFT,
        ended_at=now - timedelta(hours=200),
    )
    user = create_user("inbox-no-doc-access@example.com")
    SchoolStaffMembership.objects.create(
        user=user,
        school=entry.school,
        permissions={"canViewStaff": True},
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = _inbox(client, entry.school)

    assert response.status_code == 200
    assert response.data["items"] == []
    assert response.data["counts"]["total"] == 0


def test_counts_match_returned_items():
    now = timezone.now()
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.DRAFT,
        ended_at=now - timedelta(hours=200),
    )
    manager, _ = _make_manager(entry.school)
    client = APIClient()
    client.force_authenticate(user=manager)

    response = _inbox(client, entry.school)

    counts = response.data["counts"]
    items = response.data["items"]
    assert counts["total"] == len(items)
    assert sum(counts["byBucket"].values()) == len(items)
    assert sum(counts["byType"].values()) == len(items)


def test_operations_inbox_requires_school_membership():
    user = create_user("inbox-outside@example.com")
    school = create_school("OSK Prywatna Skrzynka")
    client = APIClient()
    client.force_authenticate(user=user)

    response = _inbox(client, school)

    assert response.status_code == 404


def test_operations_inbox_excludes_inactive_membership():
    school = create_school("OSK Nieaktywna Skrzynka")
    user = create_user("inbox-inactive@example.com")
    membership = SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
        is_active=False,
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = _inbox(client, school)

    assert response.status_code == 404
    assert membership.is_active is False
