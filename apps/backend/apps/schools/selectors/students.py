from django.db.models import Count, F, Prefetch, Q
from django.utils import timezone

from apps.common.db_scope import set_current_user

from ..models import (
    CourseDocument,
    CourseEnrollment,
    CourseEnrollmentStatus,
    CoursePaymentStatus,
    DrivingLessonStatus,
    InstructorAssignmentProposal,
    InstructorAssignmentProposalStatus,
)
from .exams import get_course_exam_queryset
from .lessons import get_driving_lesson_queryset


def get_user_course_enrollments(user):
    # The student-side counterpart of resolve_active_membership: this is where a
    # request establishes that the courses it is about belong to the caller, so
    # it is where row level security learns whose paperwork may be read
    # (L26-SEC-07). Every caller passes request.user, never another account, and
    # a student is enrolled across schools - one school setting cannot cover the
    # course list's per-enrollment unread counters.
    set_current_user(user.pk)

    upcoming_lessons = (
        get_driving_lesson_queryset()
        .filter(
            status__in=(
                DrivingLessonStatus.PROPOSED,
                DrivingLessonStatus.SCHEDULED,
            ),
            ends_at__gte=timezone.now(),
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
        )
        .order_by("status", "-started_at", "-created_at")
    )


def get_school_student_enrollments(school):
    return (
        CourseEnrollment.objects.filter(school=school)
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


def get_school_waiting_instructor_enrollments(school):
    return with_waiting_instructor_queue_context(
        get_school_student_enrollments(school).filter(
            status=CourseEnrollmentStatus.ACTIVE,
            assigned_instructor__isnull=True,
            instructor_name="",
        )
    ).order_by("started_at", "created_at", "user__last_name", "user__first_name")


def get_school_preferred_instructor_queue_enrollments(school, instructor):
    return with_waiting_instructor_queue_context(
        get_school_student_enrollments(school).filter(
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

    return queryset


def order_school_student_enrollments(queryset, sort_by):
    if sort_by == "name-desc":
        return queryset.order_by(
            "-user__last_name",
            "-user__first_name",
            "-user__email",
            "-created_at",
        )
    if sort_by == "newest":
        return queryset.order_by("-created_at")
    if sort_by == "oldest":
        return queryset.order_by("created_at")
    if sort_by == "next-lesson":
        return queryset.order_by("next_lesson_at", "user__last_name", "user__first_name")
    if sort_by == "practice-desc":
        return queryset.order_by("-practice_done", "user__last_name", "user__first_name")
    return queryset.order_by("user__last_name", "user__first_name", "user__email")
