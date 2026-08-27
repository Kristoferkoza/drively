"""L26-ABAC-02: the object-scope engine.

The rule under test is that effective access is the **maximum** of what a
subject holds, never a subtraction. The spec's own sketch chains ``if/elif``,
which would take an instructor's own lessons away the moment they were also
assigned to a branch, the case pinned by
``test_instructor_in_a_branch_keeps_own_lessons_outside_it``.
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import Branch, CourseEnrollment, DrivingLesson
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.selectors.object_scope import (
    has_school_wide_scope,
    instructor_within_branch_scope,
    visible_to,
)
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
    get_category,
)

pytestmark = pytest.mark.django_db

OFFICE_ONLY = {**EMPTY_WORK_PERMISSIONS, "canManageStudents": True}


@pytest.fixture
def school():
    return create_school("OSK Object Scope")


def _membership(school, permissions, *, email, all_branches=True, branches=()):
    membership = create_membership(
        create_user(email),
        school,
        permissions,
        all_branches=all_branches,
    )
    if branches:
        membership.branches.set(branches)
    return membership


def _lesson(school, instructor, *, branch=None, days=1):
    """A lesson needs exactly one source (enrollment xor hour balance)."""
    starts_at = timezone.now() + timedelta(days=days)
    enrollment = CourseEnrollment.objects.create(
        user=create_user(f"scope-student-{days}-{instructor.id}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    return DrivingLesson.objects.create(
        school=school,
        category=get_category("B"),
        enrollment=enrollment,
        instructor=instructor,
        branch=branch,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(hours=2),
        status="SCHEDULED",
    )


def _scoped(school, membership):
    return set(
        visible_to(
            DrivingLesson.objects.filter(school=school), membership, owner_field="instructor"
        ).values_list("id", flat=True)
    )


def test_manager_sees_the_whole_school(school):
    manager = _membership(school, MANAGER_WORK_PERMISSIONS, email="scope-manager@example.com")
    instructor = _membership(school, INSTRUCTOR_WORK_PERMISSIONS, email="scope-i1@example.com")
    mine = _lesson(school, instructor)

    assert _scoped(school, manager) == {mine.id}
    assert has_school_wide_scope(manager)


def test_instructor_sees_only_their_own_lessons(school):
    first = _membership(school, INSTRUCTOR_WORK_PERMISSIONS, email="scope-i2@example.com")
    second = _membership(school, INSTRUCTOR_WORK_PERMISSIONS, email="scope-i3@example.com")
    mine = _lesson(school, first)
    _lesson(school, second, days=2)

    assert _scoped(school, first) == {mine.id}
    assert not has_school_wide_scope(first)


def test_office_limited_to_a_branch_sees_that_branch(school):
    branch = Branch.objects.create(school=school, name="Mokotów")
    other = Branch.objects.create(school=school, name="Praga")
    instructor = _membership(school, INSTRUCTOR_WORK_PERMISSIONS, email="scope-i4@example.com")
    clerk = _membership(
        school,
        OFFICE_ONLY,
        email="scope-office@example.com",
        all_branches=False,
        branches=[branch],
    )
    here = _lesson(school, instructor, branch=branch)
    _lesson(school, instructor, branch=other, days=2)

    assert _scoped(school, clerk) == {here.id}


def test_instructor_in_a_branch_keeps_own_lessons_outside_it(school):
    """Most-permissive: branch standing adds reach, it never removes it."""
    branch = Branch.objects.create(school=school, name="Mokotów")
    other = Branch.objects.create(school=school, name="Praga")
    teaching_clerk = _membership(
        school,
        {**OFFICE_ONLY, "canTeachLessons": True},
        email="scope-both@example.com",
        all_branches=False,
        branches=[branch],
    )
    colleague = _membership(school, INSTRUCTOR_WORK_PERMISSIONS, email="scope-i5@example.com")

    own_elsewhere = _lesson(school, teaching_clerk, branch=other)
    branch_lesson = _lesson(school, colleague, branch=branch, days=2)
    _lesson(school, colleague, branch=other, days=3)

    assert _scoped(school, teaching_clerk) == {own_elsewhere.id, branch_lesson.id}


def test_office_without_any_branch_reaches_nothing(school):
    """An empty branch set means none, ``all_branches`` is what says all."""
    instructor = _membership(school, INSTRUCTOR_WORK_PERMISSIONS, email="scope-i6@example.com")
    _lesson(school, instructor)
    clerk = _membership(school, OFFICE_ONLY, email="scope-nobranch@example.com", all_branches=False)

    assert _scoped(school, clerk) == set()


def test_a_roleless_membership_and_a_missing_one_reach_nothing(school):
    instructor = _membership(school, INSTRUCTOR_WORK_PERMISSIONS, email="scope-i7@example.com")
    _lesson(school, instructor)
    nobody = _membership(school, EMPTY_WORK_PERMISSIONS, email="scope-nobody@example.com")

    assert _scoped(school, nobody) == set()
    assert _scoped(school, None) == set()


def test_a_finance_only_membership_no_longer_reaches_the_whole_school(school):
    """QA-SEC-003: ``canManageFinances`` alone used to read as ``is_manager``
    and reset the branch narrowing for the whole object-scope engine. A
    finance-only membership is neither office nor instructor, so it now
    reaches nothing, the same as any other roleless membership."""
    finance_only = _membership(
        school,
        {**EMPTY_WORK_PERMISSIONS, "canManageFinances": True},
        email="scope-finance-only@example.com",
    )
    instructor = _membership(school, INSTRUCTOR_WORK_PERMISSIONS, email="scope-i8@example.com")
    _lesson(school, instructor)

    assert not has_school_wide_scope(finance_only)
    assert _scoped(school, finance_only) == set()


def test_a_membership_with_only_the_explicit_permission_reaches_the_whole_school(school):
    """The counterpart of the regression above: the explicit permission is
    sufficient on its own, with no other manager-shaped permission held."""
    operations_only = _membership(
        school,
        {**EMPTY_WORK_PERMISSIONS, "canManageSchoolOperations": True},
        email="scope-operations-only@example.com",
    )
    instructor = _membership(school, INSTRUCTOR_WORK_PERMISSIONS, email="scope-i9@example.com")
    mine = _lesson(school, instructor)

    assert has_school_wide_scope(operations_only)
    assert _scoped(school, operations_only) == {mine.id}


def test_role_is_derived_from_permissions_not_stored(school):
    """There is no role column left to drift.

    The four ``is_*`` columns were dropped in this slice precisely because
    nothing kept them in step with the permissions they named, a membership
    created after the introducing migration carried ``False`` in all four, so an
    engine reading them would have handed the whole school to nobody.
    """
    manager = _membership(school, MANAGER_WORK_PERMISSIONS, email="scope-derived@example.com")
    manager.refresh_from_db()

    assert not hasattr(manager, "is_manager")
    assert has_school_wide_scope(manager) is True


def test_owner_field_is_honoured_across_a_join(school):
    """The reference call site scopes through ``lesson__instructor``."""
    first = _membership(school, INSTRUCTOR_WORK_PERMISSIONS, email="scope-join1@example.com")
    second = _membership(school, INSTRUCTOR_WORK_PERMISSIONS, email="scope-join2@example.com")
    mine = _lesson(school, first)
    _lesson(school, second, days=2)

    scoped = visible_to(
        DrivingLesson.objects.filter(school=school), first, owner_field="instructor"
    )
    assert list(scoped.values_list("id", flat=True)) == [mine.id]


def test_fixture_puts_lessons_in_the_future(school):
    """Guards the fixture itself: a broken date would fake every result above."""
    instructor = _membership(school, INSTRUCTOR_WORK_PERMISSIONS, email="scope-date@example.com")
    lesson = _lesson(school, instructor)

    assert lesson.starts_at > timezone.now()


# QA-SEC-002 (part 2): the calendar never filters events by a `branch` column,
# it only decides which instructor ids it fetches for, so admission has to be
# checked against the instructor picked rather than a queryset row.


def test_office_reaches_only_instructors_sharing_its_branch(school):
    branch = Branch.objects.create(school=school, name="Mokotów")
    other = Branch.objects.create(school=school, name="Praga")
    clerk = _membership(
        school,
        OFFICE_ONLY,
        email="calscope-clerk@example.com",
        all_branches=False,
        branches=[branch],
    )
    same_branch = _membership(
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        email="calscope-i1@example.com",
        all_branches=False,
        branches=[branch],
    )
    other_branch = _membership(
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        email="calscope-i2@example.com",
        all_branches=False,
        branches=[other],
    )

    assert instructor_within_branch_scope(clerk, same_branch) is True
    assert instructor_within_branch_scope(clerk, other_branch) is False


def test_office_reaches_an_unrestricted_instructor_regardless_of_its_own_branch(school):
    """`all_branches=True` on either side means "reaches everywhere"."""
    branch = Branch.objects.create(school=school, name="Mokotów")
    clerk = _membership(
        school,
        OFFICE_ONLY,
        email="calscope-clerk2@example.com",
        all_branches=False,
        branches=[branch],
    )
    floating = _membership(school, INSTRUCTOR_WORK_PERMISSIONS, email="calscope-i3@example.com")

    assert instructor_within_branch_scope(clerk, floating) is True


def test_office_with_all_branches_reaches_a_branch_scoped_instructor(school):
    branch = Branch.objects.create(school=school, name="Mokotów")
    clerk = _membership(school, OFFICE_ONLY, email="calscope-clerk3@example.com")
    scoped = _membership(
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        email="calscope-i4@example.com",
        all_branches=False,
        branches=[branch],
    )

    assert instructor_within_branch_scope(clerk, scoped) is True


def test_manager_reaches_every_instructor_branches_aside(school):
    branch = Branch.objects.create(school=school, name="Mokotów")
    manager = _membership(school, MANAGER_WORK_PERMISSIONS, email="calscope-manager@example.com")
    scoped = _membership(
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        email="calscope-i5@example.com",
        all_branches=False,
        branches=[branch],
    )

    assert instructor_within_branch_scope(manager, scoped) is True


def test_a_finance_only_membership_no_longer_reaches_every_instructor(school):
    """QA-SEC-003: the same regression as the object-scope engine's other two
    functions, in `instructor_within_branch_scope`. `canManageFinances` alone
    used to read as `is_manager` and reach any instructor's calendar."""
    branch = Branch.objects.create(school=school, name="Mokotów")
    finance_only = _membership(
        school,
        {**EMPTY_WORK_PERMISSIONS, "canManageFinances": True},
        email="calscope-finance-only@example.com",
    )
    scoped = _membership(
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        email="calscope-i10@example.com",
        all_branches=False,
        branches=[branch],
    )

    assert instructor_within_branch_scope(finance_only, scoped) is False


def test_a_membership_with_only_the_explicit_permission_reaches_every_instructor(school):
    branch = Branch.objects.create(school=school, name="Mokotów")
    operations_only = _membership(
        school,
        {**EMPTY_WORK_PERMISSIONS, "canManageSchoolOperations": True},
        email="calscope-operations-only@example.com",
    )
    scoped = _membership(
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        email="calscope-i11@example.com",
        all_branches=False,
        branches=[branch],
    )

    assert instructor_within_branch_scope(operations_only, scoped) is True


def test_a_plain_instructor_reaches_only_themselves(school):
    first = _membership(school, INSTRUCTOR_WORK_PERMISSIONS, email="calscope-i6@example.com")
    second = _membership(school, INSTRUCTOR_WORK_PERMISSIONS, email="calscope-i7@example.com")

    assert instructor_within_branch_scope(first, first) is True
    assert instructor_within_branch_scope(first, second) is False


def test_office_without_any_branch_reaches_no_one_else(school):
    """Same fail-closed rule as `visible_to()`: an empty branch set is never "all"."""
    branch = Branch.objects.create(school=school, name="Mokotów")
    clerk = _membership(
        school, OFFICE_ONLY, email="calscope-clerk4@example.com", all_branches=False
    )
    # Also branch-scoped (not `all_branches=True`), or its own reach would
    # short-circuit the comparison this test is isolating.
    other_instructor = _membership(
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        email="calscope-i8@example.com",
        all_branches=False,
        branches=[branch],
    )

    assert instructor_within_branch_scope(clerk, other_instructor) is False
    assert instructor_within_branch_scope(clerk, clerk) is True


def test_a_missing_membership_or_instructor_reaches_nothing(school):
    someone = _membership(school, INSTRUCTOR_WORK_PERMISSIONS, email="calscope-i9@example.com")

    assert instructor_within_branch_scope(None, someone) is False
    assert instructor_within_branch_scope(someone, None) is False
