"""Selectors for practical WORD exam pass-rate statistics."""

from datetime import timedelta

from django.db.models import Count, Q
from django.utils import timezone

from ..models import (
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
)
from .object_scope import visible_to

PRACTICAL_STATE_EXAM_RESULT_STATUSES = (
    CourseExamStatus.PASSED,
    CourseExamStatus.FAILED,
)

# Annotation names; "PASS" is the exam, not a password.
PASS_RATE_TOTAL_ATTR = "practical_exam_results_count"  # noqa: S105
PASS_RATE_PASSED_ATTR = "practical_exam_passed_count"  # noqa: S105


# The one definition of the WORD practical population. `prefix` names the relation
# the exams are reached through; an empty one filters `CourseExam` itself.
def practical_state_exam_filter(prefix="course_exams"):
    lead = f"{prefix}__" if prefix else ""
    return {f"{lead}kind": CourseExamKind.STATE, f"{lead}type": CourseExamType.PRACTICAL}


def practical_state_exam_result_filter(prefix="course_exams"):
    lead = f"{prefix}__" if prefix else ""
    return {
        **practical_state_exam_filter(prefix),
        f"{lead}status__in": PRACTICAL_STATE_EXAM_RESULT_STATUSES,
    }


def practical_state_exam_passed_filter(prefix="course_exams"):
    lead = f"{prefix}__" if prefix else ""
    return {**practical_state_exam_filter(prefix), f"{lead}status": CourseExamStatus.PASSED}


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


# Below this many attempts a pass rate stops being a statistic about a school or
# an instructor and becomes one about a person: the public profile withholds it
# with its attempt count, the panel shows the counts and withholds the percentage.
PASS_RATE_MIN_SAMPLE = 5

# The year the training funnel counts its cohort over, so both screens describe
# the same stretch of time.
PASS_RATE_WINDOW_DAYS = 365


def practical_exam_window_filter(prefix=""):
    """Attempts dated inside the window; one with no date counts from when it was entered."""
    lead = f"{prefix}__" if prefix else ""
    since = timezone.now() - timedelta(days=PASS_RATE_WINDOW_DAYS)
    return Q(**{f"{lead}scheduled_at__gte": since}) | Q(
        **{f"{lead}scheduled_at__isnull": True, f"{lead}created_at__gte": since}
    )


def calculate_pass_rate(*, passed_count: int, total_count: int) -> int:
    if total_count <= 0:
        return 0
    return round((passed_count / total_count) * 100)


def calculate_sampled_pass_rate(*, passed_count: int, total_count: int) -> int | None:
    if total_count < PASS_RATE_MIN_SAMPLE:
        return None
    return calculate_pass_rate(passed_count=passed_count, total_count=total_count)


def get_school_practical_exam_sample_size(school) -> int:
    """How many exam attempts the pass rate is computed from.

    A percentage without it is not comparable: 100% from two attempts and 78% from ninety are not the same claim.
    """
    total_count = getattr(school, PASS_RATE_TOTAL_ATTR, None)
    if total_count is not None:
        return total_count

    return CourseExam.objects.filter(
        school=school, **practical_state_exam_result_filter(prefix="")
    ).count()


def get_school_practical_exam_pass_rate(school) -> int:
    total_count = getattr(school, PASS_RATE_TOTAL_ATTR, None)
    passed_count = getattr(school, PASS_RATE_PASSED_ATTR, None)

    if total_count is None or passed_count is None:
        results = CourseExam.objects.filter(
            school=school, **practical_state_exam_result_filter(prefix="")
        ).aggregate(
            total_count=Count("id"),
            passed_count=Count(
                "id",
                filter=Q(**practical_state_exam_passed_filter(prefix="")),
            ),
        )
        total_count = results["total_count"]
        passed_count = results["passed_count"]

    return calculate_pass_rate(
        passed_count=passed_count,
        total_count=total_count,
    )


def get_public_pass_rate_sample_size(school) -> int | None:
    """The sample a stranger may see, or nothing at all.

    The school's own panel keeps the exact figure, what is withheld here is publication.
    """

    sample_size = get_school_practical_exam_sample_size(school)
    return sample_size if sample_size >= PASS_RATE_MIN_SAMPLE else None


def get_public_pass_rate(school) -> int | None:
    if get_school_practical_exam_sample_size(school) < PASS_RATE_MIN_SAMPLE:
        return None
    return get_school_practical_exam_pass_rate(school)


def get_practical_exam_attempt_queryset(school):
    return (
        CourseExam.objects.filter(school=school, **practical_state_exam_filter(prefix=""))
        .filter(practical_exam_window_filter())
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
        "passRate": calculate_sampled_pass_rate(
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


def build_pass_rate_breakdown(membership):
    """Pass rate split by instructor and by category.

    The same population and window as the school-wide number, so a school can compare like with like against the starosta's published analysis, and a row under the minimum sample reports its attempts without a percentage the data does not support.
    """
    in_window = practical_exam_window_filter(prefix="exams")
    result_filter = Q(**practical_state_exam_result_filter(prefix="exams")) & in_window
    passed_filter = Q(**practical_state_exam_passed_filter(prefix="exams")) & in_window

    # Scoped, because the per-instructor rows carry colleagues' names next to
    # their students' results; the school-wide aggregate above stays unscoped.
    enrollments = visible_to(
        CourseEnrollment.objects.filter(school=membership.school),
        membership,
        owner_field="assigned_instructor",
    )

    by_instructor = (
        enrollments.filter(assigned_instructor__isnull=False)
        .values(
            "assigned_instructor__user__uuid",
            "assigned_instructor__user__first_name",
            "assigned_instructor__user__last_name",
            "assigned_instructor__user__email",
        )
        .annotate(
            total=Count("exams", filter=result_filter, distinct=True),
            passed=Count("exams", filter=passed_filter, distinct=True),
        )
        .order_by("assigned_instructor__user__last_name")
    )

    by_category = (
        enrollments.values("category")
        .annotate(
            total=Count("exams", filter=result_filter, distinct=True),
            passed=Count("exams", filter=passed_filter, distinct=True),
        )
        .order_by("category")
    )

    return {
        # What `visible_to` narrowed to, so the screen can say whose students these are.
        "scope": membership.data_scope,
        "instructors": [
            {
                "uuid": row["assigned_instructor__user__uuid"],
                "name": (
                    f"{row['assigned_instructor__user__first_name']} "
                    f"{row['assigned_instructor__user__last_name']}"
                ).strip()
                or row["assigned_instructor__user__email"],
                "totalCount": row["total"],
                "passedCount": row["passed"],
                "passRate": calculate_sampled_pass_rate(
                    passed_count=row["passed"], total_count=row["total"]
                ),
            }
            for row in by_instructor
        ],
        "categories": [
            {
                "category": row["category"],
                "totalCount": row["total"],
                "passedCount": row["passed"],
                "passRate": calculate_sampled_pass_rate(
                    passed_count=row["passed"], total_count=row["total"]
                ),
            }
            for row in by_category
        ],
    }
