"""The training register § 6 asks for, with § 17's hours, kept for ten years.

Derived rather than stored, because a parallel table would be a second copy free to drift. The ordinal counts within the start year, like one paper book per year, and a closed entry's number is frozen with its hours. Identification is the date of birth, which is what § 6 asks for.
"""

from ..models import CourseClosureReason, CourseEnrollment
from ..presenters.users import get_user_display_name
from ..selectors.theory import get_theory_attendance_summaries
from .candidate_profile import read_for as read_candidate_profile
from .print_templates import working_layout_label

REGISTER_VERSION = working_layout_label("książka ewidencji osób szkolonych")

LEGAL_BASIS = (
    "§ 6 i § 17 rozporządzenia w sprawie szkolenia osób ubiegających się "
    "o uprawnienia do kierowania pojazdami (Dz.U. 2016 poz. 280)"
)

_CLOSURE_LABELS = dict(CourseClosureReason.choices)


def _pkk_number(enrollment) -> str:
    """The number the register prints, read from the profile that owns it.

    An entry without one is legitimate: the course may still be waiting for the office.
    """
    requirements = getattr(enrollment, "requirement_status", None)
    profile = read_candidate_profile(requirements)

    return profile.pkk_number if profile else ""


def _open_theory_hours(enrollment, theory_summaries) -> int:
    _, theory_total, theory_hours = theory_summaries.get(enrollment.id, (0, 0, 0))
    return theory_hours if theory_total else enrollment.theory_done


def current_ordinal(enrollment) -> int:
    """Where this entry sits in its start year's sequence right now.

    One definition for both callers: closing freezes the number, the register recomputes it live for whatever is still open.
    """
    if enrollment.started_at is None:
        return 0
    siblings = list(
        CourseEnrollment.objects.filter(
            school_id=enrollment.school_id,
            started_at__year=enrollment.started_at.year,
        )
        .order_by("started_at", "created_at", "id")
        .values_list("id", flat=True)
    )
    return siblings.index(enrollment.id) + 1


def _entry(enrollment, ordinal, entry_year, theory_summaries):
    user = enrollment.user
    instructor = enrollment.assigned_instructor
    closed = enrollment.closed_at is not None
    # A closed entry is the register the regulation asks for, so nothing later
    # may move it; anonymisation freezes an open one for the same reason.
    frozen_identity = closed or user.anonymized_at

    return {
        # The live count keeps every entry's position honest while it is still
        # a preview; once closed, the position that was true at closing wins,
        # regardless of what gets inserted into the year afterwards.
        "ordinal": enrollment.closed_ordinal if closed else ordinal,
        # The year the ordinal counts within, so the table can show where one
        # book ends and the next begins instead of printing two rows numbered 1.
        "registerYear": entry_year,
        "enrollmentUuid": enrollment.uuid,
        "fullName": (enrollment.student_name if frozen_identity else get_user_display_name(user)),
        "birthDate": (enrollment.student_birth_date if frozen_identity else user.birth_date),
        "pkkNumber": _pkk_number(enrollment),
        "category": enrollment.category,
        "courseLabel": enrollment.course_label,
        "startedAt": enrollment.started_at,
        "instructorName": (
            enrollment.closed_instructor_name
            if closed
            else (
                f"{instructor.user.first_name} {instructor.user.last_name}".strip()
                if instructor
                else enrollment.instructor_name
            )
        ),
        "instructorRecordNumber": (
            enrollment.closed_instructor_record_number
            if closed
            else (instructor.instructor_record_number if instructor else "")
        ),
        # Closed courses report their snapshot, open ones today's totals and
        # say so. The register's hours win over `theory_done`, which stopped
        # being written and now stands in only for a school keeping no register.
        "theoryHours": (
            enrollment.closed_theory_hours
            if closed
            else _open_theory_hours(enrollment, theory_summaries)
        ),
        "practiceHours": (enrollment.closed_practice_hours if closed else enrollment.practice_done),
        "closedAt": enrollment.closed_at,
        "closureReason": enrollment.closure_reason,
        "closureReasonLabel": _CLOSURE_LABELS.get(enrollment.closure_reason, ""),
        "isClosed": closed,
    }


def build_training_register(school, *, enrollments, year=None) -> dict:
    """Build the register for a school, optionally narrowed to one start year."""
    ordered = list(enrollments)
    years = sorted(
        {item.started_at.year for item in ordered if item.started_at},
        reverse=True,
    )

    # The attendance register for the whole book at once: read per entry, this
    # was one query for every course the school ever ran.
    theory_summaries = get_theory_attendance_summaries(ordered)

    entries = []
    ordinals: dict[int | None, int] = {}
    for enrollment in ordered:
        entry_year = enrollment.started_at.year if enrollment.started_at else None
        ordinals[entry_year] = ordinals.get(entry_year, 0) + 1
        if year is not None and entry_year != year:
            continue
        entries.append(_entry(enrollment, ordinals[entry_year], entry_year, theory_summaries))

    closed_count = sum(1 for entry in entries if entry["isClosed"])

    return {
        "schoolName": school.name,
        "legalBasis": LEGAL_BASIS,
        "registerVersion": REGISTER_VERSION,
        "year": year,
        "availableYears": years,
        "entries": entries,
        "summary": {
            "totalCount": len(entries),
            "closedCount": closed_count,
            "openCount": len(entries) - closed_count,
        },
    }
