"""L26-SEC-07 slice 2/2: outside a request, a tenant-scoped read must say so.

Row level security is the floor, but only where a request enters the restricted
role. Commands, scripts and future background jobs run as the owner, where no
floor exists, so the models refuse instead. The failure mode flips: forgetting
the scope yields an exception at the first query rather than every school's rows.

`conftest.py` declares a scope for the whole suite, because a test *is* the scope
it builds. These tests take that back so the guard is actually exercised, and the
declarations that production paths rely on are proved rather than assumed.
"""

from contextlib import contextmanager
from datetime import date, timedelta

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile
from django.core.management import call_command
from django.utils import timezone

from apps.common.db_scope import TenantScopeMissing, _scope_declared, global_scope
from apps.schools.models import (
    CourseChatMessage,
    CourseDocument,
    CourseDocumentAttachment,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    LessonDocumentationReminder,
    SchoolStaffMembershipStatus,
)
from apps.schools.models.choices import (
    LessonDocumentationReminderLevel,
    LessonOfficialEntryStatus,
)
from apps.schools.permissions import OFFICE_WORK_PERMISSIONS
from apps.schools.services.document_retention import purge_expired_document_attachments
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


def _attachment(document):
    return CourseDocumentAttachment.objects.create(
        document=document,
        file=SimpleUploadedFile("pkk.pdf", b"%PDF-1.4 skan", "application/pdf"),
        original_filename="pkk.pdf",
        content_type="application/pdf",
        size=13,
    )


@pytest.mark.parametrize(
    "model",
    [CourseDocument, CourseDocumentAttachment, CourseChatMessage],
    ids=["document", "attachment", "chat_message"],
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
    """Cascades run on the base manager, and must not start needing a declaration.

    Django collects related rows through `_base_manager`, so the guard does not
    reach them. Pinning that here because the opposite, every `delete()` in the
    codebase suddenly raising, is the way this change could go badly wrong.
    """
    enrollment = _enrollment("guard-cascade@example.com", "OSK Kaskada")
    document = CourseDocument.objects.create(
        enrollment=enrollment,
        type=CourseDocumentType.PKK,
        status=CourseDocumentStatus.RECEIVED,
    )
    _attachment(document)

    with outside_a_request():
        enrollment.delete()

    assert CourseDocument.objects.count() == 0
    assert CourseDocumentAttachment.objects.count() == 0


def test_retention_still_purges_when_run_the_way_a_command_runs_it(settings, tmp_path):
    """The declaration inside retention is load-bearing, so it gets a real test.

    Without it the purge would raise in production the first time cron ran it,
    and the audit's worry was the quieter version of the same bug, a purge that
    finds nothing and deletes nothing.
    """
    settings.MEDIA_ROOT = tmp_path
    enrollment = _enrollment("guard-retention@example.com", "OSK Retencja")
    document = CourseDocument.objects.create(
        enrollment=enrollment,
        type=CourseDocumentType.MEDICAL_CERTIFICATE,
        status=CourseDocumentStatus.PENDING,
    )
    _attachment(document)
    CourseDocumentAttachment.objects.update(created_at=timezone.now() - timedelta(days=31 * 30))
    CourseEnrollment.objects.update(status="COMPLETED")

    with outside_a_request():
        assert purge_expired_document_attachments() == 1


def test_the_retention_command_runs_the_way_the_scheduler_runs_it(settings, tmp_path):
    """`run_scheduled_tasks` (RT-01) fires this every 24h from its own container.

    Nothing else covers that path end to end: the scheduler's own tests patch
    `call_command` out, and the retention tests run under the suite-wide scope
    declaration, so both would stay green while the nightly container crashed on
    the first tick. Both entry points are exercised, the purge and the dry run,
    the dry run counts through a queryset that outlives the block declaring it,
    which is exactly the shape that would break quietly.
    """
    settings.MEDIA_ROOT = tmp_path
    enrollment = _enrollment("guard-scheduler@example.com", "OSK Scheduler")
    document = CourseDocument.objects.create(
        enrollment=enrollment,
        type=CourseDocumentType.MEDICAL_CERTIFICATE,
        status=CourseDocumentStatus.PENDING,
    )
    _attachment(document)
    CourseDocumentAttachment.objects.update(created_at=timezone.now() - timedelta(days=31 * 30))
    CourseEnrollment.objects.update(status="COMPLETED")

    # The assertions sit outside the block on purpose: reading a scoped model
    # with no scope is exactly what the guard forbids, so a check placed inside
    # would fail as itself rather than as the thing under test.
    with outside_a_request():
        call_command("purge_expired_document_attachments", "--dry-run", verbosity=0)
    assert CourseDocumentAttachment.objects.exists(), "a dry run must not delete"

    with outside_a_request():
        call_command("purge_expired_document_attachments", verbosity=0)
    assert not CourseDocumentAttachment.objects.exists()


def test_the_demo_seed_declares_its_own_scope(seeded_questions):
    """The seed builds several schools at once, which is what the guard forbids.

    Run the way a person runs it, from a command, with no request anywhere, so
    that removing the declaration fails here instead of on someone's machine.
    """
    with outside_a_request():
        call_command("seed_demo_data", "--with-synthetic-school-data", verbosity=0)

    assert CourseDocument.objects.exists()


def test_the_documentation_reminder_command_escalates_without_a_scope(capsys):
    """QA-TESTS-001: `escalation_recipients`'s `MANAGER_ESCALATION` branch reads
    `entry.school.staff_memberships`, a reverse relation on a tenant-scoped
    model, with no declared scope. `notify_lesson_documentation_reminders`
    runs from the daily scheduler, outside a request, same as retention above;
    the reminder tests run under the suite-wide declaration and never saw the
    `TenantScopeMissing` that aborted the whole day's run in production on the
    first entry past the escalation threshold.

    Because that branch had never once executed successfully before this fix,
    the security review that followed it caught a second, real defect: no
    `status` filter, so a revoked or suspended office membership (permissions
    are not cleared on revocation, `apps/schools/services/membership.py`)
    would still resolve as a recipient and be notified with a specific
    student's name. Both an active and a revoked office membership are in
    this fixture on purpose, to pin that the revoked one is excluded.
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
