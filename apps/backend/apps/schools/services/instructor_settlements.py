"""What the school owes its instructors for a period, from lessons it already records.

The rate lives on the membership and a missing one is reported as missing rather than as a zero that reads like "we owe nothing". Hours are visible to whoever manages lessons, money only with `finances:view`, and hours come from lessons that actually happened.
"""

from decimal import Decimal

from rest_framework.exceptions import ValidationError as DRFValidationError

from ..capabilities import has_capability
from ..models import DrivingLesson, DrivingLessonStatus, SchoolStaffMembership
from ..presenters.users import get_user_display_name
from ..selectors.object_scope import visible_to
from ..selectors.staff import apply_staff_scope

SECONDS_PER_HOUR = Decimal(3600)


def build_instructor_settlements(membership, *, date_from, date_to) -> dict:
    """Hours per instructor in a period, with amounts only when allowed."""
    show_amounts = has_capability(membership, "finances:view")

    lessons = DrivingLesson.objects.filter(
        school=membership.school,
        status=DrivingLessonStatus.COMPLETED,
        starts_at__date__gte=date_from,
        starts_at__date__lte=date_to,
        instructor__isnull=False,
    )
    # The panel already denies a plain instructor the staff list, so this roster
    # must not hand the team's hours to the same token. A membership no role
    # describes keeps the school-wide reach its key has always meant.
    lessons = visible_to(lessons, membership, owner_field="instructor")
    lessons = lessons.select_related("instructor__user").order_by("instructor_id")

    # A lesson can bring in an instructor of another branch, whose rate this reader may neither
    # see nor set, so money follows the roster's scope while hours follow the lesson's.
    priced_instructor_ids = (
        set(
            apply_staff_scope(
                SchoolStaffMembership.objects.filter(school=membership.school), membership
            ).values_list("pk", flat=True)
        )
        if show_amounts
        else set()
    )

    totals: dict[int, dict] = {}
    for lesson in lessons:
        instructor = lesson.instructor
        entry = totals.setdefault(
            instructor.pk,
            {"membership": instructor, "hours": Decimal(0), "lessonCount": 0},
        )
        duration = Decimal((lesson.ends_at - lesson.starts_at).total_seconds())
        entry["hours"] += duration / SECONDS_PER_HOUR
        entry["lessonCount"] += 1

    rows = []
    for entry in totals.values():
        instructor = entry["membership"]
        user = instructor.user
        hours = entry["hours"].quantize(Decimal("0.01"))
        shows_rate = instructor.pk in priced_instructor_ids
        rate = instructor.hourly_rate if shows_rate else None
        amount = int((hours * Decimal(rate)).quantize(Decimal(1))) if rate else None
        rows.append(
            {
                "instructorUuid": user.uuid,
                "instructorName": get_user_display_name(user),
                "lessonCount": entry["lessonCount"],
                "hours": hours,
                "hourlyRate": rate,
                "amount": amount,
                # Said out loud so the panel can explain a blank instead of
                # rendering an unexplained gap.
                "rateMissing": shows_rate and not rate,
            }
        )

    rows.sort(key=lambda row: row["instructorName"])

    priced_amounts = [row["amount"] for row in rows if row["amount"] is not None]
    missing_rate_count = sum(1 for row in rows if row["rateMissing"])
    # Only rows with a rate add up; with none at all there is no amount to state.
    total_amount = sum(priced_amounts) if priced_amounts or not missing_rate_count else None

    return {
        "dateFrom": date_from,
        "dateTo": date_to,
        "showAmounts": show_amounts,
        "rows": rows,
        "totalHours": sum((row["hours"] for row in rows), Decimal(0)),
        "totalAmount": total_amount if show_amounts else None,
        "missingRateCount": missing_rate_count,
    }


def set_instructor_hourly_rate(instructor_uuid, *, membership, hourly_rate):
    """Agree (or clear) the hourly rate for one instructor.

    Reached through the roster's own scope, so a branch bookkeeper agrees the branch's rates and not the whole company's.
    """
    instructor = (
        apply_staff_scope(
            SchoolStaffMembership.objects.filter(school=membership.school),
            membership,
        )
        .filter(user__uuid=instructor_uuid)
        .first()
    )
    if instructor is None:
        # A uuid from another school, or a member removed since the form was
        # opened. Both are ordinary answers, not a server fault.
        raise DRFValidationError(
            {"instructorUuid": "Nie znaleziono pracownika w tej szkole."},
            code="staff_member_not_found",
        )
    instructor.hourly_rate = hourly_rate or None
    instructor.save(update_fields=["hourly_rate"])
    return instructor
