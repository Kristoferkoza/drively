from django.db.models import Case, Count, F, Q, Value, When
from django.utils import timezone

from apps.common.search import filter_by_words

from ..models import (
    CourseEnrollmentStatus,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..permission_key_sets import EXAM_MANAGE_PERMISSION_KEYS
from ..permissions import has_any_school_permission


def get_course_exam_queryset():
    return CourseExam.objects.select_related(
        "enrollment",
        "enrollment__user",
        "enrollment__school",
        "school",
        "examiner",
        "examiner__user",
        "created_by",
        "updated_by",
    )


def get_exam_examiners(school, *, user_uuid=None):
    """Staff who may be named the examiner on an internal exam sheet, or the one of them `user_uuid` names.

    The picker offers this list and the write accepts only a member of it, so neither can widen the other.
    """
    memberships = (
        SchoolStaffMembership.objects.filter(
            school=school, status=SchoolStaffMembershipStatus.ACTIVE
        )
        .select_related("user")
        .order_by("user__last_name", "user__first_name", "user__email")
    )
    if user_uuid is not None:
        memberships = memberships.filter(user__uuid=user_uuid)
    return [
        membership
        for membership in memberships
        if has_any_school_permission(membership, EXAM_MANAGE_PERMISSION_KEYS)
    ]


def get_exam_student_options(membership):
    """The active enrolments this member may name on an exam, all of them.

    The dialog offers a closed list, so a page size here would silently hide everyone past it.
    """
    # Imported here: the student selectors already import this module, and a
    # second edge at module level closes the circle.
    from .students import get_school_student_enrollments

    return (
        get_school_student_enrollments(membership)
        .filter(status=CourseEnrollmentStatus.ACTIVE)
        .order_by("user__last_name", "user__first_name", "started_at")
    )


def get_school_course_exam_queryset(membership):
    """Exams of the school, narrowed to the membership's students.

    ``exams:view`` sits in the instructor preset and a row carries the student's name, so a school-wide list would hand back the roster the scope narrowed.
    """
    # Deferred: the student selectors already import this module.
    from .students import get_scoped_enrollment_ids

    return get_course_exam_queryset().filter(
        school=membership.school,
        enrollment__in=get_scoped_enrollment_ids(membership),
    )


def apply_school_exam_filters(queryset, params):
    queryset = filter_by_words(
        queryset,
        params.get("search"),
        (
            "enrollment__user__first_name",
            "enrollment__user__last_name",
            "enrollment__user__email",
            "enrollment__course_label",
        ),
    )

    category = (params.get("category") or "").strip()
    if category:
        queryset = queryset.filter(enrollment__category__iexact=category)

    kind = (params.get("examKind") or "").strip().upper()
    if kind in CourseExamKind.values:
        queryset = queryset.filter(kind=kind)

    status_value = (params.get("status") or "").strip().upper()
    if status_value in CourseExamStatus.values:
        queryset = queryset.filter(status=status_value)

    exam_type = (params.get("examType") or "").strip().upper()
    if exam_type in {"THEORY", "PRACTICAL"}:
        queryset = queryset.filter(type=exam_type)

    scheduled_from = params.get("scheduledFrom")
    if scheduled_from is not None:
        queryset = queryset.filter(scheduled_at__date__gte=scheduled_from)

    scheduled_to = params.get("scheduledTo")
    if scheduled_to is not None:
        queryset = queryset.filter(scheduled_at__date__lte=scheduled_to)

    return queryset


def order_course_exams(queryset, sort_by):
    if sort_by == "date-asc":
        return queryset.order_by(F("scheduled_at").asc(nulls_last=True), "created_at", "id")
    if sort_by == "date-desc":
        return queryset.order_by(F("scheduled_at").desc(nulls_last=True), "-created_at")
    if sort_by == "student":
        return queryset.order_by(
            "enrollment__user__last_name",
            "enrollment__user__first_name",
            "enrollment__user__email",
            F("scheduled_at").asc(nulls_last=True),
        )
    # The default is what the office works on: the scheduled from the nearest
    # date, then the results from the newest, not last summer's passes on page one.
    scheduled = Q(status=CourseExamStatus.SCHEDULED)
    return queryset.annotate(
        list_open_rank=Case(When(scheduled, then=Value(0)), default=Value(1)),
        list_open_at=Case(When(scheduled, then=F("scheduled_at"))),
        list_closed_at=Case(When(~scheduled, then=F("scheduled_at"))),
    ).order_by(
        "list_open_rank",
        F("list_open_at").asc(nulls_last=True),
        F("list_closed_at").desc(nulls_last=True),
        "-created_at",
        "id",
    )


def get_course_exam_counts(queryset):
    scheduled = Q(status=CourseExamStatus.SCHEDULED)
    counts = queryset.aggregate(
        scheduled=Count("id", filter=scheduled),
        passed=Count("id", filter=Q(status=CourseExamStatus.PASSED)),
        failed=Count("id", filter=Q(status=CourseExamStatus.FAILED)),
        # Scheduled with the date already behind it: the result is still to be entered.
        to_settle=Count("id", filter=scheduled & Q(scheduled_at__lt=timezone.now())),
    )
    return counts["scheduled"], counts["passed"], counts["failed"], counts["to_settle"]


def get_exam_for_sheet(*, for_update=False):
    """One exam as the internal sheet prints it, optionally locked for signing.

    Locked on the write path because "never signed twice" is a check followed by a save, and without it two concurrent signatures both read an unsigned sheet.
    """

    queryset = CourseExam.objects.select_related(
        "enrollment",
        "enrollment__user",
        "enrollment__school",
        "examiner__user",
        "examiner_signed_by",
    )
    if for_update:
        queryset = queryset.select_for_update(of=("self",))
    return queryset
