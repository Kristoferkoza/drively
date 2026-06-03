from datetime import timedelta

from apps.schools.constants import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.models import (
    DrivingSchool,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
)

from .announcements import create_demo_announcements
from .documents import create_demo_readiness
from .enrollments import create_demo_enrollments
from .lessons import create_demo_lessons
from .notifications import create_demo_notifications
from .offers import create_demo_course_offers
from .payments import create_demo_payments


DEPRECATED_DEMO_SCHOOL_LOOKUPS = (
    {"name": "OSK AutoStart", "city": "Kraków"},
)


def delete_deprecated_demo_schools() -> None:
    for lookup in DEPRECATED_DEMO_SCHOOL_LOOKUPS:
        DrivingSchool.objects.filter(**lookup).delete()


def create_demo_school_data(
    *,
    student,
    fresh,
    perfect,
    manager,
    instructor,
    support,
    candidate,
    now,
):
    delete_deprecated_demo_schools()

    auto_start, _ = DrivingSchool.objects.update_or_create(
        name="OSK AutoStart Warszawa",
        city="Warszawa",
        defaults={
            "street": "ul. Grójecka 12",
            "postal_code": "02-301",
            "latitude": "52.214600",
            "longitude": "20.979700",
            "phone": "+48 22 345 67 89",
            "email": "kontakt@osk-autostart-warszawa.pl",
            "description": "Warszawska demo szkoła do testowania panelu pracy szkoły.",
            "opening_hours": "Pon.-Pt. 8:00-18:00, Sob. 9:00-13:00",
            "rating": "4.82",
            "review_count": 48,
            "pass_rate": 76,
            "is_registry_verified": True,
            "registry_verified_at": now,
            "is_active": True,
        },
    )
    v_max, _ = DrivingSchool.objects.update_or_create(
        name="Ośrodek Szkolenia Kierowców V-Max",
        city="Warszawa",
        defaults={
            "street": "ul. Marszałkowska 87",
            "postal_code": "00-683",
            "latitude": "52.229700",
            "longitude": "21.013200",
            "phone": "+48 22 456 78 90",
            "email": "biuro@osk-vmax.pl",
            "description": "Demo szkoła z pełnymi uprawnieniami managera.",
            "opening_hours": "Pon.-Pt. 7:00-20:00",
            "rating": "4.74",
            "review_count": 92,
            "pass_rate": 81,
            "is_registry_verified": True,
            "registry_verified_at": now,
            "is_active": True,
        },
    )

    offers = create_demo_course_offers(auto_start=auto_start, v_max=v_max)

    enrollments = create_demo_enrollments(
        student=student,
        fresh=fresh,
        perfect=perfect,
        auto_start=auto_start,
        v_max=v_max,
        offers=offers,
        now=now,
    )
    student_auto_enrollment = enrollments["student_auto"]
    student_vmax_enrollment = enrollments["student_vmax"]
    fresh_auto_enrollment = enrollments["fresh_auto"]
    perfect_vmax_enrollment = enrollments["perfect_vmax"]

    memberships = create_demo_staff_memberships(
        student=student,
        manager=manager,
        instructor=instructor,
        support=support,
        auto_start=auto_start,
        v_max=v_max,
        now=now,
    )

    create_demo_announcements(
        auto_start=auto_start,
        v_max=v_max,
        author=manager,
        now=now,
    )
    create_demo_join_requests(
        candidate=candidate,
        perfect=perfect,
        auto_start=auto_start,
        v_max=v_max,
    )
    create_demo_payments(
        enrollments=[
            student_auto_enrollment,
            student_vmax_enrollment,
            fresh_auto_enrollment,
            perfect_vmax_enrollment,
        ],
        now=now,
    )
    create_demo_readiness(
        student_auto_enrollment=student_auto_enrollment,
        student_vmax_enrollment=student_vmax_enrollment,
        fresh_auto_enrollment=fresh_auto_enrollment,
        perfect_vmax_enrollment=perfect_vmax_enrollment,
        manager=manager,
        now=now,
    )

    create_demo_lessons(
        student_auto_enrollment=student_auto_enrollment,
        student_vmax_enrollment=student_vmax_enrollment,
        fresh_auto_enrollment=fresh_auto_enrollment,
        perfect_vmax_enrollment=perfect_vmax_enrollment,
        student_auto_membership=memberships["student_auto"],
        student_vmax_membership=memberships["student_vmax"],
        manager_vmax_membership=memberships["manager_vmax"],
        instructor_auto_membership=memberships["instructor_auto"],
        now=now,
    )
    create_demo_notifications(
        student=student,
        fresh=fresh,
        perfect=perfect,
        manager=manager,
        instructor=instructor,
        support=support,
        candidate=candidate,
        auto_start=auto_start,
        v_max=v_max,
        now=now,
    )


def create_demo_staff_memberships(*, student, manager, instructor, support, auto_start, v_max, now):
    office_permissions = {
        **EMPTY_WORK_PERMISSIONS,
        "canViewLessons": True,
        "canViewStudents": True,
        "canViewStaff": True,
        "canViewPricing": True,
        "canViewSchoolSettings": True,
    }

    memberships = {}
    memberships["student_auto"], _ = SchoolStaffMembership.objects.update_or_create(
        user=student,
        school=auto_start,
        defaults={
            "position": "Instruktor",
            "categories": ["B"],
            "permissions": INSTRUCTOR_WORK_PERMISSIONS,
            "active_students_count": 14,
            "next_lesson_at": now + timedelta(days=1, hours=4),
            "is_active": True,
        },
    )
    memberships["student_vmax"], _ = SchoolStaffMembership.objects.update_or_create(
        user=student,
        school=v_max,
        defaults={
            "position": "Manager",
            "categories": ["A", "B", "C"],
            "permissions": MANAGER_WORK_PERMISSIONS,
            "active_students_count": 37,
            "next_lesson_at": now + timedelta(hours=6),
            "is_active": True,
        },
    )
    memberships["manager_vmax"], _ = SchoolStaffMembership.objects.update_or_create(
        user=manager,
        school=v_max,
        defaults={
            "position": "Kierownik szkoły",
            "categories": ["A", "B", "C"],
            "permissions": MANAGER_WORK_PERMISSIONS,
            "active_students_count": 42,
            "next_lesson_at": now + timedelta(days=2, hours=5),
            "is_active": True,
        },
    )
    memberships["manager_auto"], _ = SchoolStaffMembership.objects.update_or_create(
        user=manager,
        school=auto_start,
        defaults={
            "position": "Manager oddziału",
            "categories": ["B"],
            "permissions": MANAGER_WORK_PERMISSIONS,
            "active_students_count": 24,
            "next_lesson_at": now + timedelta(days=1, hours=2),
            "is_active": True,
        },
    )
    memberships["instructor_auto"], _ = SchoolStaffMembership.objects.update_or_create(
        user=instructor,
        school=auto_start,
        defaults={
            "position": "Instruktor",
            "categories": ["B"],
            "permissions": INSTRUCTOR_WORK_PERMISSIONS,
            "active_students_count": 18,
            "next_lesson_at": now + timedelta(days=1, hours=4),
            "is_active": True,
        },
    )
    memberships["support_auto"], _ = SchoolStaffMembership.objects.update_or_create(
        user=support,
        school=auto_start,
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


def create_demo_join_requests(*, candidate, perfect, auto_start, v_max):
    for user, school in [(candidate, auto_start), (perfect, auto_start), (candidate, v_max)]:
        SchoolStaffJoinRequest.objects.update_or_create(
            user=user,
            school=school,
            status=SchoolStaffJoinRequestStatus.PENDING,
            defaults={
                "reviewed_by": None,
                "responded_at": None,
            },
        )
