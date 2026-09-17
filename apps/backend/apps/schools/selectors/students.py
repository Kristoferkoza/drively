from django.db.models import Count, F, Prefetch, Q
from django.utils import timezone

from apps.common.db_scope import set_current_user

from ..models import (
    CourseDocument,
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseInstallment,
    CourseInstructorAssignmentHistory,
    CoursePaymentStatus,
    DrivingLesson,
    DrivingLessonStatus,
    InstructorAssignmentProposal,
    InstructorAssignmentProposalStatus,
    SchoolStaffMembership,
)
from ..serializers.student_wait_estimates import (
    LONG_WAIT_LEVELS,
    classify_wait_estimate_level,
    get_instructor_active_students_counts,
)
from .exams import get_course_exam_queryset
from .lessons import get_driving_lesson_queryset
from .object_scope import visible_to
from .receivables_aging import apply_receivables_bucket_filter, resolve_bucket_code
from .student_pipeline import apply_pipeline_stage_filter, resolve_stage_code


def get_user_course_enrollments(user):
    # Where a request establishes that these courses belong to the caller, so
    # where row level security learns whose paperwork may be read. Per user, not
    # per school: a learner is enrolled across several.
    set_current_user(user.pk)

    upcoming_lessons = (
        get_driving_lesson_queryset()
        .filter(
            # A scheduled lesson past its end is awaiting the school's decision
            # rather than gone; a proposal nobody confirmed genuinely expires.
            Q(status=DrivingLessonStatus.SCHEDULED)
            | Q(status=DrivingLessonStatus.PROPOSED, ends_at__gte=timezone.now()),
        )
        .order_by("starts_at", "id")
    )

    return (
        CourseEnrollment.objects.filter(user=user)
        .select_related(
            "school",
            "payment",
            "course_offer",
            "course_offer__category",
            "course_variant",
            "preferred_instructor__user",
            "assigned_instructor",
            "assigned_instructor__user",
            "review",
            "review__category",
            "completion_certificate",
        )
        .prefetch_related(
            Prefetch(
                "driving_lessons",
                queryset=upcoming_lessons,
                to_attr="prefetched_upcoming_lessons",
            ),
            Prefetch(
                "exams",
                queryset=get_course_exam_queryset().order_by(
                    "scheduled_at",
                    "created_at",
                    "id",
                ),
                to_attr="prefetched_course_exams",
            ),
            Prefetch(
                "instructor_assignment_proposals",
                queryset=InstructorAssignmentProposal.objects.select_related(
                    "proposed_instructor",
                    "proposed_instructor__user",
                    "previous_preferred_instructor",
                    "previous_preferred_instructor__user",
                    "previous_assigned_instructor",
                    "previous_assigned_instructor__user",
                    "created_by",
                ).order_by("-created_at", "-id"),
                to_attr="prefetched_instructor_assignment_proposals",
            ),
            # the learner reads the schedule their school agreed with
            # them. Prefetched rather than fetched per course, because the list
            # renders every enrolment at once and this is a second table.
            Prefetch(
                "installments",
                queryset=CourseInstallment.objects.order_by("due_on", "id"),
                to_attr="prefetched_installments",
            ),
        )
        .order_by("status", "-started_at", "-created_at")
    )


def apply_student_scope(queryset, membership):
    """Narrow an already school-scoped enrollment queryset to ``membership``.

    "Theirs" is assignment or teaching, because a stand-in already reaches the documentation card; a membership no role describes keeps the reach its key has always meant.
    """
    return visible_to(
        queryset,
        membership,
        owner_field="assigned_instructor",
        also_own=Q(
            pk__in=DrivingLesson.objects.filter(instructor=membership).values("enrollment_id")
        ),
    )


def get_scoped_enrollment_ids(membership):
    """Ids of the enrollments ``membership`` may reach, for scoping related rows.

    Shared rather than re-derived: a second copy of the ladder is how the roster narrows while the documents tab still lists everyone.
    """
    return apply_student_scope(
        CourseEnrollment.objects.filter(school=membership.school),
        membership,
    ).values("pk")


def get_school_student_enrollments(membership):
    """Enrollments of ``membership``'s school, narrowed to what it may see.

    A membership rather than a school, because the school-only signature let every holder of the view key read the whole roster with its contact data.
    """
    return (
        apply_student_scope(
            CourseEnrollment.objects.filter(school=membership.school),
            membership,
        )
        .select_related(
            "user",
            "school",
            "payment",
            "course_offer",
            "course_offer__category",
            "course_variant",
            "preferred_instructor__user",
            "assigned_instructor",
            "assigned_instructor__user",
        )
        .annotate(
            scheduled_lessons_count=Count(
                "driving_lessons",
                filter=Q(driving_lessons__status=DrivingLessonStatus.SCHEDULED),
                distinct=True,
            ),
            completed_lessons_count=Count(
                "driving_lessons",
                filter=Q(driving_lessons__status=DrivingLessonStatus.COMPLETED),
                distinct=True,
            ),
            cancelled_lessons_count=Count(
                "driving_lessons",
                filter=Q(driving_lessons__status=DrivingLessonStatus.CANCELLED),
                distinct=True,
            ),
            no_show_lessons_count=Count(
                "driving_lessons",
                filter=Q(driving_lessons__status=DrivingLessonStatus.NO_SHOW),
                distinct=True,
            ),
        )
    )


def get_active_instructor_assignment_proposal_queryset():
    return InstructorAssignmentProposal.objects.filter(
        status=InstructorAssignmentProposalStatus.PENDING,
    ).select_related(
        "proposed_instructor",
        "proposed_instructor__user",
        "created_by",
    )


def with_waiting_instructor_queue_context(queryset):
    return queryset.prefetch_related(
        Prefetch(
            "instructor_assignment_proposals",
            queryset=get_active_instructor_assignment_proposal_queryset().order_by(
                "expires_at",
                "created_at",
                "id",
            ),
            to_attr="prefetched_active_instructor_assignment_proposals",
        ),
        Prefetch(
            "documents",
            queryset=CourseDocument.objects.order_by("type", "id"),
            to_attr="prefetched_course_documents",
        ),
    )


def get_school_waiting_instructor_enrollments(membership):
    return with_waiting_instructor_queue_context(
        get_school_student_enrollments(membership).filter(
            status=CourseEnrollmentStatus.ACTIVE,
            assigned_instructor__isnull=True,
            instructor_name="",
        )
    ).order_by("started_at", "created_at", "user__last_name", "user__first_name")


def get_school_preferred_instructor_queue_enrollments(membership, instructor):
    return with_waiting_instructor_queue_context(
        get_school_student_enrollments(membership).filter(
            status=CourseEnrollmentStatus.ACTIVE,
            assigned_instructor__isnull=True,
            instructor_name="",
            preferred_instructor=instructor,
        )
    ).order_by("started_at", "created_at", "user__last_name", "user__first_name")


def get_student_course_status_filter(value):
    if not value:
        return None
    normalized = value.upper()
    return normalized if normalized in CourseEnrollmentStatus.values else None


def apply_school_student_filters(queryset, params):
    search = (params.get("search") or "").strip()
    if search:
        queryset = queryset.filter(
            Q(user__first_name__icontains=search)
            | Q(user__last_name__icontains=search)
            | Q(user__email__icontains=search)
            | Q(user__phone__icontains=search)
        )

    category = params.get("category")
    if category:
        queryset = queryset.filter(category=category.strip().upper())

    course_status = get_student_course_status_filter(params.get("status") or "")
    if course_status:
        queryset = queryset.filter(status=course_status)

    instructor = params.get("instructor")
    if instructor == "unassigned":
        queryset = queryset.filter(assigned_instructor__isnull=True, instructor_name="")
    elif instructor == "assigned":
        queryset = queryset.filter(Q(assigned_instructor__isnull=False) | ~Q(instructor_name=""))

    payment_status = (params.get("paymentStatus") or "").upper()
    if payment_status == "MISSING":
        queryset = queryset.filter(payment__isnull=True)
    elif payment_status in CoursePaymentStatus.values:
        queryset = queryset.filter(payment__status=payment_status)

    progress = params.get("progress")
    if progress == "practice_completed":
        queryset = queryset.filter(practice_done__gte=F("practice_required"))
    elif progress == "practice_pending":
        queryset = queryset.filter(practice_done__lt=F("practice_required"))

    # The same expression the report counted with: a stage reading 7 that opens
    # a list of 5 is worse than not linking the two at all.
    stage = resolve_stage_code(params.get("stage"))
    if stage:
        queryset = apply_pipeline_stage_filter(queryset, stage)

    # The receivables aging drill-down (slice 3/8), same rule as the
    # stage filter above: the report and the list share one definition of the
    # bucket rather than two that mean roughly the same thing.
    receivables = resolve_bucket_code(params.get("receivables"))
    if receivables:
        queryset = apply_receivables_bucket_filter(queryset, receivables)

    return queryset


def order_school_student_enrollments(queryset, sort_by):
    """Order the register, every mode ending on the same tie-break.

    Without one, a learner's two courses may swap between calls and a row can repeat or vanish across pages.
    """
    if sort_by == "name-desc":
        return queryset.order_by(
            "-user__last_name",
            "-user__first_name",
            "-user__email",
            "-started_at",
            "-created_at",
        )
    if sort_by == "newest":
        return queryset.order_by("-created_at", "-started_at")
    if sort_by == "oldest":
        return queryset.order_by("created_at", "-started_at")
    if sort_by == "next-lesson":
        return queryset.order_by(
            "next_lesson_at",
            "user__last_name",
            "user__first_name",
            "-started_at",
        )
    if sort_by == "practice-desc":
        return queryset.order_by(
            "-practice_done",
            "user__last_name",
            "user__first_name",
            "-started_at",
        )
    return queryset.order_by(
        "user__last_name",
        "user__first_name",
        "user__email",
        "-started_at",
    )


def get_school_student_summary_counts(queryset) -> dict[str, int]:
    """The roster tiles, counted over the filter rather than over one page.

    A school with ninety learners read "3 bez instruktora" meaning three of the ten on screen, which is the kind of number somebody plans a week around.
    """
    return queryset.aggregate(
        activeCount=Count("id", filter=Q(status=CourseEnrollmentStatus.ACTIVE)),
        withoutInstructorCount=Count(
            "id",
            filter=Q(assigned_instructor__isnull=True, instructor_name=""),
        ),
        unpaidCount=Count("id", filter=~Q(payment__status=CoursePaymentStatus.SUCCEEDED)),
    )


def get_school_waiting_queue_summary_counts(queryset) -> dict[str, int]:
    """The queue tiles, counted over the whole queue.

    `longWaitCount` runs through the same classifier the rows use, because re-deriving the thresholds would put a tile and its rows on two rulebooks.
    """
    rows = list(
        queryset.values(
            "id",
            "started_at",
            "created_at",
            "preferred_instructor_id",
            "school_id",
        )
    )

    with_preference = sum(1 for row in rows if row["preferred_instructor_id"])
    with_active_proposal = (
        queryset.filter(
            instructor_assignment_proposals__status=InstructorAssignmentProposalStatus.PENDING,
        )
        .distinct()
        .count()
    )

    today = timezone.localdate()
    by_instructor: dict[int, list[dict]] = {}
    for row in rows:
        if row["preferred_instructor_id"]:
            by_instructor.setdefault(row["preferred_instructor_id"], []).append(row)

    long_wait = 0
    # Both the memberships and their workloads are read for the whole queue at
    # once: per instructor, this was two queries the tile paid for every row.
    active_counts = get_instructor_active_students_counts(
        SchoolStaffMembership.objects.filter(id__in=by_instructor).select_related("user")
    )
    for instructor_id, queue in by_instructor.items():
        active_students = active_counts.get(instructor_id)
        # A preference pointing at a membership that is gone counts nobody.
        if active_students is None:
            continue

        # One ordering for the whole queue, so a position is read once instead of
        # asked per row.
        queue.sort(key=lambda entry: (entry["started_at"], entry["created_at"], entry["id"]))

        for position, entry in enumerate(queue, start=1):
            waiting_days = max((today - entry["started_at"]).days, 0) if entry["started_at"] else 0
            level = classify_wait_estimate_level(
                waiting_days=waiting_days,
                queue_position=position,
                instructor_active_students_count=active_students,
            )
            if level in LONG_WAIT_LEVELS:
                long_wait += 1

    return {
        "withPreferenceCount": with_preference,
        "withActiveProposalCount": with_active_proposal,
        "longWaitCount": long_wait,
    }


def get_school_register_enrollments(school):
    """Every course of one school, in the order the training register numbers them.

    School-wide by rule rather than by oversight: art. 27 puts the register on the manager, and the view's own gate refuses a narrower reach.
    """

    return (
        CourseEnrollment.objects.filter(school=school)
        .select_related(
            "user",
            "assigned_instructor__user",
            "requirement_status",
            # The PKK column reads the profile behind the requirements, which
            # without this join is a second query for every entry in the book.
            "requirement_status__candidate_profile",
        )
        .order_by("started_at", "created_at", "id")
    )


def get_instructor_assignment_proposal():
    """One instructor-assignment proposal, with both sides of the change named."""

    return InstructorAssignmentProposal.objects.select_related(
        "enrollment",
        "enrollment__school",
        "previous_assigned_instructor",
        "proposed_instructor",
        "proposed_instructor__user",
    )


def get_scoped_active_enrollments(membership):
    """The learners this membership may name, limited to courses still running."""

    return apply_student_scope(
        CourseEnrollment.objects.select_related("user").filter(
            school=membership.school,
            status=CourseEnrollmentStatus.ACTIVE,
        ),
        membership,
    )


def get_enrollment_instructor_history():
    """Who taught this learner before, newest change first."""

    return CourseInstructorAssignmentHistory.objects.select_related(
        "previous_instructor",
        "previous_instructor__user",
        "assigned_instructor",
        "assigned_instructor__user",
        "changed_by",
    ).order_by("-created_at", "-id")


def get_enrollment_instructor_proposals():
    """Every instructor change proposed on this learner, newest first.

    Both instructors on both sides of the change, because the card names who was asked to take over from whom.
    """

    return InstructorAssignmentProposal.objects.select_related(
        "proposed_instructor",
        "proposed_instructor__user",
        "previous_preferred_instructor",
        "previous_preferred_instructor__user",
        "previous_assigned_instructor",
        "previous_assigned_instructor__user",
        "created_by",
    ).order_by("-created_at", "-id")


def lock_scoped_enrollment(membership):
    """The course rows a write may claim, inside the membership's reach.

    Plain and scoped, because ``select_for_update`` cannot take the ``GROUP BY`` the annotated student queryset carries.
    """

    return apply_student_scope(
        CourseEnrollment.objects.select_for_update(of=("self",)).filter(school=membership.school),
        membership,
    )
