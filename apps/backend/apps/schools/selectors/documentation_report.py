"""What paperwork is missing, and whose, under § 18 of Dz.U. 2018 poz. 1885.

The per-instructor breakdown never leaves this school-scoped endpoint and counts what is missing rather than scoring anybody, because a gap is often the office's backlog. A missing entry is found by walking the lessons, since nothing exists to appear in a list of entries.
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
    """How the panel names an instructor on the wire: by their user's uuid.

    Lessons driven by nobody group under one key, so the rows still add up to the total.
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

    Found from the lesson side, because there is no entry to appear in a list of them.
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

    `LEGACY_UNVERIFIED` is excluded: it would bury the entries somebody can still fix.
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

    A running course is not ready however tidy its cards are, and a certified one is done.
    """

    rows = (
        # `visible_enrollments`, because a stand-in reaches the card and the
        # certificate counts read ownership the same way: two readings of "mine"
        # in one report is the bucket that opens a longer list.
        visible_enrollments(
            CourseEnrollment.objects.filter(school=membership.school, closed_at__isnull=False),
            membership,
        )
        .exclude(pk__in=TrainingCompletionCertificate.objects.values("enrollment_id"))
        .select_related("user")
        .annotate(
            # `distinct=True` is not decoration: two counts over two relations
            # multiply, so 30 lessons and 30 entries would report 900 of each and
            # the comparison below would pass by luck.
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

    # Per instructor only: the spec asks for the breakdown and forbids publishing
    # it in the same sentence, so it counts gaps rather than scoring anybody.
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

    # An amendment belongs to the lesson it corrects, so it narrows like the
    # entries above: two readerships in one report would contradict each other.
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
