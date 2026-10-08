"""Practice hours the office adds once a course's own are used up.

Online sale of extra hours is off until 2027, so the office records what the learner bought at the desk.
"""

from decimal import Decimal

from django.db import transaction
from rest_framework.exceptions import ValidationError as DRFValidationError

from ..models import CourseEnrollment, CoursePracticeHoursAddition
from .course_closure import assert_enrollment_open
from .installments import add_installment

# The ceiling the course model's own validator holds the limit to.
PRACTICE_REQUIRED_CEILING = Decimal(100)
# The price column's ceiling.
TOTAL_PRICE_CEILING = 2_147_483_647


@transaction.atomic
def add_practice_hours(enrollment, *, hours, reason, amount=None, due_on=None, created_by=None):
    """Raise the course's practice limit and, when the hours were sold, its price and schedule."""
    assert_enrollment_open(enrollment)
    course = CourseEnrollment.objects.select_for_update(of=("self",)).get(pk=enrollment.pk)

    practice_required = course.practice_required + hours
    if practice_required > PRACTICE_REQUIRED_CEILING:
        raise DRFValidationError(
            {"hours": "Kurs może mieć najwyżej 100 godzin jazd."},
            code="practice_over_ceiling",
        )
    course.practice_required = practice_required
    update_fields = ["practice_required", "updated_at"]
    # A price of zero is not agreed yet; raising it would make this amount the whole price.
    if amount and course.total_price > 0:
        if course.total_price + amount > TOTAL_PRICE_CEILING:
            raise DRFValidationError(
                {"amount": "Cena kursu po dodaniu tej kwoty byłaby za duża."},
                code="price_over_ceiling",
            )
        course.total_price += amount
        update_fields.append("total_price")
    course.save(update_fields=update_fields)

    installment = None
    if amount:
        installment = add_installment(
            course, amount=amount, due_on=due_on, note=reason, created_by=created_by
        )

    return CoursePracticeHoursAddition.objects.create(
        enrollment=course,
        hours=hours,
        reason=reason,
        amount=amount or None,
        installment=installment,
        created_by=created_by,
    )
