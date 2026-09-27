"""The analytics cache is retired by signals on the three models its numbers come from,
so a new call site that completes a lesson or records an instalment cannot forget it.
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
