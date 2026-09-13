from datetime import date
from uuid import UUID

from apps.common.db_scope import scope_bootstrap
from apps.theory.models import ExamSession, TheoryPracticeAnswer
from apps.users.models import UserNotification, UserNotificationPreferences

from ..models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    DrivingSchool,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from .staff_counts import with_active_students_count


def build_school_lookup(school_ref, field_prefix=""):
    """Match a URL segment against the school uuid or slug.

    Web carries the slug and mobile the uuid, so the segment is resolved by shape rather than by a second set of routes.
    """

    try:
        return {f"{field_prefix}uuid": UUID(str(school_ref))}
    except (TypeError, ValueError):
        return {f"{field_prefix}slug": school_ref}


def get_school_id_for_reference(school_ref):
    """Return the school's primary key for a uuid or slug segment, or ``None``.

    Anything keying per-school state off the URL collapses both spellings first, or the second one opens a second bucket.
    """

    return (
        DrivingSchool.objects.filter(**build_school_lookup(school_ref))
        .values_list("pk", flat=True)
        .first()
    )


def get_user_learning_hidden(user) -> bool:
    preferences = UserNotificationPreferences.objects.filter(user=user).first()
    if preferences is None:
        return False  # default: learning section visible
    return not preferences.show_learning_section


def active_staff_membership_queryset(user):
    """The caller's own active memberships, unevaluated.

    Both callers consume it inside ``scope_bootstrap()``, because the school scope does not exist yet and the row level policy would answer with nothing.
    """
    return (
        with_active_students_count(
            SchoolStaffMembership.objects.filter(
                user=user,
                status=SchoolStaffMembershipStatus.ACTIVE,
                school__is_active=True,
            )
        )
        .select_related("school")
        .order_by("school__name", "school__city")
    )


def get_active_staff_memberships(user):
    """Every school this person works for, as a list.

    A list rather than a queryset, because a lazy one would be evaluated by the caller back inside the restricted role, where it returns nothing.
    """
    with scope_bootstrap():
        return list(active_staff_membership_queryset(user))


def get_pending_join_requests(user):
    """This person's own join requests still waiting on a school.

    ``SchoolStaffJoinRequest`` carries no row level policy, so filtering by ``user`` is already exact and no ``scope_bootstrap()`` is needed.
    """
    return list(
        SchoolStaffJoinRequest.objects.filter(
            user=user,
            status=SchoolStaffJoinRequestStatus.PENDING,
        )
        .select_related("school")
        .order_by("-requested_at")
    )


def parse_date_query_param(request, name):
    value = request.query_params.get(name)
    if not value:
        return None
    try:
        return date.fromisoformat(value)
    except ValueError:
        return None


def has_learner_enrollments(user) -> bool:
    """Whether this person is learning anywhere right now.

    A suspended course still counts: the home screen asks whether to show the learner side at all, and somebody mid-break has not stopped being a learner.
    """

    return CourseEnrollment.objects.filter(
        user=user,
        status__in=[CourseEnrollmentStatus.ACTIVE, CourseEnrollmentStatus.SUSPENDED],
    ).exists()


def has_theory_activity(user) -> bool:
    """Whether this person ever opened theory, in practice or in a mock exam.

    Asked so the home screen can leave the block out rather than show a progress card reading zero.
    """

    return (
        TheoryPracticeAnswer.objects.filter(user=user).exists()
        or ExamSession.objects.filter(user=user).exists()
    )


def count_unread_notifications(user) -> int:
    """How many notifications this person has not opened yet."""

    return UserNotification.objects.filter(user=user, read_at__isnull=True).count()


def get_findable_schools():
    """The schools a visitor may reach.

    A school nobody can find is a school nobody can write to either, so the same filter serves the public profile and the contact form behind it.
    """

    return DrivingSchool.objects.filter(is_active=True)


def get_internal_schools():
    """Every school on the platform, as the internal panel reads them.

    Across tenants on purpose: the reader is Drively staff with no membership anywhere, and a school filter here would empty the screen.
    """

    return DrivingSchool.objects.all()
