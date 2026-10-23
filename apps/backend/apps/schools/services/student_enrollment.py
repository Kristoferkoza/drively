"""Enrolling a learner from the school panel, without a checkout.

Hours come from the offer, because a number typed per learner is one that will eventually be typed wrong; the price comes from the form, because what the school agreed with this person is not what it advertises.
"""

from django.contrib.auth import get_user_model
from django.db import IntegrityError, transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.common.brand import BRAND_NAME
from apps.licensing.services import get_first_aid_required_hours

from ..models import (
    CourseEnrollment,
    CourseEnrollmentSource,
    CourseEnrollmentStatus,
)
from ..selectors.students import apply_student_scope
from .branches import resolve_creation_branch
from .readiness import sync_required_course_documents

BIRTH_DATE_ALREADY_SET = (
    "Konto kursanta ma już zapisaną inną datę urodzenia. "
    "Poprawić ją może sam kursant w swoim profilu."
)


def fill_missing_birth_date(user, birth_date):
    """Write the date only where the account has none.

    The account may be shared with another school, and its owner may have entered the date, so the office fills a gap and never replaces a value.
    """
    if birth_date is None:
        return
    # Conditional, so of two writes racing on an empty account the second meets the first's date.
    filled = (
        type(user).objects.filter(pk=user.pk, birth_date__isnull=True).update(birth_date=birth_date)
    )
    user.refresh_from_db(fields=["birth_date"])
    if not filled and user.birth_date != birth_date:
        raise ValidationError({"birthDate": BIRTH_DATE_ALREADY_SET}, code="birth_date_conflict")


@transaction.atomic
def fill_learner_birth_date_from_card(membership, enrollment, birth_date):
    """The card's entry, after which this school's open courses of the learner list the guardian consent they now need.

    By school, not by the member's scope: the requirement belongs to every course here, including one a branch-scoped member does not see.
    """
    fill_missing_birth_date(enrollment.user, birth_date)
    for course in CourseEnrollment.objects.filter(
        school=membership.school, user=enrollment.user, status=CourseEnrollmentStatus.ACTIVE
    ):
        sync_required_course_documents(course)


def resolve_panel_learner_account(
    membership, *, email, first_name, last_name, phone="", birth_date=None
):
    """The account a school may put on one of its own courses from the panel.

    A known address is usable only for somebody already within the writer's reach, because the roster reads the name off the account and a guessed address would otherwise read back the identity behind it.
    """
    User = get_user_model()
    # The stored form, or another spelling of a stranger's address skips the check below.
    email = User.objects.normalize_email(email)
    existing = User.objects.filter(email__iexact=email).first()
    if existing is None:
        try:
            # A savepoint: a request for the same new address may commit the account first.
            with transaction.atomic():
                account = ensure_learner_account(
                    email=email,
                    first_name=first_name,
                    last_name=last_name,
                    phone=phone,
                )
        except IntegrityError:
            # That account is checked like any known one, never trusted as this request's own.
            existing = User.objects.filter(email__iexact=email).first()
            if existing is None:
                raise
        else:
            fill_missing_birth_date(account, birth_date)
            return account

    known_here = (
        apply_student_scope(
            CourseEnrollment.objects.filter(user=existing, school=membership.school), membership
        ).exists()
        or membership.school.staff_memberships.filter(user=existing).exists()
    )
    if not known_here:
        raise ValidationError(
            {
                "email": (
                    "Tego adresu nie można dodać z panelu. Jeśli kursant ma już konto "
                    f"w {BRAND_NAME}, poproś go, żeby dołączył do szkoły kodem dostępu."
                )
            },
            code="email_already_registered",
        )
    fill_missing_birth_date(existing, birth_date)
    return existing


def ensure_learner_account(*, email, first_name="", last_name="", phone=""):
    """The account behind a learner the school is entering, reused when it exists.

    No usable password and no consent, because recording an acceptance nobody gave is the one thing a staff-entered account must never do.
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


def course_requirements(offer, variant):
    """The hours a course on ``offer`` owes, as the enrollment's own fields."""
    total_theory_hours = variant.theory_hours if variant else offer.theory_hours
    first_aid_required = get_first_aid_required_hours(offer.category.code)
    return {
        # § 9 ust. 1 pkt 1 counts first aid inside the advertised theory total
        # (26 h plus 4 h), so it is carved out of that number, not added on top.
        "theory_required": max(total_theory_hours - first_aid_required, 0),
        "first_aid_required": first_aid_required,
        "practice_required": variant.practice_hours if variant else offer.practice_hours,
    }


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
        raise ValidationError(
            {"offerUuid": "Ta oferta nie należy do tej szkoły."}, code="offer_not_in_school"
        )
    if variant is not None and variant.course_offer_id != offer.id:
        raise ValidationError(
            {"variantUuid": "Ten wariant nie należy do wybranego kursu."},
            code="variant_not_in_offer",
        )

    # The unique constraint would answer the office's second click with a 500 inside the view's transaction.
    if CourseEnrollment.objects.filter(
        user=user, course_offer=offer, status=CourseEnrollmentStatus.ACTIVE
    ).exists():
        raise ValidationError(
            {
                "offerUuid": (
                    "Ta osoba ma już aktywny kurs w tej ofercie. "
                    "Znajdziesz go na liście kursantów."
                )
            },
            code="course_already_active",
        )

    enrollment = CourseEnrollment.objects.create(
        user=user,
        school=membership.school,
        branch=resolve_creation_branch(membership, branch_uuid),
        course_offer=offer,
        course_variant=variant,
        category=offer.category.code,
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
        **course_requirements(offer, variant),
    )
    # Placeholder documents are created here, with the course, as the checkout
    # does. The documents list used to create them, so a read wrote, and wrote
    # for the whole school rather than the one course just entered.
    sync_required_course_documents(enrollment)
    return enrollment
