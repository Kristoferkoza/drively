from django.db.models import Count, Prefetch, Q
from django.utils import timezone

from apps.common.db_scope import set_current_user
from apps.common.search import filter_by_words

from ..models import (
    CourseDocument,
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseInstallment,
    CourseInstructorAssignmentHistory,
    CourseSettlementState,
    DrivingLessonStatus,
    InstructorAssignmentProposal,
    TheoryAttendance,
)
from .course_chat import chat_unread_count
from .course_settlement import SETTLEMENT_STATE_ANNOTATION, annotate_course_settlement
from .enrollment_state import (
    awaiting_first_lesson_q,
    practice_completed_q,
    waiting_for_instructor_q,
    without_instructor_q,
)
from .exams import get_course_exam_queryset
from .lessons import get_driving_lesson_queryset, with_lesson_status_counts
from .object_scope import visible_to
from .practice_units import annotate_course_practice_units
from .receivables_aging import apply_receivables_bucket_filter, resolve_bucket_code
from .staff_counts import taught_students_q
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

    return annotate_course_practice_units(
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
            Prefetch(
                "theory_attendances",
                queryset=TheoryAttendance.objects.select_related("session"),
                to_attr="prefetched_theory_attendances",
            ),
        )
        .annotate(chat_unread_count=chat_unread_count(user, reader_is_student=True))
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
        also_own=taught_students_q(membership),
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
    return with_lesson_status_counts(
        apply_student_scope(
            CourseEnrollment.objects.filter(school=membership.school),
            membership,
        ).select_related(
            "user",
            "school",
            "payment",
            "course_offer",
            "course_offer__category",
            "course_variant",
            "preferred_instructor__user",
            "assigned_instructor",
            "assigned_instructor__user",
        ),
        DrivingLessonStatus.SCHEDULED,
        DrivingLessonStatus.COMPLETED,
        DrivingLessonStatus.CANCELLED,
        DrivingLessonStatus.NO_SHOW,
    )


def get_school_student_detail_queryset(membership):
    """The student card: the roster's enrollments with every list the card renders."""
    return get_school_student_enrollments(membership).prefetch_related(
        "installments",
        Prefetch(
            "driving_lessons",
            queryset=get_driving_lesson_queryset()
            .select_related("cancelled_by")
            .order_by("-starts_at", "-id"),
            to_attr="prefetched_recent_lessons",
        ),
        Prefetch(
            "documents",
            queryset=CourseDocument.objects.select_related("verified_by").order_by("type", "id"),
            to_attr="prefetched_course_documents",
        ),
        Prefetch(
            "exams",
            queryset=get_course_exam_queryset()
            .select_related("created_by", "updated_by")
            .order_by("scheduled_at", "created_at", "id"),
            to_attr="prefetched_course_exams",
        ),
        Prefetch(
            "instructor_assignment_history",
            queryset=CourseInstructorAssignmentHistory.objects.select_related(
                "previous_instructor",
                "previous_instructor__user",
                "assigned_instructor",
                "assigned_instructor__user",
                "changed_by",
            ).order_by("-created_at", "-id"),
            to_attr="prefetched_instructor_assignment_history",
        ),
        Prefetch(
            "instructor_assignment_proposals",
            # Both sides of the change, because the card names who was asked to take over from whom.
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
    )


def get_student_course_status_filter(value):
    if not value:
        return None
    normalized = value.upper()
    return normalized if normalized in CourseEnrollmentStatus.values else None


def apply_school_student_filters(queryset, params):
    queryset = filter_by_words(
        queryset,
        params.get("search"),
        ("user__first_name", "user__last_name", "user__email", "user__phone"),
    )

    category = params.get("category")
    if category:
        queryset = queryset.filter(category=category.strip().upper())

    course_status = get_student_course_status_filter(params.get("status") or "")
    if course_status:
        queryset = queryset.filter(status=course_status)

    instructor = params.get("instructor")
    if instructor == "unassigned":
        queryset = queryset.filter(waiting_for_instructor_q())
    elif instructor == "assigned":
        queryset = queryset.filter(~without_instructor_q())

    payment_status = (params.get("paymentStatus") or "").upper()
    if payment_status in CourseSettlementState.values:
        queryset = annotate_course_settlement(queryset).filter(
            **{SETTLEMENT_STATE_ANNOTATION: payment_status}
        )

    progress = params.get("progress")
    if progress == "practice_completed":
        queryset = queryset.filter(practice_completed_q())
    elif progress == "practice_pending":
        queryset = queryset.filter(~practice_completed_q())
    elif progress == "first_lesson_pending":
        queryset = queryset.filter(awaiting_first_lesson_q())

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
    return annotate_course_settlement(queryset).aggregate(
        activeCount=Count("id", filter=Q(status=CourseEnrollmentStatus.ACTIVE)),
        withoutInstructorCount=Count(
            "id",
            filter=waiting_for_instructor_q(),
        ),
        unpaidCount=Count(
            "id",
            filter=~Q(**{SETTLEMENT_STATE_ANNOTATION: CourseSettlementState.PAID}),
        ),
    )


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


def get_scoped_active_enrollments(membership):
    """The learners this membership may name, limited to courses still running."""

    return apply_student_scope(
        CourseEnrollment.objects.select_related("user").filter(
            school=membership.school,
            status=CourseEnrollmentStatus.ACTIVE,
        ),
        membership,
    )


def lock_scoped_enrollment(membership):
    """The course rows a write may claim, inside the membership's reach.

    Plain and scoped, because ``select_for_update`` cannot take the ``GROUP BY`` the annotated student queryset carries.
    """

    return apply_student_scope(
        CourseEnrollment.objects.select_for_update(of=("self",)).filter(school=membership.school),
        membership,
    )
