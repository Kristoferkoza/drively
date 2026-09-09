from django.db.models import Count, F, Prefetch, Q
from django.utils import timezone

from apps.common.db_scope import set_current_user

from ..models import (
    CourseDocument,
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseInstallment,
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
    get_instructor_active_students_count,
)
from .exams import get_course_exam_queryset
from .lessons import get_driving_lesson_queryset
from .object_scope import visible_to
from .receivables_aging import apply_receivables_bucket_filter, resolve_bucket_code
from .student_pipeline import apply_pipeline_stage_filter, resolve_stage_code


def get_user_course_enrollments(user):
    # The student-side counterpart of resolve_active_membership: this is where a
    # request establishes that the courses it is about belong to the caller, so
    # it is where row level security learns whose paperwork may be read.
    # Every caller passes request.user, never another account, and
    # a student is enrolled across schools - one school setting cannot cover the
    # course list's per-enrollment unread counters.
    set_current_user(user.pk)

    upcoming_lessons = (
        get_driving_lesson_queryset()
        .filter(
            # a SCHEDULED lesson the school has not closed yet stays
            # relevant to the learner even once its end passed (it is awaiting
            # the school's decision, not gone); a PROPOSED one that never got
            # confirmed genuinely expires and drops off.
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

    Object scope classifies owner / manager / office / instructor, and
    an instructor's own rows are the courses assigned to them. A membership the
    role vocabulary does not describe at all, a hand-built permission set whose
    only student key is the ``students:view`` gate this route already enforced,
    keeps the school-wide reach that key has always meant. Fail-closed belongs
    where a role exists and its scope is empty (an office member assigned to no
    branch), not where there is no role to scope: silently emptying "Kursanci:
    podgląd" would make the permission mean nothing without anyone changing it.

    "Theirs" is assignment **or** teaching: an instructor standing in for a
    colleague drives that student, documents the lesson and already reaches its
    documentation card (owner decision 2026-07-20), so refusing them the
    student's contact data would only leave the queue's "Karta" link dead.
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

    Documents and exams hang off an enrollment, so "which students may I see"
    is the only question that decides who may list them. Sharing the answer
    keeps them from re-deriving it, a second copy of the role ladder is how
    the roster ends up narrowed while the documents tab still lists everyone.
    """
    return apply_student_scope(
        CourseEnrollment.objects.filter(school=membership.school),
        membership,
    ).values("pk")


def get_school_student_enrollments(membership):
    """Enrollments of ``membership``'s school, narrowed to what it may see.

    Takes a membership, not a school: the school-only signature is exactly what
    let every holder of ``canViewStudents``, the instructor preset included,
    read the whole roster with its contact data. Object scope decides
    here, once, so every reader built on this queryset (list, detail, readiness,
    instructor assignment, proposals) is scoped by construction instead of by
    each call site remembering to filter.

    An instructor's own rows are the courses assigned to them; a course still
    waiting for an instructor belongs to nobody yet, so it stays with the office
    that assigns it.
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


def apply_school_student_filters(queryset, request):
    search = (request.query_params.get("search") or "").strip()
    if search:
        queryset = queryset.filter(
            Q(user__first_name__icontains=search)
            | Q(user__last_name__icontains=search)
            | Q(user__email__icontains=search)
            | Q(user__phone__icontains=search)
        )

    category = request.query_params.get("category")
    if category:
        queryset = queryset.filter(category=category.strip().upper())

    course_status = get_student_course_status_filter(request.query_params.get("status") or "")
    if course_status:
        queryset = queryset.filter(status=course_status)

    instructor = request.query_params.get("instructor")
    if instructor == "unassigned":
        queryset = queryset.filter(assigned_instructor__isnull=True, instructor_name="")
    elif instructor == "assigned":
        queryset = queryset.filter(Q(assigned_instructor__isnull=False) | ~Q(instructor_name=""))

    payment_status = (request.query_params.get("paymentStatus") or "").upper()
    if payment_status == "MISSING":
        queryset = queryset.filter(payment__isnull=True)
    elif payment_status in CoursePaymentStatus.values:
        queryset = queryset.filter(payment__status=payment_status)

    progress = request.query_params.get("progress")
    if progress == "practice_completed":
        queryset = queryset.filter(practice_done__gte=F("practice_required"))
    elif progress == "practice_pending":
        queryset = queryset.filter(practice_done__lt=F("practice_required"))

    # The analytics pipeline's drill-down. Deliberately the same
    # expression the report counted with rather than a second set of conditions
    # meaning roughly the same thing: a stage reading 7 that opens a list of 5 is
    # worse than not linking the two at all.
    stage = resolve_stage_code(request.query_params.get("stage"))
    if stage:
        queryset = apply_pipeline_stage_filter(queryset, stage)

    # The receivables aging drill-down (slice 3/8), same rule as the
    # stage filter above: the report and the list share one definition of the
    # bucket rather than two that mean roughly the same thing.
    receivables = resolve_bucket_code(request.query_params.get("receivables"))
    if receivables:
        queryset = apply_receivables_bucket_filter(queryset, receivables)

    return queryset


def order_school_student_enrollments(queryset, sort_by):
    """Order the register, every mode ending on the same tie-break.

    One learner with two active courses gives two rows a name or a date cannot
    tell apart, and the database is free to return them in either order and to
    change its mind between calls, which also lets a row repeat or vanish
    across pages. `-started_at` settles it the way `CourseEnrollment.Meta`
    and the lesson-planning dialog already do: the newer course first.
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

        The tiles used to mix one number from the whole set with three counted from
        the ten rows on screen, and only one of them admitted it in its label.
    A school with ninety learners read "3 bez instruktora" and it
        meant "3 among the ten you can see", which is the kind of number somebody
        plans a week around.

        Counted here, on the same filtered queryset the page is built from, so the
        tiles answer the question the filter asked.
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

    `withPreferenceCount` and `withActiveProposalCount` are plain set questions.
    `longWaitCount` is not: the level comes from a per-enrollment estimate whose
    inputs are per-instructor aggregates, so it is computed here from those
    aggregates and classified by `classify_wait_estimate_level`, the same
    function the per-row estimate uses. Re-deriving the thresholds would put the
    tile and the row it summarises on two different rulebooks.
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
    for instructor_id, queue in by_instructor.items():
        instructor = (
            SchoolStaffMembership.objects.filter(id=instructor_id).select_related("user").first()
        )
        if instructor is None:
            continue

        active_students = get_instructor_active_students_count(instructor.school, instructor)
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
