"""Selectors for practical WORD exam pass-rate statistics."""

from django.db.models import Count, Q

from ..models import CourseExam, CourseExamKind, CourseExamStatus, CourseExamType

PRACTICAL_STATE_EXAM_RESULT_STATUSES = (
    CourseExamStatus.PASSED,
    CourseExamStatus.FAILED,
)

PASS_RATE_TOTAL_ATTR = "practical_exam_results_count"
PASS_RATE_PASSED_ATTR = "practical_exam_passed_count"


def practical_state_exam_result_filter(prefix="course_exams"):
    return {
        f"{prefix}__kind": CourseExamKind.STATE,
        f"{prefix}__type": CourseExamType.PRACTICAL,
        f"{prefix}__status__in": PRACTICAL_STATE_EXAM_RESULT_STATUSES,
    }


def practical_state_exam_passed_filter(prefix="course_exams"):
    return {
        f"{prefix}__kind": CourseExamKind.STATE,
        f"{prefix}__type": CourseExamType.PRACTICAL,
        f"{prefix}__status": CourseExamStatus.PASSED,
    }


def annotate_practical_exam_pass_rate(queryset):
    return queryset.annotate(
        **{
            PASS_RATE_TOTAL_ATTR: Count(
                "course_exams",
                filter=Q(**practical_state_exam_result_filter()),
                distinct=True,
            ),
            PASS_RATE_PASSED_ATTR: Count(
                "course_exams",
                filter=Q(**practical_state_exam_passed_filter()),
                distinct=True,
            ),
        }
    )


def calculate_pass_rate(*, passed_count: int, total_count: int) -> int:
    if total_count <= 0:
        return 0
    return round((passed_count / total_count) * 100)


def get_school_practical_exam_pass_rate(school) -> int:
    total_count = getattr(school, PASS_RATE_TOTAL_ATTR, None)
    passed_count = getattr(school, PASS_RATE_PASSED_ATTR, None)

    if total_count is None or passed_count is None:
        results = CourseExam.objects.filter(
            school=school,
            kind=CourseExamKind.STATE,
            type=CourseExamType.PRACTICAL,
            status__in=PRACTICAL_STATE_EXAM_RESULT_STATUSES,
        ).aggregate(
            total_count=Count("id"),
            passed_count=Count(
                "id",
                filter=Q(status=CourseExamStatus.PASSED),
            ),
        )
        total_count = results["total_count"]
        passed_count = results["passed_count"]

    return calculate_pass_rate(
        passed_count=passed_count,
        total_count=total_count,
    )


def get_practical_exam_attempt_queryset(school):
    return (
        CourseExam.objects.filter(
            school=school,
            kind=CourseExamKind.STATE,
            type=CourseExamType.PRACTICAL,
        )
        .select_related("enrollment", "enrollment__user", "school")
        .order_by("-scheduled_at", "-created_at", "-id")
    )


def build_practical_exam_attempt_summary(queryset):
    counts = queryset.aggregate(
        total_count=Count("id"),
        scheduled_count=Count(
            "id",
            filter=Q(status=CourseExamStatus.SCHEDULED),
        ),
        passed_count=Count(
            "id",
            filter=Q(status=CourseExamStatus.PASSED),
        ),
        failed_count=Count(
            "id",
            filter=Q(status=CourseExamStatus.FAILED),
        ),
        cancelled_count=Count(
            "id",
            filter=Q(status=CourseExamStatus.CANCELLED),
        ),
    )
    counted_attempts = counts["passed_count"] + counts["failed_count"]

    return {
        "passRate": calculate_pass_rate(
            passed_count=counts["passed_count"],
            total_count=counted_attempts,
        ),
        "totalAttempts": counts["total_count"],
        "countedAttempts": counted_attempts,
        "passedAttempts": counts["passed_count"],
        "failedAttempts": counts["failed_count"],
        "scheduledAttempts": counts["scheduled_count"],
        "cancelledAttempts": counts["cancelled_count"],
    }
