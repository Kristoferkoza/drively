"""Selectors for practical WORD exam pass-rate statistics."""

from django.db.models import Count, Q

from ..models import CourseExam, CourseExamKind, CourseExamStatus, CourseExamType
from .object_scope import visible_to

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


# Below this many attempts a published pass rate stops being a statistic about a
# school and becomes one about a person: at one attempt, "0%" says that the one
# learner who took the state exam failed it, and the school's own page says who
# was on the course. The number of attempts leaks the same thing, so neither is
# published below the threshold (L26-SEC-12).
PUBLIC_PASS_RATE_MIN_SAMPLE = 5


def calculate_pass_rate(*, passed_count: int, total_count: int) -> int:
    if total_count <= 0:
        return 0
    return round((passed_count / total_count) * 100)


def get_school_practical_exam_sample_size(school) -> int:
    """How many exam attempts the pass rate is computed from.

    A percentage without it is not comparable: 100% from two attempts and 78%
    from ninety are not the same claim, and a comparison that shows only the
    percentage invites the wrong conclusion (L26-DISC-03).
    """
    total_count = getattr(school, PASS_RATE_TOTAL_ATTR, None)
    if total_count is not None:
        return total_count

    return CourseExam.objects.filter(
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
        status__in=PRACTICAL_STATE_EXAM_RESULT_STATUSES,
    ).count()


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


def get_public_pass_rate_sample_size(school) -> int | None:
    """The sample a stranger may see, or nothing at all.

    The school's own panel keeps the exact figure: it is their result and their
    learners. What is withheld here is publication (L26-SEC-12).
    """

    sample_size = get_school_practical_exam_sample_size(school)
    return sample_size if sample_size >= PUBLIC_PASS_RATE_MIN_SAMPLE else None


def get_public_pass_rate(school) -> int | None:
    if get_school_practical_exam_sample_size(school) < PUBLIC_PASS_RATE_MIN_SAMPLE:
        return None
    return get_school_practical_exam_pass_rate(school)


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


def build_pass_rate_breakdown(membership):
    """Pass rate split by instructor and by category (L26-AN-06).

    Art. 43 ust. 1 pkt 6 obliges the starosta to publish an analysis of pass
    rates per school and category, so a school that keeps its own numbers can
    compare like with like instead of guessing. The breakdown counts state
    practical exams with a result, which is the same population the school-wide
    number already uses, one definition, two views.

    A row with no results reports zero attempts rather than a 0% pass rate: an
    instructor whose students have not sat the exam yet has no pass rate, and
    printing one would be a verdict the data does not support.
    """
    from django.db.models import Count, Q

    from ..models import CourseEnrollment

    result_filter = Q(
        exams__kind=CourseExamKind.STATE,
        exams__type=CourseExamType.PRACTICAL,
        exams__status__in=PRACTICAL_STATE_EXAM_RESULT_STATUSES,
    )
    passed_filter = Q(
        exams__kind=CourseExamKind.STATE,
        exams__type=CourseExamType.PRACTICAL,
        exams__status=CourseExamStatus.PASSED,
    )

    # Scoped: the per-instructor rows carry colleagues' names next to their
    # students' exam results, which is exactly the kind of cross-branch reading
    # the scope exists to stop. The school-wide number above stays unscoped, it
    # is an aggregate the school publishes about itself.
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
                "passRate": calculate_pass_rate(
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
                "passRate": calculate_pass_rate(
                    passed_count=row["passed"], total_count=row["total"]
                ),
            }
            for row in by_category
        ],
    }
