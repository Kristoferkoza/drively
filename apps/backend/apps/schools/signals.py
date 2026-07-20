"""School app signal receivers.

Currently a single, security-critical invariant: a staff membership can only be
scoped to branches of *its own* school. Branch scope sits strictly inside tenant
scope (IDENT-02), so this must hold no matter which write path (service, admin,
future settings UI, seed) assigns the M2M — a ``m2m_changed`` receiver is the
only place that catches every path, including the reverse relation.
"""

from django.core.exceptions import ValidationError
from django.db.models.signals import m2m_changed
from django.dispatch import receiver

from .models import Branch, SchoolStaffMembership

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
