from django.http import Http404
from django.shortcuts import get_object_or_404

from ..models import (
    InstructorAvailabilitySlot,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..permissions import has_school_permission
from ..presenters.availability import build_date_exceptions, build_weekly_availability
from ..presenters.users import get_user_display_name
from .object_scope import instructor_within_branch_scope
from .staff import apply_staff_scope


def get_availability_slots(school, instructor):
    return InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=instructor,
    ).order_by("date", "weekday", "starts_at")


def build_instructor_availability_profile(instructor):
    slots = list(get_availability_slots(instructor.school, instructor))
    return {
        "uuid": instructor.user.uuid,
        "name": get_user_display_name(instructor.user),
        "email": instructor.user.email,
        "categories": instructor.categories,
        "weeklyAvailability": build_weekly_availability(slots),
        "dateExceptions": build_date_exceptions(slots),
    }


def build_school_availability_payload(membership):
    """The school's opening hours plus every instructor this membership reaches.

    Takes a membership rather than a school because the instructor list is a
    staff list: names, and when each of them works. It goes through the same
    narrowing as the roster, so a branch office plans with its own team rather
    than reading the whole company's week.
    """
    school_slots = list(get_availability_slots(membership.school, None))
    instructors = (
        apply_staff_scope(
            SchoolStaffMembership.objects.filter(
                school=membership.school,
                status=SchoolStaffMembershipStatus.ACTIVE,
            ),
            membership,
        )
        .select_related("user")
        .order_by("user__last_name", "user__first_name", "user__email")
    )
    return {
        "schoolAvailability": build_weekly_availability(school_slots),
        "schoolDateExceptions": build_date_exceptions(school_slots),
        "instructors": [
            build_instructor_availability_profile(instructor)
            for instructor in instructors
            if has_school_permission(instructor, "canTeachLessons")
        ],
    }


def get_school_instructor_or_404(school, instructor_uuid):
    """An active membership of ``school`` by the user's uuid, reach unchecked.

    The tenant half only. A caller that shows the row or acts on it goes through
    ``get_instructor_availability_profile`` below; this one exists for the route
    that has to answer a permission question before the scope one.
    """
    return get_object_or_404(
        SchoolStaffMembership.objects.select_related("user"),
        school=school,
        user__uuid=instructor_uuid,
        status=SchoolStaffMembershipStatus.ACTIVE,
    )


def get_instructor_availability_profile(membership, instructor_uuid):
    """One instructor's membership, inside the caller's reach, or 404.

    Working hours are a staff record, so they follow the boundary the calendar
    already draws with ``instructor_within_branch_scope``: an instructor reads
    their own, a branch office its branch's, the whole school only a school-wide
    member. A colleague's row is not found rather than refused, because the
    request must not confirm it exists. Until this took the membership, the
    school alone decided, and any instructor could read any colleague's week.
    """
    instructor = get_school_instructor_or_404(membership.school, instructor_uuid)
    if not instructor_within_branch_scope(membership, instructor):
        raise Http404
    return instructor
