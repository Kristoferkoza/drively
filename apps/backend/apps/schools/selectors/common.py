from datetime import date
from uuid import UUID

from apps.common.db_scope import scope_bootstrap
from apps.users.models import UserNotificationPreferences

from ..models import (
    DrivingSchool,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from .staff_counts import with_active_students_count


def build_school_lookup(school_ref, field_prefix=""):
    """Match a URL segment against the school uuid or slug (L26-STD-03).

    Web routes carry ``DrivingSchool.slug`` so the address bar stays readable;
    mobile keeps sending the uuid it already stores. Both name the same school,
    so the segment is resolved by shape rather than by a second set of routes.
    """

    try:
        return {f"{field_prefix}uuid": UUID(str(school_ref))}
    except (TypeError, ValueError):
        return {f"{field_prefix}slug": school_ref}


def get_school_id_for_reference(school_ref):
    """Return the school's primary key for a uuid or slug segment, or ``None``.

    Anything that keys per-school state off the URL has to collapse both
    spellings onto one school first, or the second spelling silently opens a
    second bucket.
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

    Only the two bootstrap entry points below build on this, and both consume it
    inside ``scope_bootstrap()``: the school scope does not exist yet at this
    point, so the policy on ``schools_schoolstaffmembership`` would answer with
    nothing (L26-SEC-09).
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

    A list rather than a queryset on purpose: the read runs outside the policies
    and a queryset handed back lazily would be evaluated by the caller, one line
    later, back inside the restricted role - which is where it returns nothing.
    """
    with scope_bootstrap():
        return list(active_staff_membership_queryset(user))


def get_pending_join_requests(user):
    """This person's own join requests still waiting on a school (QA-WEB-042).

    ``SchoolStaffJoinRequest`` carries no row level security policy (unlike
    ``SchoolStaffMembership``), so unlike ``get_active_staff_memberships``
    above, this read needs no ``scope_bootstrap()``: filtering by ``user``
    alone is already exact.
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
