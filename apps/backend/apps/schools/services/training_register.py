"""The training register, książka ewidencji osób szkolonych (L26-DOC-08).

§ 6 of the training regulation (Dz.U. 2016 poz. 280) has the school keep a
register of the people it trains; § 17 requires the realised hours and the date
to be entered once training ends *or is interrupted*. The register is kept for
ten years.

The register is derived, not stored. Every column the regulation asks for
already lives on the enrollment, the student and the instructor membership, a
parallel table would be a second copy of the same facts, free to drift from the
one the panel actually works with. What the closing event snapshots (L26-KUR-03)
is what the register shows; open courses report their running totals and say so.

The ordinal counts within the year training started, in start-date order, the
way a paper register runs one book per year. Numbering per year rather than per
school keeps an entry's number the same whether the whole register or a single
year is on screen; a number that moved with a filter would be no number at all.
A closed entry's number is frozen the same way its hours are (QA-WEB-077):
inserting an earlier-starting course afterwards may still renumber the courses
still in progress, but it may not touch a book that is already written.

Identification is the date of birth, not the PESEL: § 6 asks for the date, and
the product has no reason to collect a national identity number it would then
have to protect for ten years.
"""

from ..models import CourseClosureReason, CourseEnrollment
from ..presenters.users import get_user_display_name
from ..selectors.theory import get_theory_attendance_summary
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

    An entry without one is legitimate: the register is written for courses
    that may still be waiting for the office.
    """
    requirements = getattr(enrollment, "requirement_status", None)
    profile = read_candidate_profile(requirements)

    return profile.pkk_number if profile else ""


def _open_theory_hours(enrollment) -> int:
    _, theory_total, theory_hours = get_theory_attendance_summary(enrollment)
    return theory_hours if theory_total else enrollment.theory_done


def current_ordinal(enrollment) -> int:
    """Where this entry sits in its start year's sequence right now.

    `close_course_enrollment` calls this once, to freeze the number a closing
    entry holds at that moment (QA-WEB-077); `build_training_register` below
    keeps recomputing the same rule live for whatever has not closed yet, so
    both share this one definition of "position" rather than two that could
    drift apart.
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


def _entry(enrollment, ordinal, entry_year):
    user = enrollment.user
    instructor = enrollment.assigned_instructor
    closed = enrollment.closed_at is not None
    # A closed entry is the register entry the regulation asks for; nothing
    # that happens to the account or the assignment afterwards may move it.
    # Anonymisation freezes the same way even while a course is still open,
    # because the account it would read no longer describes anybody.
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
        # Closed courses report the snapshot the register is meant to carry;
        # open ones report where the course stands today and are marked as such,
        # so nobody reads a running total as a final entry.
        #
        # QA-DATA-002: theory_done stopped being written once L26-TEO-01 shipped
        # the attendance register, so an open course fell back straight to a
        # dead counter. Same fallback rule as the closure snapshot and the
        # certificate gate: the register's hours win, theory_done only stands
        # in for a school that keeps no register at all.
        "theoryHours": (
            enrollment.closed_theory_hours if closed else _open_theory_hours(enrollment)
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

    entries = []
    ordinals = {}
    for enrollment in ordered:
        entry_year = enrollment.started_at.year if enrollment.started_at else None
        ordinals[entry_year] = ordinals.get(entry_year, 0) + 1
        if year is not None and entry_year != year:
            continue
        entries.append(_entry(enrollment, ordinals[entry_year], entry_year))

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
