from datetime import timedelta

from django.core.management.base import CommandError

from apps.licensing.services import get_first_aid_required_hours
from apps.schools.models import (
    CourseClosureReason,
    CourseEnrollment,
    CourseOfferVariantType,
)
from apps.schools.presenters.users import get_user_display_name
from apps.schools.services.training_register import next_closed_ordinal

from .offers import get_active_service_addon_selections
from .time_helpers import demo_datetime_at


def get_default_variant(offer):
    return (
        offer.variants.filter(is_default=True, is_active=True).order_by("sort_order", "id").first()
    )


def get_variant_by_type(offer, variant_type: CourseOfferVariantType):
    return (
        offer.variants.filter(
            variant_type=variant_type,
            is_active=True,
            accepts_enrollments=True,
        )
        .order_by("sort_order", "id")
        .first()
    )


def build_total_price(offer, variant, selected_service_addons: list[dict[str, int | str]]) -> int:
    base_price = variant.price if variant is not None else offer.base_price
    return base_price + sum(int(addon["totalPrice"]) for addon in selected_service_addons)


def create_enrollment(
    *,
    user,
    school,
    offer,
    variant,
    category,
    selected_service_addons,
    now,
    **defaults,
):
    course_label = defaults.pop("course_label", None)
    if course_label is None:
        course_label = variant.name if variant is not None else offer.display_name

    total_price = defaults.pop("total_price", None)
    if total_price is None:
        total_price = build_total_price(offer, variant, selected_service_addons)

    total_theory_hours = (
        variant.theory_hours
        if variant is not None and variant.theory_hours is not None
        else offer.theory_hours or 30
    )
    # first aid is a legal subset of the theory total, not an
    # addition to it, so it is carved out here the same way the real checkout
    # does (apps.schools.serializers.enrollments.create).
    first_aid_required = defaults.pop("first_aid_required", None)
    if first_aid_required is None:
        first_aid_required = get_first_aid_required_hours(category)

    practice_required = (
        variant.practice_hours
        if variant is not None and variant.practice_hours is not None
        else offer.practice_hours or 30
    )
    # A persona's hours assume the longest variant; a school without one stops them at its course.
    if "practice_done" in defaults:
        defaults["practice_done"] = min(defaults["practice_done"], practice_required)

    # The variant is part of the key, not only of the payload: a school selling
    # one category puts the running and the closed course on the same offer, and
    # a key of (user, school, category) let the second overwrite the first.
    enrollment, _ = CourseEnrollment.objects.update_or_create(
        user=user,
        school=school,
        category=category,
        course_variant=variant,
        defaults={
            "course_offer": offer,
            "course_label": course_label,
            "selected_service_addons": selected_service_addons,
            "total_price": total_price,
            "theory_required": max(total_theory_hours - first_aid_required, 0),
            "first_aid_required": first_aid_required,
            "practice_required": practice_required,
            **defaults,
        },
    )
    return enrollment


def create_demo_enrollments(
    *,
    student,
    enrolled,
    paperwork,
    exam_ready,
    failed_exam,
    passed,
    school,
    offers,
    now,
):
    b_offer = offers["b"]
    a_offer = offers["a"]
    # The category comes off the offer, not off a literal: a school selling one
    # category ran the closed course on its own offer and the card still read
    # "Kat. A - Kurs B", which is a claim about a school that does not teach A.
    b_category = b_offer.category.code
    a_category = a_offer.category.code
    standard_b_variant = get_default_variant(b_offer)
    automatic_b_variant = get_variant_by_type(b_offer, CourseOfferVariantType.AUTOMATIC)
    express_b_variant = get_variant_by_type(b_offer, CourseOfferVariantType.EXPRESS)
    extended_b_variant = get_variant_by_type(b_offer, CourseOfferVariantType.EXTENDED)
    standard_a_variant = get_default_variant(a_offer)
    if a_offer.pk == b_offer.pk:
        # One category, so the closed course is an earlier course of it. It
        # takes another variant of the same offer, which is also what tells the
        # two apart in the enrolment key.
        other_variants = a_offer.variants.filter(is_active=True).order_by("sort_order", "id")
        if standard_b_variant is not None:
            other_variants = other_variants.exclude(pk=standard_b_variant.pk)
        standard_a_variant = other_variants.first()
        if standard_a_variant is None:
            raise CommandError(
                f"Profil pokazowy dla oferty '{a_offer.display_name}' ma jeden "
                "wariant, więc kurs bieżący i zamknięty kursanta zlałyby się w "
                "jeden. Dodaj drugi wariant albo drugą kategorię do profilu."
            )

    student_b_service_addons = get_active_service_addon_selections(b_offer, limit=1)
    failed_b_service_addons = []
    exam_ready_b_service_addons = []

    student_b_enrollment = create_enrollment(
        user=student,
        school=school,
        offer=b_offer,
        variant=standard_b_variant,
        category=b_category,
        selected_service_addons=student_b_service_addons,
        now=now,
        status="ACTIVE",
        instructor_name="",
        instructor_phone="",
        started_at=(now - timedelta(days=45)).date(),
        last_lesson_at=demo_datetime_at(now, days_offset=-2, hour=16),
        next_lesson_at=demo_datetime_at(now, days_offset=3, hour=16, minute=30),
        theory_done=24,
        first_aid_done=4,
        practice_done=12,
    )
    student_a_enrollment = create_enrollment(
        user=student,
        school=school,
        offer=a_offer,
        variant=standard_a_variant,
        category=a_category,
        selected_service_addons=[],
        now=now,
        status="INACTIVE",
        instructor_name="",
        instructor_phone="",
        started_at=(now - timedelta(days=365)).date(),
        last_lesson_at=demo_datetime_at(now, days_offset=-70, hour=9),
        next_lesson_at=None,
        # the lecture hours exclude the 4h of first aid carved out
        # of this offer's theory total by `create_enrollment` below, so "fully
        # done" for this closed course means matching that reduced number too.
        theory_done=(
            standard_a_variant.theory_hours if standard_a_variant else a_offer.theory_hours or 30
        )
        - get_first_aid_required_hours(a_category),
        first_aid_done=4,
        # Interrupted after the theory part: the two completed 90-minute lessons.
        practice_done=3,
    )
    enrolled_b_enrollment = create_enrollment(
        user=enrolled,
        school=school,
        offer=b_offer,
        variant=standard_b_variant,
        category=b_category,
        selected_service_addons=[],
        now=now,
        status="ACTIVE",
        instructor_name="",
        instructor_phone="",
        # Before its lessons, the first of which (a no-show) was yesterday.
        started_at=(now - timedelta(days=7)).date(),
        last_lesson_at=None,
        next_lesson_at=None,
        theory_done=0,
        first_aid_done=0,
        practice_done=0,
    )
    paperwork_b_enrollment = create_enrollment(
        user=paperwork,
        school=school,
        offer=b_offer,
        variant=automatic_b_variant or standard_b_variant,
        category=b_category,
        selected_service_addons=[],
        now=now,
        status="ACTIVE",
        instructor_name="",
        instructor_phone="",
        started_at=(now - timedelta(days=8)).date(),
        last_lesson_at=None,
        next_lesson_at=None,
        theory_done=6,
        first_aid_done=0,
        practice_done=0,
    )
    exam_ready_b_enrollment = create_enrollment(
        user=exam_ready,
        school=school,
        offer=b_offer,
        variant=express_b_variant or standard_b_variant,
        category=b_category,
        selected_service_addons=exam_ready_b_service_addons,
        now=now,
        status="ACTIVE",
        instructor_name="",
        instructor_phone="",
        started_at=(now - timedelta(days=72)).date(),
        last_lesson_at=demo_datetime_at(now, days_offset=-3, hour=10, minute=30),
        next_lesson_at=demo_datetime_at(now, days_offset=4, hour=15),
        # "fully done" is 26 lecture hours, the 4h of first aid
        # counted separately below.
        theory_done=26,
        first_aid_done=4,
        practice_done=30,
    )
    failed_exam_b_enrollment = create_enrollment(
        user=failed_exam,
        school=school,
        offer=b_offer,
        variant=extended_b_variant or standard_b_variant,
        category=b_category,
        selected_service_addons=failed_b_service_addons,
        now=now,
        status="ACTIVE",
        instructor_name="",
        instructor_phone="",
        started_at=(now - timedelta(days=95)).date(),
        last_lesson_at=demo_datetime_at(now, days_offset=-5, hour=13, minute=30),
        next_lesson_at=demo_datetime_at(now, days_offset=1, hour=16),
        # "fully done" is 26 lecture hours, the 4h of first aid
        # counted separately below.
        theory_done=26,
        first_aid_done=4,
        practice_done=34,
    )
    passed_b_enrollment = create_enrollment(
        user=passed,
        school=school,
        offer=b_offer,
        variant=standard_b_variant,
        category=b_category,
        selected_service_addons=[],
        now=now,
        status="INACTIVE",
        instructor_name="",
        instructor_phone="",
        started_at=(now - timedelta(days=140)).date(),
        last_lesson_at=demo_datetime_at(now, days_offset=-28, hour=15),
        next_lesson_at=None,
        # "fully done" is 26 lecture hours, the 4h of first aid
        # counted separately below.
        theory_done=26,
        first_aid_done=4,
        practice_done=30,
    )
    # paying in instalments is the norm, so the demo shows all three
    # states the office deals with, paid, upcoming and overdue.
    _add_demo_installments(paperwork_b_enrollment, now)

    # Closing happens later, once instructors are assigned: a closed course
    # refuses a new assignment, so the order matches how a school gets here.
    return {
        "student_b": student_b_enrollment,
        "student_a": student_a_enrollment,
        "enrolled_b": enrolled_b_enrollment,
        "paperwork_b": paperwork_b_enrollment,
        "exam_ready_b": exam_ready_b_enrollment,
        "failed_exam_b": failed_exam_b_enrollment,
        "passed_b": passed_b_enrollment,
    }


def close_demo_enrollments(*, enrollments, now):
    """Close the two demo courses that should already be done.

    Assigned then closed, in the order a school goes through, and two closures rather than one: a recent one and an old one, so the register lists entries of different ages.
    """
    close_demo_enrollment(
        enrollments["passed_b"],
        reason=CourseClosureReason.COMPLETED,
        closed_at=demo_datetime_at(now, days_offset=-5, hour=12),
        note="Szkolenie ukończone, kursant zdał egzamin państwowy.",
    )
    close_demo_enrollment(
        enrollments["student_a"],
        reason=CourseClosureReason.INTERRUPTED,
        # After its last lesson (-60 days).
        closed_at=demo_datetime_at(now, days_offset=-50, hour=10),
        note="Kursant zrezygnował po części teoretycznej.",
    )


def close_demo_enrollment(enrollment, *, reason, closed_at, note):
    """Close a demo enrollment the same way the panel does.

    It backdates `closed_at`, which the service never does, so it repeats the same snapshot: ordinal, name, birth date and instructor all freeze here too.
    """
    instructor = enrollment.assigned_instructor
    enrollment.closed_at = closed_at
    enrollment.closure_reason = reason
    enrollment.closure_note = note
    enrollment.closed_theory_hours = enrollment.theory_done
    enrollment.closed_practice_hours = enrollment.practice_done
    # A rerun keeps the number, as the register keeps a closed entry's.
    if enrollment.closed_ordinal is None:
        enrollment.closed_ordinal = next_closed_ordinal(enrollment)
    # Same guard as `close_course_enrollment`: an already-anonymised account
    # already carries the real identity here, reading the (cleared) live
    # account now would overwrite it.
    if not enrollment.user.anonymized_at:
        enrollment.student_name = get_user_display_name(enrollment.user)
        enrollment.student_birth_date = enrollment.user.birth_date
    enrollment.closed_instructor_name = (
        f"{instructor.user.first_name} {instructor.user.last_name}".strip()
        if instructor
        else enrollment.instructor_name
    )
    enrollment.closed_instructor_record_number = (
        instructor.instructor_record_number if instructor else ""
    )
    enrollment.save(
        update_fields=[
            "closed_at",
            "closure_reason",
            "closure_note",
            "closed_theory_hours",
            "closed_practice_hours",
            "closed_ordinal",
            "student_name",
            "student_birth_date",
            "closed_instructor_name",
            "closed_instructor_record_number",
        ]
    )


def _add_demo_installments(enrollment, now):
    """Advance paid, next instalment upcoming, one already overdue."""
    from apps.schools.models import CourseInstallment

    if enrollment is None or enrollment.installments.exists():
        return

    # Thirds rounded to hundreds, the last one taking the rest, so the plan is the whole price.
    share = int(round(enrollment.total_price / 3, -2))
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=share,
        due_on=(now - timedelta(days=40)).date(),
        paid_at=demo_datetime_at(now, days_offset=-38, hour=11),
        note="Zaliczka przy zapisie",
    )
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=share,
        due_on=(now - timedelta(days=5)).date(),
        note="Druga rata",
    )
    CourseInstallment.objects.create(
        enrollment=enrollment,
        amount=enrollment.total_price - 2 * share,
        due_on=(now + timedelta(days=25)).date(),
        note="Trzecia rata",
    )
