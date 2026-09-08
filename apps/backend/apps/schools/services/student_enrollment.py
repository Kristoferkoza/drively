"""Enrolling a learner from the school panel, without a checkout.

PANEL-01. Until now a ``CourseEnrollment`` could only be born two ways: a paid
Drively checkout, or the roster import command. With payments switched off for
the pilot, that left a school with no way at all to put a learner on a course,
which is the gap this module closes.

The hours come from the school's own price list rather than from the form. The
regulation ties them to the category, the offer already states them, and a
number typed per learner is a number that will eventually be typed wrong. The
price does come from the form: an offer states what the school advertises, and
what the school actually agreed with this person is a different figure.
"""

from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.common.brand import BRAND_NAME
from apps.licensing.services import get_first_aid_required_hours

from ..models import (
    CourseEnrollment,
    CourseEnrollmentSource,
    CourseEnrollmentStatus,
)
from .branches import resolve_creation_branch
from .readiness import sync_required_course_documents


def resolve_panel_learner_account(membership, *, email, first_name, last_name, phone=""):
    """The account a school may put on one of its own courses from the panel.

    An address nobody has creates the account. An address that already belongs
    to somebody is only usable when that somebody already has something to do
    with this school, as a learner or on its staff.

    The refusal exists because the roster reads a learner's name, surname and
    phone off the **account**, not off what the office typed. Without this,
    anyone holding ``students:manage`` could enter a guessed address and read
    back the identity behind it, one address at a time. The message names the
    situation without confirming whose address it is, and without offering the
    person's name back to the person asking.
    """
    User = get_user_model()
    existing = User.objects.filter(email__iexact=email).first()
    if existing is None:
        return ensure_learner_account(
            email=email,
            first_name=first_name,
            last_name=last_name,
            phone=phone,
        )

    known_here = (
        CourseEnrollment.objects.filter(user=existing, school=membership.school).exists()
        or membership.school.staff_memberships.filter(user=existing).exists()
    )
    if not known_here:
        raise ValidationError(
            {
                "email": (
                    "Tego adresu nie można dodać z panelu. Jeśli kursant ma już konto "
                    f"w {BRAND_NAME}, poproś go, żeby dołączył do szkoły kodem dostępu."
                )
            }
        )
    return existing


def ensure_learner_account(*, email, first_name="", last_name="", phone=""):
    """The account behind a learner the school is entering, reused when it exists.

    Created without a usable password and without any consent: the person has
    agreed to nothing, and recording an acceptance nobody gave is the one thing
    a staff-entered account must never do. Giving them a way in is PANEL-03.

    Shared with the roster import, which is the other path that creates a
    learner nobody asked to be created. One rule about consent, in one place.
    """
    User = get_user_model()
    existing = User.objects.filter(email__iexact=email).first()
    if existing is not None:
        return existing
    return User.objects.create_user(
        email=email,
        password=None,
        first_name=first_name,
        last_name=last_name,
        phone=phone,
    )


@transaction.atomic
def create_school_student_enrollment(
    *,
    membership,
    user,
    created_by,
    offer,
    variant=None,
    total_price,
    started_at=None,
    branch_uuid=None,
):
    """Put ``user`` on ``offer`` for the school ``membership`` works for."""
    if offer.school_id != membership.school_id:
        # Not a 404 by accident: the caller resolves the offer from the acting
        # school's own price list, so reaching here means the two were fetched
        # apart and one of them is wrong.
        raise ValidationError({"offerUuid": "Ta oferta nie należy do tej szkoły."})
    if variant is not None and variant.course_offer_id != offer.id:
        raise ValidationError({"variantUuid": "Ten wariant nie należy do wybranego kursu."})

    category_code = offer.category.code
    # The advertised theory total already contains first aid (§ 9 ust. 1 pkt 1:
    # 26 h of lectures plus 4 h of first aid), so the two are carved out of one
    # number rather than added up. Same arithmetic the checkout does, for the
    # same reason: the sum has to match what the school published.
    total_theory_hours = variant.theory_hours if variant else offer.theory_hours
    first_aid_required = get_first_aid_required_hours(category_code)

    enrollment = CourseEnrollment.objects.create(
        user=user,
        school=membership.school,
        branch=resolve_creation_branch(membership, branch_uuid),
        course_offer=offer,
        course_variant=variant,
        category=category_code,
        course_label=(variant.name if variant else offer.name) or "",
        status=CourseEnrollmentStatus.ACTIVE,
        # Nobody paid Drively for this one; the school put the person on the
        # course itself, which is exactly what this source means.
        source=CourseEnrollmentSource.SCHOOL_DIRECT,
        created_by=created_by,
        # The school's own day, not the server's: an enrolment entered late in
        # the evening belongs to the day the office was working, and settings
        # already carry the timezone that answers this.
        started_at=started_at or timezone.localdate(),
        total_price=total_price,
        theory_required=max(total_theory_hours - first_aid_required, 0),
        first_aid_required=first_aid_required,
        practice_required=(variant.practice_hours if variant else offer.practice_hours),
    )
    # QA-49: the placeholder documents this course has to collect are created
    # here, with the course, exactly as the checkout does
    # (`serializers/enrollments/create.py`). They used to be created by the
    # documents list instead, so a read wrote, and wrote for the whole school
    # rather than for the one course somebody had just entered.
    sync_required_course_documents(enrollment)
    return enrollment
