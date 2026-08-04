"""L26-AN-09: the analytics cache is retired by the writes, not by a habit.

Signals rather than explicit calls at each mutation site, and that is the point.
An explicit call is kept until somebody adds the next place that completes a
lesson or records an instalment, and the bug it produces is the worst kind a
cache has: a panel that is confident and a week out of date. A signal cannot be
forgotten by a new call site because it does not depend on the call site knowing
it exists.

Only the three models the numbers are actually made of are listened to, so a
change to an unrelated table does not throw away work that is still correct.
"""

from django.db.models.signals import post_delete, post_save
from django.dispatch import receiver

from .models import CourseEnrollment, CourseInstallment, DrivingLesson
from .selectors.analytics_cache import bump_analytics_version


def _school_id_for(instance) -> int | None:
    school_id = getattr(instance, "school_id", None)
    if school_id is not None:
        return school_id
    # An instalment hangs off the enrollment, which is the thing that knows the
    # school. `enrollment_id` is loaded; the school is one attribute deeper.
    enrollment = getattr(instance, "enrollment", None)
    return getattr(enrollment, "school_id", None)


@receiver(post_save, sender=CourseEnrollment)
@receiver(post_delete, sender=CourseEnrollment)
@receiver(post_save, sender=DrivingLesson)
@receiver(post_delete, sender=DrivingLesson)
@receiver(post_save, sender=CourseInstallment)
@receiver(post_delete, sender=CourseInstallment)
def invalidate_school_analytics(sender, instance, **kwargs):
    school_id = _school_id_for(instance)
    if school_id is not None:
        bump_analytics_version(school_id)
