"""Outside a request a tenant-scoped read must declare its scope, or the model raises at the
first query instead of returning every school's rows. The suite's global scope is taken
back here, so the guard and the production declarations are proved.
"""

from contextlib import contextmanager
from datetime import date, timedelta

import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.common.db_scope import TenantScopeMissing, _scope_declared, global_scope
from apps.schools.models import (
    CourseChatMessage,
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    LessonDocumentationReminder,
    SchoolStaffMembershipStatus,
)
from apps.schools.models.choices import (
    LessonDocumentationReminderLevel,
    LessonOfficialEntryStatus,
)
from apps.schools.permissions import OFFICE_WORK_PERMISSIONS
from tests.helpers.schools import create_enrollment, create_membership, create_school, create_user
from tests.schools.lessons.factories import LessonOfficialEntryFactory

pytestmark = pytest.mark.django_db


@contextmanager
def outside_a_request():
    """Undo the suite-wide declaration, so the guard behaves as it does in a command."""
    token = _scope_declared.set(False)
    try:
        yield
    finally:
        _scope_declared.reset(token)


def _enrollment(email, school_name):
    return create_enrollment(
        user=create_user(email),
        school=create_school(school_name),
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )


@pytest.mark.parametrize(
    "model",
    [CourseDocument, CourseChatMessage],
    ids=["document", "chat_message"],
)
def test_reading_a_scoped_table_without_a_scope_raises(model):
    with outside_a_request(), pytest.raises(TenantScopeMissing):
        list(model.objects.all())


def test_the_message_names_the_way_out():
    """A guard nobody can act on gets deleted or worked around. This one says how."""
    with outside_a_request(), pytest.raises(TenantScopeMissing) as raised:
        list(CourseDocument.objects.all())

    assert "global_scope()" in str(raised.value)


def test_declaring_a_global_scope_allows_the_read():
    enrollment = _enrollment("guard-allowed@example.com", "OSK Strażnik")
    CourseDocument.objects.create(
        enrollment=enrollment,
        type=CourseDocumentType.PKK,
        status=CourseDocumentStatus.RECEIVED,
    )

    with outside_a_request(), global_scope():
        assert CourseDocument.objects.count() == 1


def test_a_related_read_is_guarded_too():
    """`enrollment.documents` is the shape a forgotten filter usually takes."""
    enrollment = _enrollment("guard-related@example.com", "OSK Relacja")

    with outside_a_request(), pytest.raises(TenantScopeMissing):
        list(enrollment.documents.all())


def test_deleting_an_enrollment_still_cascades_without_a_scope():
    """Cascades run on the base manager, which the guard does not reach,
    so a `delete()` never starts needing a declaration.
    """
    enrollment = _enrollment("guard-cascade@example.com", "OSK Kaskada")
    CourseDocument.objects.create(
        enrollment=enrollment,
        type=CourseDocumentType.PKK,
        status=CourseDocumentStatus.RECEIVED,
    )

    with outside_a_request():
        enrollment.delete()

    assert CourseDocument.objects.count() == 0


def test_the_demo_seed_declares_its_own_scope(seeded_questions):
    """The seed builds several schools at once, which is what the guard forbids.

    Run the way a person runs it, from a command, with no request anywhere, so
    that removing the declaration fails here instead of on someone's machine.
    """
    with outside_a_request():
        call_command("seed_demo_data", "--with-synthetic-school-data", verbosity=0)

    assert CourseDocument.objects.exists()


def test_the_documentation_reminder_command_escalates_without_a_scope(capsys):
    """`escalation_recipients` reads a tenant-scoped reverse relation from the daily scheduler,
    outside a request, so it declares its scope; it also filters on status, since revocation
    keeps the permissions. An active and a revoked office membership pin both.
    """
    entry = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.COMPLETED,
        ended_at=timezone.now() - timedelta(hours=200),
    )
    office_user = create_user("guard-escalation-office@example.com")
    create_membership(office_user, entry.school, OFFICE_WORK_PERMISSIONS)
    revoked_user = create_user("guard-escalation-revoked@example.com")
    create_membership(
        revoked_user,
        entry.school,
        OFFICE_WORK_PERMISSIONS,
        status=SchoolStaffMembershipStatus.REVOKED,
    )

    with outside_a_request():
        call_command("notify_lesson_documentation_reminders")

    assert capsys.readouterr().out.strip() == "Created 2 lesson documentation reminder(s)."
    recipients = set(
        LessonDocumentationReminder.objects.filter(
            official_entry=entry,
            level=LessonDocumentationReminderLevel.MANAGER_ESCALATION,
        ).values_list("recipient_id", flat=True)
    )
    assert recipients == {office_user.id, entry.lesson.instructor.user_id}
    assert revoked_user.id not in recipients
