from datetime import date

import pytest
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.utils import timezone

from apps.common.demo_seed.schools import create_demo_school_data
from apps.schools.models import (
    CourseEnrollment,
    CoursePayment,
    DrivingLesson,
    DrivingSchool,
    InstructorAvailabilitySlot,
    SchoolAnnouncement,
    SchoolStaffJoinRequest,
    SchoolStaffMembership,
)

pytestmark = pytest.mark.django_db

DEMO_MANAGED_SCHOOL_NAME = "AUTOWERA"
DEPRECATED_SCHOOL_NAMES = [
    "OSK AutoStart",
    "OSK AutoStart Warszawa",
    "Ośrodek Szkolenia Kierowców V-Max",
]


def create_user(email: str, first_name: str, last_name: str):
    return get_user_model().objects.create_user(
        email=email,
        password="StrongPass123!",
        first_name=first_name,
        last_name=last_name,
        birth_date=date(1997, 1, 1),
        phone="+48 500 100 200",
    )


def create_users():
    return {
        "student": create_user("student@drively.local", "Jan", "Testowy"),
        "fresh": create_user("fresh@drively.local", "Anna", "Nowa"),
        "perfect": create_user("perfect@drively.local", "Piotr", "Bezbladny"),
        "manager": create_user("manager@drively.local", "Marta", "Manager"),
        "instructor": create_user("instructor@drively.local", "Adam", "Instruktor"),
        "support": create_user("office@drively.local", "Olga", "Biuro"),
        "candidate": create_user("candidate@drively.local", "Kamil", "Kandydat"),
    }


def seed_demo_schools(users, now):
    call_command("seed_school_course_offers", reset=True)
    create_demo_school_data(
        student=users["student"],
        fresh=users["fresh"],
        perfect=users["perfect"],
        manager=users["manager"],
        instructor=users["instructor"],
        support=users["support"],
        candidate=users["candidate"],
        now=now,
    )


def get_managed_school():
    return DrivingSchool.objects.get(name=DEMO_MANAGED_SCHOOL_NAME)


def assert_deprecated_schools_are_absent():
    assert not DrivingSchool.objects.filter(name__in=DEPRECATED_SCHOOL_NAMES).exists()


def test_demo_school_data_assigns_student_to_one_real_school():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)

    school = get_managed_school()
    assert_deprecated_schools_are_absent()

    student_memberships = SchoolStaffMembership.objects.filter(
        user=users["student"],
        is_active=True,
    )
    assert student_memberships.count() == 1
    student_membership = student_memberships.get()
    assert student_membership.school == school
    assert student_membership.position == "Manager szkoły"
    assert student_membership.permissions["canManageStaff"] is True
    assert student_membership.permissions["canManageFinances"] is True

    assert SchoolStaffMembership.objects.filter(school=school, is_active=True).count() == 4
    assert CourseEnrollment.objects.filter(school=school).count() == 4
    assert CourseEnrollment.objects.filter(school=school, status="ACTIVE").count() == 3
    assert CoursePayment.objects.filter(enrollment__school=school).count() == 4
    assert SchoolAnnouncement.objects.filter(school=school).count() == 2
    assert DrivingLesson.objects.filter(school=school).count() == 8
    assert SchoolStaffJoinRequest.objects.filter(school=school).count() == 2

    assert InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor__isnull=True,
        weekday__isnull=False,
    ).count() >= 10
    assert InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor__isnull=False,
    ).exists()

    assert school.rating == 0
    assert school.review_count == 0
    assert school.pass_rate == 0


def test_demo_school_data_is_idempotent_for_real_managed_school_records():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)
    school = get_managed_school()
    first_counts = {
        "memberships": SchoolStaffMembership.objects.filter(school=school).count(),
        "enrollments": CourseEnrollment.objects.filter(school=school).count(),
        "payments": CoursePayment.objects.filter(enrollment__school=school).count(),
        "announcements": SchoolAnnouncement.objects.filter(school=school).count(),
        "availability": InstructorAvailabilitySlot.objects.filter(school=school).count(),
        "lessons": DrivingLesson.objects.filter(school=school).count(),
        "join_requests": SchoolStaffJoinRequest.objects.filter(school=school).count(),
    }

    create_demo_school_data(
        student=users["student"],
        fresh=users["fresh"],
        perfect=users["perfect"],
        manager=users["manager"],
        instructor=users["instructor"],
        support=users["support"],
        candidate=users["candidate"],
        now=now,
    )

    assert (
        SchoolStaffMembership.objects.filter(school=school).count()
        == first_counts["memberships"]
    )
    assert CourseEnrollment.objects.filter(school=school).count() == first_counts["enrollments"]
    assert (
        CoursePayment.objects.filter(enrollment__school=school).count()
        == first_counts["payments"]
    )
    assert SchoolAnnouncement.objects.filter(school=school).count() == first_counts["announcements"]
    assert (
        InstructorAvailabilitySlot.objects.filter(school=school).count()
        == first_counts["availability"]
    )
    assert DrivingLesson.objects.filter(school=school).count() == first_counts["lessons"]
    assert (
        SchoolStaffJoinRequest.objects.filter(school=school).count()
        == first_counts["join_requests"]
    )
    assert_deprecated_schools_are_absent()
