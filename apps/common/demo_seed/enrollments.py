from datetime import timedelta

from apps.schools.models import CourseEnrollment, CourseOfferVariantType

from .offers import get_active_extra_selections


DEMO_COURSE_SCENARIOS = (
    "student_b",
    "student_a",
    "enrolled_b",
    "paperwork_b",
    "exam_ready_b",
    "failed_exam_b",
    "passed_b",
)


def get_selected_extras_total(selected_extras: list[dict[str, int | str]]) -> int:
    return sum(int(extra["totalPrice"]) for extra in selected_extras)


def get_default_variant(offer):
    return (
        offer.variants.filter(is_default=True, is_active=True)
        .order_by("sort_order", "id")
        .first()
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


def get_extra_selection(
    offer,
    *,
    name: str,
    quantity: int,
) -> dict[str, int | str] | None:
    extra = offer.extras.filter(name=name, is_active=True).first()
    if extra is None:
        return None

    return {
        "uuid": str(extra.uuid),
        "name": extra.name,
        "quantity": quantity,
        "unitLabel": extra.unit_label,
        "unitPrice": extra.get_unit_price_for_quantity(quantity),
        "totalPrice": extra.calculate_total_price(quantity),
    }


def get_refresher_extras(offer, *, quantity: int) -> list[dict[str, int | str]]:
    selection = get_extra_selection(
        offer,
        name="Jazda doszkalająca B",
        quantity=quantity,
    )
    return [selection] if selection is not None else []


def build_total_price(offer, variant, selected_extras: list[dict[str, int | str]]) -> int:
    base_price = variant.price if variant is not None else offer.base_price
    return base_price + get_selected_extras_total(selected_extras)


def create_enrollment(
    *,
    user,
    school,
    offer,
    variant,
    category,
    selected_extras,
    now,
    **defaults,
):
    course_label = defaults.pop("course_label", None)
    if course_label is None:
        course_label = variant.name if variant is not None else offer.display_name

    total_price = defaults.pop("total_price", None)
    if total_price is None:
        total_price = build_total_price(offer, variant, selected_extras)

    enrollment, _ = CourseEnrollment.objects.update_or_create(
        user=user,
        school=school,
        category=category,
        defaults={
            "course_offer": offer,
            "course_variant": variant,
            "course_label": course_label,
            "selected_extras": selected_extras,
            "total_price": total_price,
            "theory_required": variant.theory_hours
            if variant is not None and variant.theory_hours is not None
            else offer.theory_hours or 30,
            "practice_required": variant.practice_hours
            if variant is not None and variant.practice_hours is not None
            else offer.practice_hours or 30,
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
    standard_b_variant = get_default_variant(b_offer)
    automatic_b_variant = get_variant_by_type(b_offer, CourseOfferVariantType.AUTOMATIC)
    express_b_variant = get_variant_by_type(b_offer, CourseOfferVariantType.EXPRESS)
    extended_b_variant = get_variant_by_type(b_offer, CourseOfferVariantType.EXTENDED)
    standard_a_variant = get_default_variant(a_offer)

    student_b_extras = get_active_extra_selections(b_offer, limit=1)
    failed_b_extras = get_refresher_extras(b_offer, quantity=10)
    exam_ready_b_extras = get_refresher_extras(b_offer, quantity=5)

    student_b_enrollment = create_enrollment(
        user=student,
        school=school,
        offer=b_offer,
        variant=standard_b_variant,
        category="B",
        selected_extras=student_b_extras,
        now=now,
        status="ACTIVE",
        instructor_name="Adam Instruktor",
        instructor_phone="+48 501 300 400",
        started_at=(now - timedelta(days=45)).date(),
        last_lesson_at=now - timedelta(days=2, hours=3),
        next_lesson_at=now + timedelta(days=3, hours=2),
        theory_done=24,
        first_aid_done=6,
        first_aid_required=6,
        practice_done=12,
    )
    student_a_enrollment = create_enrollment(
        user=student,
        school=school,
        offer=a_offer,
        variant=standard_a_variant,
        category="A",
        selected_extras=[],
        now=now,
        status="INACTIVE",
        instructor_name="Marta Manager",
        instructor_phone="+48 501 100 200",
        started_at=(now - timedelta(days=365)).date(),
        last_lesson_at=now - timedelta(days=70),
        next_lesson_at=None,
        theory_done=(
            standard_a_variant.theory_hours
            if standard_a_variant
            else a_offer.theory_hours or 30
        ),
        first_aid_done=6,
        first_aid_required=6,
        practice_done=(
            standard_a_variant.practice_hours
            if standard_a_variant
            else a_offer.practice_hours or 20
        ),
    )
    enrolled_b_enrollment = create_enrollment(
        user=enrolled,
        school=school,
        offer=b_offer,
        variant=standard_b_variant,
        category="B",
        selected_extras=[],
        now=now,
        status="ACTIVE",
        instructor_name="Adam Instruktor",
        instructor_phone="+48 501 300 400",
        started_at=now.date(),
        last_lesson_at=None,
        next_lesson_at=None,
        theory_done=0,
        first_aid_done=0,
        first_aid_required=6,
        practice_done=0,
    )
    paperwork_b_enrollment = create_enrollment(
        user=paperwork,
        school=school,
        offer=b_offer,
        variant=automatic_b_variant or standard_b_variant,
        category="B",
        selected_extras=[],
        now=now,
        status="ACTIVE",
        instructor_name="Instruktor nieprzypisany",
        instructor_phone="",
        started_at=(now - timedelta(days=8)).date(),
        last_lesson_at=None,
        next_lesson_at=None,
        theory_done=6,
        first_aid_done=0,
        first_aid_required=6,
        practice_done=0,
    )
    exam_ready_b_enrollment = create_enrollment(
        user=exam_ready,
        school=school,
        offer=b_offer,
        variant=express_b_variant or standard_b_variant,
        category="B",
        selected_extras=exam_ready_b_extras,
        now=now,
        status="ACTIVE",
        instructor_name="Marta Manager",
        instructor_phone="+48 501 100 200",
        started_at=(now - timedelta(days=72)).date(),
        last_lesson_at=now - timedelta(days=3, hours=1),
        next_lesson_at=now + timedelta(days=4, hours=3),
        theory_done=30,
        first_aid_done=6,
        first_aid_required=6,
        practice_done=30,
    )
    failed_exam_b_enrollment = create_enrollment(
        user=failed_exam,
        school=school,
        offer=b_offer,
        variant=extended_b_variant or standard_b_variant,
        category="B",
        selected_extras=failed_b_extras,
        now=now,
        status="ACTIVE",
        instructor_name="Adam Instruktor",
        instructor_phone="+48 501 300 400",
        started_at=(now - timedelta(days=95)).date(),
        last_lesson_at=now - timedelta(days=5, hours=2),
        next_lesson_at=now + timedelta(days=1, hours=6),
        theory_done=30,
        first_aid_done=6,
        first_aid_required=6,
        practice_done=34,
    )
    passed_b_enrollment = create_enrollment(
        user=passed,
        school=school,
        offer=b_offer,
        variant=standard_b_variant,
        category="B",
        selected_extras=[],
        now=now,
        status="INACTIVE",
        instructor_name="Marta Manager",
        instructor_phone="+48 501 100 200",
        started_at=(now - timedelta(days=140)).date(),
        last_lesson_at=now - timedelta(days=28),
        next_lesson_at=None,
        theory_done=30,
        first_aid_done=6,
        first_aid_required=6,
        practice_done=30,
    )
    return {
        "student_b": student_b_enrollment,
        "student_a": student_a_enrollment,
        "enrolled_b": enrolled_b_enrollment,
        "paperwork_b": paperwork_b_enrollment,
        "exam_ready_b": exam_ready_b_enrollment,
        "failed_exam_b": failed_exam_b_enrollment,
        "passed_b": passed_b_enrollment,
    }
