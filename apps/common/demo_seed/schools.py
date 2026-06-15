from datetime import timedelta

from django.core.management.base import CommandError

from apps.schools.models import (
    DrivingSchool,
    SchoolCourseOffer,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)

from .announcements import create_demo_announcements
from .availability import create_demo_availability
from .documents import create_demo_readiness
from .enrollments import create_demo_enrollments
from .lessons import create_demo_lessons
from .notifications import create_demo_notifications
from .payments import create_demo_payments

DEMO_MANAGED_SCHOOL_NAME = "AUTOWERA"
DEPRECATED_DEMO_SCHOOL_LOOKUPS = (
    {"name": "OSK AutoStart", "city": "Kraków"},
    {"name": "OSK AutoStart Warszawa", "city": "Warszawa"},
    {"name": "Ośrodek Szkolenia Kierowców V-Max", "city": "Warszawa"},
)


def delete_deprecated_demo_schools() -> None:
    for lookup in DEPRECATED_DEMO_SCHOOL_LOOKUPS:
        DrivingSchool.objects.filter(**lookup).delete()


def get_demo_managed_school() -> DrivingSchool:
    try:
        return DrivingSchool.objects.get(name=DEMO_MANAGED_SCHOOL_NAME, city="Warszawa")
    except DrivingSchool.DoesNotExist as exc:
        raise CommandError(
            f"Demo school workflow requires {DEMO_MANAGED_SCHOOL_NAME} from the real "
            "Warsaw seed. Run seed_school_course_offers before seed_demo_data or omit "
            "--skip-offers."
        ) from exc


def get_demo_course_offer(*, school: DrivingSchool, category: str) -> SchoolCourseOffer:
    offer = (
        SchoolCourseOffer.objects.filter(
            school=school,
            category__code=category,
            is_active=True,
            accepts_enrollments=True,
        )
        .order_by("base_price", "name")
        .first()
    )
    if offer is None:
        raise CommandError(
            f"Demo school workflow requires an active {category} offer for {school.name}."
        )
    return offer


def get_demo_course_offers(*, school: DrivingSchool) -> dict[str, SchoolCourseOffer]:
    return {
        "a": get_demo_course_offer(school=school, category="A"),
        "b": get_demo_course_offer(school=school, category="B"),
    }


def create_demo_school_data(
    *,
    student,
    enrolled,
    passed,
    manager,
    instructor,
    support,
    candidate,
    now,
):
    delete_deprecated_demo_schools()

    school = get_demo_managed_school()
    offers = get_demo_course_offers(school=school)

    enrollments = create_demo_enrollments(
        student=student,
        enrolled=enrolled,
        passed=passed,
        school=school,
        offers=offers,
        now=now,
    )
    student_b_enrollment = enrollments["student_b"]
    student_a_enrollment = enrollments["student_a"]
    enrolled_b_enrollment = enrollments["enrolled_b"]
    passed_b_enrollment = enrollments["passed_b"]

    memberships = create_demo_staff_memberships(
        student=student,
        manager=manager,
        instructor=instructor,
        support=support,
        school=school,
        now=now,
    )

    create_demo_announcements(
        school=school,
        author=manager,
        now=now,
    )
    create_demo_join_requests(
        candidate=candidate,
        passed=passed,
        school=school,
    )
    create_demo_payments(
        enrollments=[
            student_b_enrollment,
            student_a_enrollment,
            enrolled_b_enrollment,
            passed_b_enrollment,
        ],
        now=now,
    )
    create_demo_readiness(
        student_b_enrollment=student_b_enrollment,
        student_a_enrollment=student_a_enrollment,
        enrolled_b_enrollment=enrolled_b_enrollment,
        passed_b_enrollment=passed_b_enrollment,
        manager=manager,
        now=now,
    )
    create_demo_availability(
        school=school,
        memberships=memberships,
        now=now,
    )

    create_demo_lessons(
        student_b_enrollment=student_b_enrollment,
        student_a_enrollment=student_a_enrollment,
        enrolled_b_enrollment=enrolled_b_enrollment,
        passed_b_enrollment=passed_b_enrollment,
        student_membership=memberships["student"],
        manager_membership=memberships["manager"],
        instructor_membership=memberships["instructor"],
        now=now,
    )
    create_demo_notifications(
        student=student,
        enrolled=enrolled,
        passed=passed,
        manager=manager,
        instructor=instructor,
        support=support,
        candidate=candidate,
        school=school,
        now=now,
    )


def create_demo_staff_memberships(*, student, manager, instructor, support, school, now):
    office_permissions = {
        **EMPTY_WORK_PERMISSIONS,
        "canViewLessons": True,
        "canViewStudents": True,
        "canViewStaff": True,
        "canViewPricing": True,
        "canViewSchoolSettings": True,
    }

    memberships = {}
    memberships["student"], _ = SchoolStaffMembership.objects.update_or_create(
        user=student,
        school=school,
        defaults={
            "position": "Manager szkoły",
            "categories": ["A", "B", "B+E"],
            "permissions": MANAGER_WORK_PERMISSIONS,
            "active_students_count": 37,
            "next_lesson_at": now + timedelta(hours=6),
            "is_active": True,
        },
    )
    memberships["manager"], _ = SchoolStaffMembership.objects.update_or_create(
        user=manager,
        school=school,
        defaults={
            "position": "Kierownik szkoły",
            "categories": ["A", "B", "B+E"],
            "permissions": MANAGER_WORK_PERMISSIONS,
            "active_students_count": 42,
            "next_lesson_at": now + timedelta(days=2, hours=5),
            "is_active": True,
        },
    )
    memberships["instructor"], _ = SchoolStaffMembership.objects.update_or_create(
        user=instructor,
        school=school,
        defaults={
            "position": "Instruktor",
            "categories": ["B"],
            "permissions": INSTRUCTOR_WORK_PERMISSIONS,
            "active_students_count": 18,
            "next_lesson_at": now + timedelta(days=1, hours=4),
            "is_active": True,
        },
    )
    memberships["support"], _ = SchoolStaffMembership.objects.update_or_create(
        user=support,
        school=school,
        defaults={
            "position": "Biuro obsługi kursanta",
            "categories": [],
            "permissions": office_permissions,
            "active_students_count": 0,
            "next_lesson_at": None,
            "is_active": True,
        },
    )
    return memberships


def create_demo_join_requests(*, candidate, passed, school):
    for user in (candidate, passed):
        SchoolStaffJoinRequest.objects.update_or_create(
            user=user,
            school=school,
            status=SchoolStaffJoinRequestStatus.PENDING,
            defaults={
                "reviewed_by": None,
                "responded_at": None,
            },
        )
