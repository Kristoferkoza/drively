from datetime import date

import pytest
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.utils import timezone

from apps.common.demo_seed.constants import (
    ADMIN_USER_EMAIL,
    CANDIDATE_USER_EMAIL,
    DEMO_EMAILS,
    DEPRECATED_DEMO_EMAILS,
    DEMO_PASSWORD,
    DEMO_USER_EMAIL,
    ENROLLED_USER_EMAIL,
    INSTRUCTOR_USER_EMAIL,
    MANAGER_USER_EMAIL,
    NEW_USER_EMAIL,
    PASSED_USER_EMAIL,
    PAYMENTS_STAFF_USER_EMAIL,
    SUPPORT_USER_EMAIL,
    THEORY_HEAVY_USER_EMAIL,
)
from apps.common.demo_seed.schools import create_demo_school_data
from apps.common.demo_seed.users import create_demo_users, reset_demo_users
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
        "student": create_user(DEMO_USER_EMAIL, "Jan", "Testowy"),
        "enrolled": create_user(ENROLLED_USER_EMAIL, "Anna", "Zapisana"),
        "passed": create_user(PASSED_USER_EMAIL, "Piotr", "Zdany"),
        "manager": create_user(MANAGER_USER_EMAIL, "Marta", "Manager"),
        "instructor": create_user(INSTRUCTOR_USER_EMAIL, "Adam", "Instruktor"),
        "support": create_user(SUPPORT_USER_EMAIL, "Olga", "Biuro"),
        "candidate": create_user(CANDIDATE_USER_EMAIL, "Kamil", "Kandydat"),
    }


def seed_demo_schools(users, now):
    call_command("seed_school_course_offers", reset=True)
    create_demo_school_data(
        student=users["student"],
        enrolled=users["enrolled"],
        passed=users["passed"],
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


def test_create_demo_users_builds_named_personas_on_drively_domain():
    legacy_user = create_user("student@drively.local", "Legacy", "Demo")
    users = create_demo_users()

    assert set(users) == {
        "new",
        "student",
        "theory_heavy",
        "enrolled",
        "paperwork",
        "exam_ready",
        "failed_exam",
        "passed",
        "owner",
        "manager",
        "instructor",
        "instructor_two_schools",
        "support",
        "payments_staff",
        "candidate",
    }
    demo_user_emails = set(DEMO_EMAILS) - {ADMIN_USER_EMAIL}

    assert get_user_model().objects.filter(email__in=demo_user_emails).count() == len(
        demo_user_emails
    )
    assert users["new"].email == NEW_USER_EMAIL
    assert users["new"].has_usable_password()
    assert users["new"].check_password(DEMO_PASSWORD)
    assert users["student"].email == DEMO_USER_EMAIL
    assert users["theory_heavy"].email == THEORY_HEAVY_USER_EMAIL
    assert users["payments_staff"].email == PAYMENTS_STAFF_USER_EMAIL
    assert users["payments_staff"].is_staff is True
    assert users["support"].is_staff is False
    assert all(user.email.endswith("@drively.com") for user in users.values())

    assert get_user_model().objects.filter(pk=legacy_user.pk).exists()

    reset_demo_users()

    assert not get_user_model().objects.filter(email__in=DEMO_EMAILS).exists()
    assert not get_user_model().objects.filter(
        email__in=DEPRECATED_DEMO_EMAILS,
    ).exists()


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
        enrolled=users["enrolled"],
        passed=users["passed"],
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
