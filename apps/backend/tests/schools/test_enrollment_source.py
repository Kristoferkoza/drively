"""Where a student came from is recorded, not inferred: it separates paid courses from ones
sold through the school's own channel, and is worth having only if the school cannot write it.
"""

import pytest

from apps.schools.models import CourseEnrollment, CourseEnrollmentSource

pytestmark = pytest.mark.django_db


def test_an_enrollment_defaults_to_the_schools_own_channel():
    """Fail-safe for measurement: a path that forgets the source counts as the direct channel,
    never as a sale the platform claims.
    """
    assert (
        CourseEnrollment._meta.get_field("source").default == CourseEnrollmentSource.SCHOOL_DIRECT
    )


def test_the_school_cannot_write_the_source_through_the_panel():
    """An attribution the measured party can edit measures nothing.

    No panel serializer exposes the field, so there is no request that can set
    it. This test fails the moment one starts to.
    """
    from apps.schools.serializers import enrollments as enrollment_serializers

    writable = []
    for name in dir(enrollment_serializers):
        candidate = getattr(enrollment_serializers, name)
        fields = getattr(getattr(candidate, "Meta", None), "fields", None)
        if fields and "source" in fields:
            writable.append(name)

    assert writable == [], writable


def test_the_backfill_key_is_the_payment_relation():
    """The migration reads `payment__isnull=False`, so the relation it depends
    on has to keep existing; renaming it would silently backfill nothing."""
    assert CourseEnrollment._meta.get_field("payment") is not None
