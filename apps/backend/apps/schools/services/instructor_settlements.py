"""What the school owes its instructors for a period (L26-FIN-03).

Research put this among the basics: competitors have it even in cheap plans, and
an owner can treat its absence as disqualifying. The school already records
every completed lesson, what it could not do was turn those hours into "how
much do I pay Jan this month".

Two rules the module keeps, and both are the owner's decision (2026-07-26,
question 13):

* **The rate lives on the membership**, per instructor, because that is how
  schools agree it. No rate means "not agreed": the settlement reports the hours
  and says the rate is missing, rather than printing a zero that reads like "we
  owe nothing".
* **Hours are visible to whoever manages lessons; money is not.** Amounts only
  appear for `finances:view`. The head instructor checking who drove how much
  has no business seeing what a colleague earns.

Hours come from lessons that actually happened. A cancelled lesson is not work,
and a no-show is settled by whatever the school agreed with the student, not
silently by this report.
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
    # QA-DESIGN-029: the panel already tells a plain instructor "Kadra jest
    # poza Twoim zakresem", so the roster this builds must not hand the whole
    # team's hours to a token the UI itself denies staff:view. Same object-
    # scope engine QA-SEC-002 already put on the lessons list and calendar.
    # A membership the role vocabulary does not describe at all (a hand-built
    # permission set whose only relevant key is the `lessons:view` gate this
    # endpoint already enforced) keeps the school-wide reach that key has
    # always meant: fail-closed belongs where a role exists and its scope is
    # empty, not where there is no role to scope (same idiom as
    # `apply_student_scope`).
    lessons = visible_to(lessons, membership, owner_field="instructor")
    lessons = lessons.select_related("instructor__user").order_by("instructor_id")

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
        rate = instructor.hourly_rate
        amount = (
            int((hours * Decimal(rate)).quantize(Decimal("1"))) if show_amounts and rate else None
        )
        rows.append(
            {
                "instructorUuid": user.uuid,
                "instructorName": get_user_display_name(user),
                "lessonCount": entry["lessonCount"],
                "hours": hours,
                "hourlyRate": rate if show_amounts else None,
                "amount": amount,
                # Said out loud so the panel can explain a blank instead of
                # rendering an unexplained gap.
                "rateMissing": show_amounts and not rate,
            }
        )

    rows.sort(key=lambda row: row["instructorName"])

    return {
        "dateFrom": date_from,
        "dateTo": date_to,
        "showAmounts": show_amounts,
        "rows": rows,
        "totalHours": sum((row["hours"] for row in rows), Decimal(0)),
        "totalAmount": (sum(row["amount"] or 0 for row in rows) if show_amounts else None),
    }


def set_instructor_hourly_rate(instructor_uuid, *, membership, hourly_rate):
    """Agree (or clear) the hourly rate for one instructor.

    Identified by the user's uuid, the way every other instructor reference in
    the panel works, a membership has no public id of its own. Reached through
    the roster's own scope: a branch bookkeeper agrees the rates of the branch's
    instructors, not of the whole company's.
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
        raise DRFValidationError({"instructorUuid": "Nie znaleziono pracownika w tej szkole."})
    instructor.hourly_rate = hourly_rate or None
    instructor.save(update_fields=["hourly_rate"])
    return instructor
