"""What paperwork is missing, and whose.

The last of the eight report families the analytics row
named. § 18 of Dz.U. 2018 poz. 1885 makes the lesson card a legal record, so
"which lessons were driven and never written down" is not a tidiness question:
it is the difference between a training register that can be filed and one that
cannot.

| The spec asks for | Here |
|---|---|
| **zakonczone jazdy bez wpisu** | yes |
| **wpisy bez podpisow** | yes, split by whose signature is missing |
| **kursy gotowe do eksportu** | yes |
| **poprawki po zatwierdzeniu** | yes, by state |
| **obciazenie brakami per instruktor** | yes, and see the note below |
| sredni czas uzupelnienia dokumentacji | already: slice 2/8 reports it as `LESSON_DOCUMENTATION` |
| eksporty finalne i uniewaznione | **half**: issued and refused are recorded, revocation is not |

**"Bez publicznego rankingu" is a constraint this module has to keep, not just
quote.** The spec asks for the per-instructor breakdown and forbids publishing it
in the same sentence, and the reason is sound: a documentation gap is often the
office's backlog rather than the instructor's carelessness. The list is
therefore returned only through the school-scoped panel endpoint, is not sorted
into a league table anywhere public, and carries the count of what is missing
rather than a score. If this ever needs to leave the panel, that is a product
decision, not a rendering one.

**The average completion time is not recomputed here.** Slice 2/8 already
measures `ended_at -> locked_at` as an SLA metric with a median, a p90 and the
open cases beside it. A second average over the same interval would be a weaker
answer to a question already answered better.

**A missing entry is counted against the lesson, not against the card.** A
completed lesson with no `LessonOfficialEntry` at all is the worst case and the
easiest to miss, because nothing exists to appear in a list of entries. It is
found by walking the lessons and looking for the absence.
"""

from datetime import timedelta
from functools import partial

from django.db.models import Count, F, Q
from django.utils import timezone

from ..date_windows import clamp_window_days
from ..models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    LessonEntryAmendment,
    LessonEntryAmendmentStatus,
    LessonOfficialEntry,
    LessonOfficialEntryStatus,
    TrainingCompletionCertificate,
    TrainingCompletionCertificateRefusal,
)
from .analytics_scope import enrollment_reach, visible_enrollments
from .object_scope import visible_to

DEFAULT_WINDOW_DAYS = 90
MAX_WINDOW_DAYS = 365

UNMEASURABLE = (
    {
        "metric": "REVOKED_EXPORTS",
        "label": "Eksporty unieważnione",
        "reason": (
            "TrainingCompletionCertificate records when a certificate was "
            "issued and TrainingCompletionCertificateRefusal records a refusal, "
            "but nothing records a certificate withdrawn after issue. Both "
            "figures that do exist are reported; the third would need a "
            "revocation state first."
        ),
    },
)


resolve_window_days = partial(
    clamp_window_days, default=DEFAULT_WINDOW_DAYS, maximum=MAX_WINDOW_DAYS
)


def _instructor_key(membership) -> str:
    """How the panel names an instructor on the wire.

    `SchoolStaffMembership` carries no uuid of its own, so a membership is
    identified by its user's, which is what `operations_inbox` already sends as
    `membershipUuid`. Lessons driven by nobody in particular group under one
    key so the per-instructor rows still add up to the total.
    """

    if membership is None:
        return "none"
    return str(membership.user.uuid)


def _instructor_name(membership) -> str:
    if membership is None:
        return "Bez instruktora"
    return membership.user.get_full_name() or membership.user.email


def _lessons_without_entry(membership, since):
    """Completed lessons that nothing was ever written about.

    The worst case and the easiest to miss: there is no entry to show up in a
    list of entries, so it has to be found from the lesson side.
    """

    lessons = DrivingLesson.objects.filter(
        school=membership.school,
        status=DrivingLessonStatus.COMPLETED,
        starts_at__date__gte=since,
        official_entry__isnull=True,
    )
    return (
        visible_to(lessons, membership, owner_field="instructor")
        .select_related("instructor", "instructor__user")
        .order_by("starts_at")
    )


def _unsigned_entries(membership, since):
    """Entries somebody wrote and nobody signed.

    `LEGACY_UNVERIFIED` is excluded: those are historical rows imported without
    signatures on purpose, and listing them would bury the entries a person can
    still do something about.
    """

    entries = (
        LessonOfficialEntry.objects.filter(school=membership.school, ended_at__date__gte=since)
        .exclude(status=LessonOfficialEntryStatus.LEGACY_UNVERIFIED)
        .filter(Q(instructor_signed_at__isnull=True) | Q(student_signed_at__isnull=True))
    )
    return visible_to(
        entries, membership, owner_field="lesson__instructor", branch_field="lesson__branch"
    )


def _courses_ready_for_export(membership):
    """Closed courses whose paperwork is complete and whose certificate is not.

    Ready means: the course is closed, every completed lesson has a locked
    entry, and no certificate has been issued yet. A course still running is not
    ready however tidy its cards are, and one already certified is done.
    """

    rows = (
        # `visible_enrollments`, not a bare `visible_to`: a stand-in who drives
        # somebody else's learner reaches their card, and the certificate counts
        # in the same payload read ownership that way too. Two readings of
        # "mine" in one report is the bucket that opens a longer list.
        visible_enrollments(
            CourseEnrollment.objects.filter(school=membership.school, closed_at__isnull=False),
            membership,
        )
        .exclude(pk__in=TrainingCompletionCertificate.objects.values("enrollment_id"))
        .select_related("user")
        .annotate(
            # `distinct=True` is not decoration: two counts over two
            # multi-valued relations in one query multiply each other's rows,
            # and a course with 30 lessons and 30 entries would report 900 of
            # each. The comparison below would still pass, but for the wrong
            # reason and only by luck.
            completed_lessons=Count(
                "driving_lessons",
                filter=Q(driving_lessons__status=DrivingLessonStatus.COMPLETED),
                distinct=True,
            ),
            locked_entries=Count(
                "lesson_official_entries",
                filter=Q(lesson_official_entries__status=LessonOfficialEntryStatus.LOCKED),
                distinct=True,
            ),
        )
        .filter(completed_lessons__gt=0, locked_entries__gte=F("completed_lessons"))
        .order_by("closed_at")
    )
    return [
        {
            "enrollmentUuid": str(enrollment.uuid),
            "student": enrollment.user.get_full_name() or enrollment.user.email,
            "lessonCount": enrollment.completed_lessons,
        }
        for enrollment in rows
    ]


def build_documentation_report(membership, *, window_days=DEFAULT_WINDOW_DAYS, today=None) -> dict:
    today = today or timezone.localdate()
    since = today - timedelta(days=window_days)
    reach = enrollment_reach(membership)

    missing = list(_lessons_without_entry(membership, since))
    unsigned = _unsigned_entries(membership, since)
    unsigned_counts = unsigned.aggregate(
        total=Count("id"),
        without_instructor=Count("id", filter=Q(instructor_signed_at__isnull=True)),
        without_student=Count("id", filter=Q(student_signed_at__isnull=True)),
    )

    # Per instructor, and per instructor only: the spec asks for this breakdown
    # and forbids publishing it in the same sentence. It stays behind the
    # school-scoped endpoint and counts what is missing rather than scoring
    # anybody.
    gaps: dict[str, dict] = {}
    for lesson in missing:
        key = _instructor_key(lesson.instructor)
        bucket = gaps.setdefault(
            key,
            {
                "membershipUuid": key if key != "none" else "",
                "name": _instructor_name(lesson.instructor),
                "lessonsWithoutEntry": 0,
                "entriesWithoutSignature": 0,
            },
        )
        bucket["lessonsWithoutEntry"] += 1

    for entry in unsigned.filter(instructor_signed_at__isnull=True).select_related(
        "lesson", "lesson__instructor", "lesson__instructor__user"
    ):
        instructor = entry.lesson.instructor if entry.lesson_id else None
        key = _instructor_key(instructor)
        bucket = gaps.setdefault(
            key,
            {
                "membershipUuid": key if key != "none" else "",
                "name": _instructor_name(instructor),
                "lessonsWithoutEntry": 0,
                "entriesWithoutSignature": 0,
            },
        )
        bucket["entriesWithoutSignature"] += 1

    # An amendment belongs to the lesson it corrects, the same relation the
    # unsigned entries above are narrowed through. Counting the school's
    # corrections beside a list of one instructor's gaps would put two different
    # readerships in one report.
    amendments = visible_to(
        LessonEntryAmendment.objects.filter(school=membership.school, created_at__date__gte=since),
        membership,
        owner_field="lesson__instructor",
        branch_field="lesson__branch",
    ).aggregate(
        total=Count("id"),
        pending=Count("id", filter=Q(status=LessonEntryAmendmentStatus.PENDING)),
        approved=Count("id", filter=Q(status=LessonEntryAmendmentStatus.APPROVED)),
        rejected=Count("id", filter=Q(status=LessonEntryAmendmentStatus.REJECTED)),
    )

    return {
        "windowDays": window_days,
        "windowFrom": since,
        "windowTo": today,
        "lessonsWithoutEntryCount": len(missing),
        "lessonsWithoutEntry": [
            {
                "lessonUuid": str(lesson.uuid),
                "date": timezone.localtime(lesson.starts_at).date(),
                "instructor": _instructor_name(lesson.instructor),
            }
            for lesson in missing[:50]
        ],
        "entriesWithoutSignatureCount": unsigned_counts["total"] or 0,
        # Which signature is missing decides who to chase: the instructor is on
        # staff, the student has to be asked to come back.
        "entriesWithoutInstructorSignature": unsigned_counts["without_instructor"] or 0,
        "entriesWithoutStudentSignature": unsigned_counts["without_student"] or 0,
        "coursesReadyForExport": _courses_ready_for_export(membership),
        "amendments": {
            "total": amendments["total"] or 0,
            "pending": amendments["pending"] or 0,
            "approved": amendments["approved"] or 0,
            "rejected": amendments["rejected"] or 0,
        },
        # A certificate carries no instructor and no branch of its own; the
        # enrolment behind it does, and the export list above reads ownership
        # through the same helper.
        "certificatesIssued": TrainingCompletionCertificate.objects.filter(
            enrollment__in=reach
        ).count(),
        "certificatesRefused": TrainingCompletionCertificateRefusal.objects.filter(
            enrollment__in=reach
        ).count(),
        "instructorGaps": sorted(
            gaps.values(),
            key=lambda row: -(row["lessonsWithoutEntry"] + row["entriesWithoutSignature"]),
        ),
        "unmeasurable": [dict(item) for item in UNMEASURABLE],
    }
