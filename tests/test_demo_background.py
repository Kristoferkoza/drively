import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.common.demo_seed.background.availability import create_background_availability
from apps.common.demo_seed.background.constants import (
    BACKGROUND_FLEET,
    BACKGROUND_INSTRUCTOR_COUNT,
    BACKGROUND_STUDENT_COUNT,
)
from apps.common.demo_seed.background.fleet import create_background_fleet
from apps.common.demo_seed.background.people import create_background_people
from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseEnrollment,
    DrivingSchool,
    InstructorAvailabilitySlot,
    SchoolCourseOffer,
    SchoolStaffMembership,
    SchoolVehicle,
    SchoolVehicleStatus,
)

pytestmark = pytest.mark.django_db

MANAGED_SCHOOL = ("AUTOWERA", "Warszawa")


def _managed_school():
    return DrivingSchool.objects.get(name=MANAGED_SCHOOL[0], city=MANAGED_SCHOOL[1])


def _b_offer(school):
    return (
        SchoolCourseOffer.objects.filter(
            school=school,
            category__code="B",
            is_active=True,
            accepts_enrollments=True,
        )
        .order_by("base_price", "name")
        .first()
    )


def test_create_background_fleet_adds_active_b_vehicles():
    call_command("seed_school_course_offers", reset=True)
    school = _managed_school()
    now = timezone.now()

    vehicles = create_background_fleet(school=school, now=now)

    assert len(vehicles) == len(BACKGROUND_FLEET)
    category_b = LicenseCategory.objects.get(code="B")
    for vehicle in vehicles:
        assert vehicle.school == school
        assert vehicle.license_category == category_b
        assert vehicle.status == SchoolVehicleStatus.ACTIVE
        assert vehicle.is_active is True
    assert SchoolVehicle.objects.filter(
        school=school,
        registration_number="WAB 0008",
    ).exists()


def test_create_background_fleet_is_idempotent():
    call_command("seed_school_course_offers", reset=True)
    school = _managed_school()
    now = timezone.now()

    create_background_fleet(school=school, now=now)
    first = SchoolVehicle.objects.filter(school=school).count()
    create_background_fleet(school=school, now=now)
    second = SchoolVehicle.objects.filter(school=school).count()

    assert first == second


def test_create_background_people_builds_instructors_and_students():
    call_command("seed_school_course_offers", reset=True)
    school = _managed_school()
    now = timezone.now()

    instructors = create_background_people(school=school, offer=_b_offer(school), now=now)

    assert len(instructors) == BACKGROUND_INSTRUCTOR_COUNT
    total_students = sum(len(instr.roster) for instr in instructors)
    assert total_students == BACKGROUND_STUDENT_COUNT

    for instr in instructors:
        assert instr.membership.school == school
        assert instr.membership.is_active is True
        assert instr.membership.categories == ["B"]
        assert not instr.membership.user.has_usable_password()
        for student in instr.roster:
            assert student.enrollment.assigned_instructor == instr.membership
            assert student.enrollment.category == "B"
            assert not student.enrollment.user.has_usable_password()


def test_create_background_people_is_idempotent():
    call_command("seed_school_course_offers", reset=True)
    school = _managed_school()
    now = timezone.now()

    create_background_people(school=school, offer=_b_offer(school), now=now)
    first_members = SchoolStaffMembership.objects.filter(school=school).count()
    first_enrollments = CourseEnrollment.objects.filter(school=school).count()

    create_background_people(school=school, offer=_b_offer(school), now=now)
    assert SchoolStaffMembership.objects.filter(school=school).count() == first_members
    assert CourseEnrollment.objects.filter(school=school).count() == first_enrollments


def test_create_background_availability_creates_weekly_slots():
    call_command("seed_school_course_offers", reset=True)
    school = _managed_school()
    now = timezone.now()
    instructors = create_background_people(school=school, offer=_b_offer(school), now=now)

    create_background_availability(school=school, background_instructors=instructors)

    for instr in instructors:
        weekday_count = len(instr.weekly_pattern)
        assert (
            InstructorAvailabilitySlot.objects.filter(
                school=school,
                instructor=instr.membership,
                weekday__isnull=False,
            ).count()
            >= weekday_count
        )


def test_create_background_availability_is_idempotent():
    call_command("seed_school_course_offers", reset=True)
    school = _managed_school()
    now = timezone.now()
    instructors = create_background_people(school=school, offer=_b_offer(school), now=now)

    create_background_availability(school=school, background_instructors=instructors)
    memberships = [instr.membership for instr in instructors]
    first = InstructorAvailabilitySlot.objects.filter(instructor__in=memberships).count()
    create_background_availability(school=school, background_instructors=instructors)
    second = InstructorAvailabilitySlot.objects.filter(instructor__in=memberships).count()

    assert first == second
