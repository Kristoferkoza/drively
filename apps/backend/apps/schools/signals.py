"""School app signal receivers.

Two security-critical invariants that no single write path can own.

The first: a staff membership can only be scoped to branches of *its own*
school. Branch scope sits strictly inside tenant scope (IDENT-02), so this must
hold no matter which write path (service, admin, future settings UI, seed)
assigns the M2M, a ``m2m_changed`` receiver is the only place that catches
every path, including the reverse relation.

The second: a deleted document attachment takes its stored file with it. Django
never removes the file behind a ``FileField`` when the row goes, so every
cascade, a purged enrollment, a reset seed, a removed school, used to leave
the student's scan (PKK, medical certificate, guardian consent) readable on
disk with nothing in the database pointing at it. A ``post_delete`` receiver is
again the only universal hook: it fires for cascades and querysets alike, which
a service-level delete could never cover (SEC-02).
"""

from django.core.exceptions import ValidationError
from django.db import transaction
from django.db.models.signals import m2m_changed, post_delete, post_save
from django.dispatch import receiver

from apps.payments.signals import payment_refund_succeeded

from .models import (
    Branch,
    CandidateProfile,
    CandidateProfileStatus,
    CourseDocumentAttachment,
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
        raise ValidationError(_CROSS_SCHOOL_BRANCH_ERROR)


@receiver(post_delete, sender=CourseDocumentAttachment)
def delete_attachment_file_from_storage(sender, instance, **kwargs):
    """Drop the stored scan once its row is gone, on commit.

    Deferred to commit because the reverse order would be worse than the bug:
    a rollback after the file is unlinked leaves a live row pointing at nothing,
    while a rollback before it leaves the file exactly where it was.
    """
    stored_file = instance.file
    if not stored_file:
        return

    storage, name = stored_file.storage, stored_file.name
    transaction.on_commit(lambda: storage.delete(name))


@receiver(payment_refund_succeeded)
def sync_course_payment_after_refund(sender, session, **kwargs):
    """Keep the school side truthful after a refund (FIN-01).

    Refunds are created in apps.payments (admin panel, complaint resolution);
    without this mirror the school panel keeps reporting a fully refunded
    course as paid, and a refunded service package keeps its hours spendable.
    """
    from .services.payments import (
        sync_course_payment_refund_state,
        unwind_school_service_fulfilment_after_refund,
    )

    sync_course_payment_refund_state(session)
    unwind_school_service_fulfilment_after_refund(session)


@receiver(post_save, sender=CourseExam)
def archive_candidate_profile_after_passed_state_exam(sender, instance, **kwargs):
    """A passed state practical exam closes the candidate profile (art. 10c).

    A receiver rather than a call in the views: an exam result is recorded from
    four places today, and the profile has to close whichever one did it. That
    is the same property the m2m receiver above relies on.

    Only the state practical exam ends the case. An internal exam is the
    school's own, and a passed theory exam is a step on the way.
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
