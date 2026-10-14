"""Golden parity test for lesson_documentation/access.py: the original single-key logic is
frozen as an oracle and the full truth table of keys and lesson ownership must agree.
Pure booleans over fakes, so it runs in the fast lane.
"""

from itertools import product

import pytest

from apps.schools.models import SchoolStaffDataScope
from apps.schools.selectors.staff_counts import TEACHING_LESSON_STATUSES
from apps.schools.services.lesson_documentation import access

_MEMBERSHIP_ID = 7
_OTHER_ID = 99

# Every permission key any access helper reads.
_KEYS = (
    "canManageLessons",
    "canTeachLessons",
    "canViewLessonDocumentation",
    "canEditLessonDocumentation",
    "canSignLessonDocumentation",
    "canViewTeachingNotes",
    "canEditTeachingNotes",
)


class _Membership:
    def __init__(self, permissions, data_scope=SchoolStaffDataScope.SCHOOL):
        self.permissions = permissions
        self.id = _MEMBERSHIP_ID
        # School-wide by default: branch narrowing has its own tests and would
        # only add a second dimension to an already exhaustive table.
        self.data_scope = data_scope


class _Lesson:
    def __init__(self, instructor_id):
        self.instructor_id = instructor_id


def _has(perms, key):
    return bool((perms or {}).get(key))


# --- Oracle: verbatim copy of the pre-refactor logic (frozen reference) -------


def _oracle_view_documentation(m, lesson):
    p = m.permissions
    if _has(p, "canManageLessons"):
        return True
    if _has(p, "canTeachLessons"):
        return bool(lesson.instructor_id and lesson.instructor_id == m.id)
    return bool(_has(p, "canViewLessonDocumentation") or _has(p, "canEditLessonDocumentation"))


def _oracle_view_teaching_note(m, lesson):
    p = m.permissions
    if _has(p, "canManageLessons"):
        return True
    if _has(p, "canViewTeachingNotes") and not _has(p, "canTeachLessons"):
        return True
    return bool(
        lesson.instructor_id
        and lesson.instructor_id == m.id
        and (
            _has(p, "canTeachLessons")
            or _has(p, "canViewTeachingNotes")
            or _has(p, "canEditTeachingNotes")
        )
    )


def _oracle_edit_official_entry(m, lesson):
    p = m.permissions
    if _has(p, "canManageLessons"):
        return True
    if _has(p, "canTeachLessons"):
        return bool(
            lesson.instructor_id
            and lesson.instructor_id == m.id
            and (_has(p, "canEditLessonDocumentation") or _has(p, "canSignLessonDocumentation"))
        )
    return bool(_has(p, "canEditLessonDocumentation"))


def _oracle_edit_teaching_note(m, lesson):
    p = m.permissions
    if _has(p, "canManageLessons"):
        return True
    if _has(p, "canEditTeachingNotes") and not _has(p, "canTeachLessons"):
        return True
    return bool(
        lesson.instructor_id
        and lesson.instructor_id == m.id
        and (_has(p, "canTeachLessons") or _has(p, "canEditTeachingNotes"))
    )


def _oracle_sign_official_entry(m, lesson):
    """Only the lesson's own instructor signs as instructor, a manager included."""
    p = m.permissions
    return bool(
        lesson.instructor_id
        and lesson.instructor_id == m.id
        and (
            _has(p, "canManageLessons")
            or _has(p, "canTeachLessons")
            or _has(p, "canSignLessonDocumentation")
        )
    )


def _oracle_confirm_student_signature(m, lesson):
    p = m.permissions
    if _has(p, "canManageLessons"):
        return True
    return bool(
        lesson.instructor_id
        and lesson.instructor_id == m.id
        and (_has(p, "canTeachLessons") or _has(p, "canSignLessonDocumentation"))
    )


def _oracle_correct_official_entry(m, lesson):
    p = m.permissions
    if _has(p, "canManageLessons"):
        return True
    if not _has(p, "canEditLessonDocumentation"):
        return False
    if _has(p, "canTeachLessons"):
        return bool(lesson.instructor_id and lesson.instructor_id == m.id)
    return True


def _oracle_export_official_entry(m, lesson):
    p = m.permissions
    if _has(p, "canManageLessons"):
        return True
    if not _has(p, "canEditLessonDocumentation"):
        return False
    if lesson is not None and _has(p, "canTeachLessons"):
        return bool(lesson.instructor_id and lesson.instructor_id == m.id)
    return True


def _oracle_view_audit_log(m, lesson):
    p = m.permissions
    if _has(p, "canManageLessons"):
        return True
    if not _has(p, "canEditLessonDocumentation"):
        return False
    if _has(p, "canTeachLessons"):
        return bool(lesson.instructor_id and lesson.instructor_id == m.id)
    return True


def _oracle_lock_official_entry(m, lesson):
    p = m.permissions
    if _has(p, "canManageLessons"):
        return True
    return bool(
        lesson.instructor_id
        and lesson.instructor_id == m.id
        and _has(p, "canSignLessonDocumentation")
    )


# (new function under test, oracle) pairs, all take (membership, lesson).
_LESSON_FUNCTIONS = [
    (access.can_view_lesson_documentation, _oracle_view_documentation),
    (access.can_view_lesson_teaching_note, _oracle_view_teaching_note),
    (access.can_edit_lesson_official_entry, _oracle_edit_official_entry),
    (access.can_edit_lesson_teaching_note, _oracle_edit_teaching_note),
    (access.can_sign_lesson_official_entry, _oracle_sign_official_entry),
    (access.can_confirm_lesson_student_signature, _oracle_confirm_student_signature),
    (access.can_correct_lesson_official_entry, _oracle_correct_official_entry),
    (access.can_export_lesson_official_entry, _oracle_export_official_entry),
    (access.can_view_lesson_documentation_audit_log, _oracle_view_audit_log),
    (access.can_lock_lesson_official_entry, _oracle_lock_official_entry),
]

_OWNERSHIP = [_MEMBERSHIP_ID, _OTHER_ID, None]


def _permission_dicts():
    for bits in product((False, True), repeat=len(_KEYS)):
        yield dict(zip(_KEYS, bits, strict=True))


@pytest.mark.parametrize(("new_fn", "oracle_fn"), _LESSON_FUNCTIONS)
def test_lesson_access_helpers_match_frozen_oracle(new_fn, oracle_fn):
    for perms in _permission_dicts():
        membership = _Membership(perms)
        for instructor_id in _OWNERSHIP:
            lesson = _Lesson(instructor_id)
            assert new_fn(membership, lesson) == oracle_fn(membership, lesson), (
                new_fn.__name__,
                perms,
                instructor_id,
            )


def test_export_without_lesson_matches_oracle():
    """``can_export_lesson_official_entry`` accepts ``lesson=None`` (bulk export)."""
    for perms in _permission_dicts():
        membership = _Membership(perms)
        assert access.can_export_lesson_official_entry(
            membership, None
        ) == _oracle_export_official_entry(membership, None)


# --- can_view_enrollment_documentation: own-scope resolved by a queryset -------


class _FakeExists:
    def __init__(self, value):
        self._value = value

    def exists(self):
        return self._value


class _FakeLessonRelation:
    def __init__(self, teaches):
        self._teaches = teaches
        self.filters = []

    def filter(self, **kwargs):
        self.filters.append(kwargs)
        return _FakeExists(self._teaches)


class _FakeEnrollment:
    def __init__(self, teaches):
        self.driving_lessons = _FakeLessonRelation(teaches)


def _oracle_view_enrollment(m, enrollment):
    p = m.permissions
    if _has(p, "canManageLessons"):
        return True
    if _has(p, "canTeachLessons"):
        return enrollment.driving_lessons.filter(
            instructor=m, status__in=TEACHING_LESSON_STATUSES
        ).exists()
    return bool(_has(p, "canViewLessonDocumentation") or _has(p, "canEditLessonDocumentation"))


@pytest.mark.parametrize("teaches", [True, False])
def test_enrollment_documentation_matches_oracle(teaches):
    for perms in _permission_dicts():
        membership = _Membership(perms)
        gated, expected = _FakeEnrollment(teaches), _FakeEnrollment(teaches)
        assert access.can_view_enrollment_documentation(
            membership, gated
        ) == _oracle_view_enrollment(membership, expected)
        # The fake answers any filter, so the lesson lookup itself is compared too.
        assert gated.driving_lessons.filters == expected.driving_lessons.filters


# --- apply_outstanding_documentation_scope: queryset branch selection ---------


class _FakeQuerySet:
    def __init__(self, filtered_by=None, empty=False):
        self.filtered_by = filtered_by
        self.empty = empty

    def filter(self, *args, **kwargs):
        # The engine filters with a ``Q``; unwrap it back to kwargs so the
        # descriptor stays readable and comparable to the oracle's.
        if args:
            (condition,) = args
            kwargs = dict(condition.children)
        return _FakeQuerySet(filtered_by=kwargs)

    def none(self):
        return _FakeQuerySet(empty=True)


def _scope_descriptor(base, result):
    """'all' untouched, 'none' emptied, else the filter kwargs."""
    if result is base:
        return "all"
    if result.empty:
        return "none"
    return result.filtered_by


def test_outstanding_documentation_scope_follows_the_stored_scope():
    """Reach comes from the stored scope field, not from which keys are held:
    the permission map no longer moves the boundary at all.
    """
    for perms in _permission_dicts():
        for scope, expected in (
            (SchoolStaffDataScope.SCHOOL, "all"),
            (SchoolStaffDataScope.OWN, {"lesson__instructor": _MEMBERSHIP_ID}),
        ):
            membership = _Membership(perms, data_scope=scope)
            base = _FakeQuerySet()
            got = _scope_descriptor(
                base, access.apply_outstanding_documentation_scope(base, membership)
            )
            if expected == "all":
                assert got == expected, (perms, scope)
            else:
                assert got == {"lesson__instructor": membership}, (perms, scope)
