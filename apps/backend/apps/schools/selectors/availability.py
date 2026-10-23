from collections import defaultdict

from django.http import Http404
from django.shortcuts import get_object_or_404

from ..models import (
    InstructorAvailabilitySlot,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..presenters.availability import build_date_exceptions, build_weekly_availability
from ..presenters.users import get_user_display_name
from .object_scope import instructor_within_branch_scope
from .staff import apply_staff_scope, get_school_teaching_instructors


def get_availability_slots(school, instructor):
    return InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=instructor,
    ).order_by("date", "weekday", "starts_at")


def build_instructor_availability_profile(instructor):
    return _availability_profile(
        instructor, list(get_availability_slots(instructor.school, instructor))
    )


def _availability_profile(instructor, slots):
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

    A membership rather than a school, because the instructor list is a staff list and follows the roster's narrowing.
    """
    school_slots = list(get_availability_slots(membership.school, None))
    instructors = list(
        apply_staff_scope(get_school_teaching_instructors(membership.school), membership)
    )
    # Every instructor's hours in one query, not one per row of the roster.
    slots_by_instructor = defaultdict(list)
    for slot in InstructorAvailabilitySlot.objects.filter(
        school=membership.school, instructor__in=instructors
    ).order_by("date", "weekday", "starts_at"):
        slots_by_instructor[slot.instructor_id].append(slot)
    return {
        "schoolAvailability": build_weekly_availability(school_slots),
        "schoolDateExceptions": build_date_exceptions(school_slots),
        "instructors": [
            _availability_profile(instructor, slots_by_instructor[instructor.pk])
            for instructor in instructors
        ],
    }


def get_school_instructor_or_404(school, instructor_uuid):
    """An active membership of ``school`` by the user's uuid, reach unchecked.

    The tenant half only, for the route that has to answer a permission question before the scope one.
    """
    return get_object_or_404(
        SchoolStaffMembership.objects.select_related("user"),
        school=school,
        user__uuid=instructor_uuid,
        status=SchoolStaffMembershipStatus.ACTIVE,
    )


def get_instructor_availability_profile(membership, instructor_uuid):
    """One instructor's membership, inside the caller's reach, or 404.

    Working hours are a staff record, so they follow the calendar's boundary, and a colleague's row is not found rather than refused: the request must not confirm it exists.
    """
    instructor = get_school_instructor_or_404(membership.school, instructor_uuid)
    if not instructor_within_branch_scope(membership, instructor):
        raise Http404
    return instructor
