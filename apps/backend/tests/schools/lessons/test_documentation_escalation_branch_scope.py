"""QA-05. The documentation reminder does not name a learner out of scope.

The manager escalation gathers every active membership of the school and keeps
the ones allowed to lock the entry. Being allowed to lock it is a capability
question; being allowed to read who the learner is, is a branch question, and
the list only ever asked the first. An office member scoped to one branch was
therefore told by name which learner of another branch had an undocumented
drive, which is the one thing their scope exists to prevent.
"""

import pytest

from apps.schools.models import Branch, SchoolStaffMembership
from apps.schools.models.choices import (
    LessonDocumentationReminderLevel,
    SchoolStaffDataScope,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services.branches import ensure_default_branch
from apps.schools.services.lesson_documentation_reminders import escalation_recipients
from tests.helpers.schools import create_user
from tests.schools.lessons.factories import LessonOfficialEntryFactory

pytestmark = pytest.mark.django_db

MANAGER = LessonDocumentationReminderLevel.MANAGER_ESCALATION


def _office(school, email, *, scope, branches=()):
    membership = SchoolStaffMembership.objects.create(
        user=create_user(email),
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
        data_scope=scope,
    )
    membership.branches.set(branches)
    return membership


def test_the_escalation_reaches_the_lesson_branch_and_no_other():
    entry = LessonOfficialEntryFactory()
    school = entry.school
    here = ensure_default_branch(school)
    elsewhere = Branch.objects.create(school=school, name="Podgórze")

    entry.lesson.branch = here
    entry.lesson.save(update_fields=["branch", "updated_at"])

    ours = _office(
        school, "same-branch@example.com", scope=SchoolStaffDataScope.BRANCHES, branches=[here]
    )
    theirs = _office(
        school,
        "other-branch@example.com",
        scope=SchoolStaffDataScope.BRANCHES,
        branches=[elsewhere],
    )
    school_wide = _office(school, "school-wide@example.com", scope=SchoolStaffDataScope.SCHOOL)

    recipients = escalation_recipients(entry, level=MANAGER)

    assert ours.user in recipients
    assert school_wide.user in recipients
    # The leak this row exists to close: the reminder carries the learner's name.
    assert theirs.user not in recipients


def test_a_lesson_with_no_branch_reaches_only_school_wide_readers():
    entry = LessonOfficialEntryFactory()
    school = entry.school
    somewhere = ensure_default_branch(school)

    # Rows created before the branch was filled on creation still exist. They
    # are outside every narrowed scope rather than inside all of them, which is
    # the same reading `apply_branch_scope` gives an empty branch assignment.
    assert entry.lesson.branch_id is None

    scoped = _office(
        school, "scoped@example.com", scope=SchoolStaffDataScope.BRANCHES, branches=[somewhere]
    )
    school_wide = _office(school, "wide@example.com", scope=SchoolStaffDataScope.SCHOOL)

    recipients = escalation_recipients(entry, level=MANAGER)

    assert school_wide.user in recipients
    assert scoped.user not in recipients
