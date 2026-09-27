"""School app signal receivers.
A membership may be scoped only to its own school's branches, whichever path writes the
M2M, and an ``m2m_changed`` receiver is the only place that sees every path.
"""

from django.core.exceptions import ValidationError
from django.db.models.signals import m2m_changed, post_save
from django.dispatch import receiver

from apps.payments.signals import payment_refund_succeeded

from .models import (
    Branch,
    CandidateProfile,
    CandidateProfileStatus,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    SchoolStaffMembership,
)

_CROSS_SCHOOL_BRANCH_ERROR = "Oddział musi należeć do tej samej szkoły co członkostwo."


@receiver(m2m_changed, sender=SchoolStaffMembership.branches.through)
def reject_cross_school_membership_branches(sender, instance, action, reverse, pk_set, **kwargs):
    """Fail closed on any attempt to link a membership to another school's branch."""
    if action != "pre_add" or not pk_set:
        return

    if not reverse:
        # instance is a membership; pk_set are branch pks being added to it.
        conflict = (
            Branch.objects.filter(pk__in=pk_set).exclude(school_id=instance.school_id).exists()
        )
    else:
        # instance is a branch; pk_set are membership pks being linked to it.
        conflict = (
            SchoolStaffMembership.objects.filter(pk__in=pk_set)
            .exclude(school_id=instance.school_id)
            .exists()
        )

    if conflict:
        raise ValidationError(_CROSS_SCHOOL_BRANCH_ERROR, code="cross_school_branch")


@receiver(payment_refund_succeeded)
def sync_course_payment_after_refund(sender, session, **kwargs):
    """Keep the school side truthful after a refund made in apps.payments: a refunded course
    stops reading as paid and a refunded package stops spending hours.
    """
    from .services.payments import (
        sync_course_payment_refund_state,
        unwind_school_service_fulfilment_after_refund,
    )

    sync_course_payment_refund_state(session)
    unwind_school_service_fulfilment_after_refund(session)


@receiver(post_save, sender=CourseExam)
def archive_candidate_profile_after_passed_state_exam(sender, instance, **kwargs):
    """A passed state practical exam closes the candidate profile (art. 10c), whichever of the
    recording paths wrote it; internal and theory exams do not end the case.
    """
    if instance.status != CourseExamStatus.PASSED:
        return
    if instance.kind != CourseExamKind.STATE:
        return
    if instance.type != CourseExamType.PRACTICAL:
        return

    from .services.candidate_profile import archive

    enrollment = instance.enrollment
    profile = (
        CandidateProfile.objects.filter(user_id=enrollment.user_id, category=enrollment.category)
        .exclude(status=CandidateProfileStatus.ARCHIVED)
        .first()
    )

    # A course with no profile recorded is normal: the number is typed in by a
    # person and may never have arrived. Passing has to work regardless.
    if profile is not None:
        archive(profile)
