from datetime import date, datetime, time, timedelta

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.constants import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from apps.schools.models import (
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CoursePayment,
    CourseRequirementStatus,
    DrivingLesson,
    DrivingLessonStatus,
    DrivingSchool,
    InstructorAvailabilitySlot,
    SchoolAnnouncement,
    SchoolCourseOffer,
    SchoolReview,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembership,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from apps.users.models import (
    UserNotification,
    UserNotificationPreferences,
    UserNotificationType,
)

pytestmark = pytest.mark.django_db


def create_user(email="driver@example.com", **extra_fields):
    return get_user_model().objects.create_user(
        email=email,
        password="StrongPass123!",
        email_verified_at=timezone.now(),
        **extra_fields,
    )


def create_school(name="OSK AutoStart"):
    return DrivingSchool.objects.create(
        name=name,
        city="Kraków",
        street="ul. Karmelicka 12",
        postal_code="31-128",
        phone="+48 12 345 67 89",
        email="kontakt@example.com",
    )


def test_dashboard_nav_state_reflects_user_school_and_course_data():
    user = create_user()
    school = create_school()
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    CourseEnrollment.objects.create(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    UserNotificationPreferences.objects.create(
        user=user,
        show_learning_section=False,
    )
    UserNotification.objects.create(
        user=user,
        title="Nieprzeczytane powiadomienie",
        message="To powiadomienie powinno zwiększać licznik w nawigacji.",
    )
    UserNotification.objects.create(
        user=user,
        title="Przeczytane powiadomienie",
        message="To powiadomienie nie powinno zwiększać licznika.",
        read_at=timezone.now(),
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/dashboard/nav/")

    assert response.status_code == 200
    assert response.data["hideLearningSection"] is True
    assert response.data["hasEnrollments"] is True
    assert response.data["unreadNotificationsCount"] == 1
    assert response.data["schools"] == [
        {"uuid": str(school.uuid), "name": "OSK AutoStart"}
    ]


def test_user_connections_include_courses_and_staff_affiliations():
    user = create_user()
    school = create_school()
    next_lesson_at = timezone.now() + timedelta(days=1)
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
        active_students_count=12,
        next_lesson_at=next_lesson_at,
    )
    CourseEnrollment.objects.create(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        instructor_name="Adam Nowak",
        instructor_phone="+48 987 654 321",
        started_at=date(2026, 1, 10),
        last_lesson_at=timezone.now() - timedelta(days=1),
        next_lesson_at=next_lesson_at,
        theory_done=10,
        theory_required=30,
        first_aid_done=2,
        first_aid_required=6,
        practice_done=5,
        practice_required=30,
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/schools/connections/")

    assert response.status_code == 200
    assert len(response.data["studentCourses"]) == 1
    assert response.data["studentCourses"][0]["school"]["name"] == "OSK AutoStart"
    assert response.data["studentCourses"][0]["progress"]["practice"] == {
        "done": 5,
        "required": 30,
    }
    assert len(response.data["instructorAffiliations"]) == 1
    assert response.data["instructorAffiliations"][0]["name"] == "OSK AutoStart"
    assert "Prowadzenie zajęć" in response.data["instructorAffiliations"][0]["permissions"]

def test_my_courses_include_payment_status_and_next_lesson():
    user = create_user("my-courses@example.com")
    school = create_school("OSK Moje Kursy")
    category = get_category("B")
    enrollment = CourseEnrollment.objects.create(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        instructor_name="Adam Nowak",
        instructor_phone="+48 987 654 321",
        started_at=date(2026, 1, 10),
        theory_done=12,
        theory_required=30,
        practice_done=4,
        practice_required=30,
    )
    CoursePayment.objects.create(
        user=user,
        enrollment=enrollment,
        amount=320000,
        provider_reference="MOCK-MY-COURSES",
        status="SUCCEEDED",
        paid_at=timezone.now(),
    )
    lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=timezone.now() + timedelta(days=2),
        ends_at=timezone.now() + timedelta(days=2, minutes=90),
    )

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get("/api/v1/schools/my-courses/")

    assert response.status_code == 200
    assert len(response.data) == 1
    item = response.data[0]
    assert item["uuid"] == str(enrollment.uuid)
    assert item["school"] == {
        "uuid": str(school.uuid),
        "name": "OSK Moje Kursy",
        "city": "Kraków",
        "phone": "+48 12 345 67 89",
        "email": "kontakt@example.com",
    }
    assert item["payment"]["status"] == "SUCCEEDED"
    assert item["nextLesson"]["uuid"] == str(lesson.uuid)
    assert item["nextLesson"]["schoolName"] == "OSK Moje Kursy"


def test_my_course_detail_is_limited_to_current_user():
    owner = create_user("my-course-owner@example.com")
    other = create_user("my-course-other@example.com")
    school = create_school("OSK Szczegóły Kursu")
    enrollment = CourseEnrollment.objects.create(
        user=owner,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = APIClient()
    client.force_authenticate(user=other)

    forbidden_response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/")

    assert forbidden_response.status_code == 404

    client.force_authenticate(user=owner)
    response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/")

    assert response.status_code == 200
    assert response.data["uuid"] == str(enrollment.uuid)

def test_school_membership_detail_is_limited_to_current_user():
    owner = create_user("owner@example.com")
    other = create_user("other@example.com")
    school = create_school()
    SchoolStaffMembership.objects.create(
        user=owner,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=other)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/")

    assert response.status_code == 404

def test_school_dashboard_returns_card_data_for_manager():
    manager = create_user("dashboard-manager@example.com")
    student = create_user("dashboard-student@example.com")
    candidate = create_user("dashboard-candidate@example.com")
    school = create_school("OSK Dashboard")
    create_weekly_availability(school)
    category = get_category("B")
    membership = SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
        position="Manager",
    )
    CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        instructor_name="",
        started_at=timezone.localdate(),
        total_price=3200,
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        instructor_name="Adam Nowak",
        started_at=date(2026, 1, 10),
        total_price=3200,
    )
    CoursePayment.objects.create(
        user=student,
        enrollment=enrollment,
        amount=3200,
        provider_reference="MOCK-DASHBOARD",
        status="SUCCEEDED",
        paid_at=timezone.now(),
    )
    DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=membership,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=timezone.now() + timedelta(days=1),
        ends_at=timezone.now() + timedelta(days=1, minutes=90),
    )
    SchoolStaffJoinRequest.objects.create(user=candidate, school=school)
    SchoolReview.objects.create(
        school=school,
        author_name="Kursant",
        category=category,
        rating=5,
        date=timezone.localdate(),
        comment="Bardzo dobra szkoła jazdy.",
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")

    assert response.status_code == 200
    assert len(response.data["upcomingLessons"]) == 1
    assert response.data["students"] == {
        "activeStudents": 2,
        "newStudentsThisMonth": 1,
        "unassignedActiveStudents": 1,
    }
    assert response.data["staff"]["totalCount"] == 1
    assert response.data["staff"]["pendingCount"] == 1
    assert response.data["vehicles"] == {
        "allCount": 0,
        "availableCount": 0,
        "inServiceCount": 0,
        "retiredCount": 0,
    }
    assert response.data["reviews"]["reviewCount"] == 1
    assert response.data["finances"][timezone.localdate().month - 1]["revenue"] == 3200
    assert response.data["announcements"] == {"items": []}
    assert response.data["schoolAvailability"]["MONDAY"]["enabled"] is True



def test_school_vehicles_can_be_managed_by_manager():
    manager = create_user("vehicles-manager@example.com")
    school = create_school("OSK Flota")
    category = get_category("B")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
        position="Manager",
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    create_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/vehicles/",
        {
            "brand": "Toyota",
            "model": "Yaris",
            "year": 2025,
            "registrationNumber": "kr 123ab",
            "licenseCategory": category.code,
            "transmission": "MANUAL",
            "status": "ACTIVE",
            "inspectionValidUntil": "2026-12-31",
            "insuranceValidUntil": "2026-11-30",
            "serviceNotes": "Auto po przeglądzie.",
        },
        format="json",
    )

    assert create_response.status_code == 201
    assert create_response.data["registrationNumber"] == "KR 123AB"
    assert create_response.data["status"] == SchoolVehicleStatus.ACTIVE

    vehicle = SchoolVehicle.objects.get(uuid=create_response.data["uuid"])
    update_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/vehicles/{vehicle.uuid}/",
        {
            "brand": "Toyota",
            "model": "Yaris",
            "year": 2025,
            "registrationNumber": "KR 123AB",
            "licenseCategory": category.code,
            "transmission": "AUTOMATIC",
            "status": "SERVICE",
            "inspectionValidUntil": "2026-12-31",
            "insuranceValidUntil": "2026-11-30",
            "serviceNotes": "Wymiana opon.",
        },
        format="json",
    )

    assert update_response.status_code == 200
    assert update_response.data["status"] == SchoolVehicleStatus.SERVICE
    vehicle.refresh_from_db()
    assert vehicle.is_active is False


def test_school_vehicle_deactivate_retires_vehicle():
    manager = create_user("vehicles-retire-manager@example.com")
    school = create_school("OSK Wycofanie")
    category = get_category("B")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
        position="Manager",
    )
    vehicle = SchoolVehicle.objects.create(
        school=school,
        license_category=category,
        brand="Hyundai",
        model="i20",
        year=2024,
        registration_number="KR 987CD",
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/vehicles/{vehicle.uuid}/deactivate/"
    )

    assert response.status_code == 200
    assert response.data["status"] == SchoolVehicleStatus.RETIRED
    vehicle.refresh_from_db()
    assert vehicle.is_active is False

def test_school_dashboard_requires_school_membership():
    user = create_user("dashboard-outside@example.com")
    school = create_school("OSK Dashboard Private")
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")

    assert response.status_code == 404


def test_school_staff_list_returns_staff_members_and_pending_count():
    manager = create_user(
        "staff-manager@example.com",
        first_name="Maria",
        last_name="Zarządca",
    )
    instructor = create_user(
        "staff-instructor@example.com",
        first_name="Adam",
        last_name="Instruktor",
    )
    candidate = create_user("staff-candidate@example.com")
    school = create_school()
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        position="Manager",
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    SchoolStaffMembership.objects.create(
        user=instructor,
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
    )
    SchoolStaffJoinRequest.objects.create(user=candidate, school=school)

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 2
    assert response.data["pendingRequestsCount"] == 1
    assert response.data["items"][0]["email"] == instructor.email
    assert response.data["items"][0]["firstName"] == "Adam"
    assert response.data["items"][0]["lastName"] == "Instruktor"
    assert response.data["items"][0]["status"] == "ACTIVE"
    assert response.data["items"][0]["position"] == "Instruktor"
    assert response.data["items"][0]["permissions"] == INSTRUCTOR_WORK_PERMISSIONS
    assert response.data["items"][0]["schoolUuid"] == str(school.uuid)


def test_school_staff_list_supports_search_filters_and_pagination():
    manager = create_user("filter-manager@example.com")
    instructor = create_user(
        "filter-instructor@example.com",
        first_name="Anna",
        last_name="Nowak",
    )
    office = create_user(
        "filter-office@example.com",
        first_name="Biuro",
        last_name="Szkoły",
    )
    school = create_school()
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        position="Manager",
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    SchoolStaffMembership.objects.create(
        user=instructor,
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
    )
    SchoolStaffMembership.objects.create(
        user=office,
        school=school,
        position="Biuro",
        permissions={"canViewStaff": True},
        is_active=False,
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/staff/",
        {
            "szukaj": "anna",
            "rola": "instructor",
            "status": "active",
            "dostep": "limited",
            "limit": 1,
            "offset": 0,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert len(response.data["items"]) == 1
    assert response.data["items"][0]["email"] == instructor.email


def test_school_staff_list_requires_staff_view_permission():
    user = create_user("no-staff-view@example.com")
    school = create_school()
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewLessons": True},
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/staff/")

    assert response.status_code == 403

def test_school_students_list_returns_enrollments_with_progress_and_payment():
    manager = create_user("students-manager@example.com")
    student = create_user(
        "students-course@example.com",
        first_name="Lena",
        last_name="Kursantka",
        phone="+48 500 100 200",
    )
    school = create_school("OSK Kursanci")
    category = get_category("B")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        instructor_name="Adam Instruktor",
        instructor_phone="+48 111 222 333",
        started_at=date(2026, 1, 10),
        theory_done=12,
        theory_required=30,
        first_aid_done=3,
        first_aid_required=6,
        practice_done=8,
        practice_required=30,
        total_price=320000,
    )
    CoursePayment.objects.create(
        user=student,
        enrollment=enrollment,
        amount=320000,
        provider_reference="MOCK-STUDENT-LIST",
        status="SUCCEEDED",
        paid_at=timezone.now(),
    )
    DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        category=category,
        status=DrivingLessonStatus.COMPLETED,
        starts_at=timezone.now() - timedelta(days=1),
        ends_at=timezone.now() - timedelta(days=1, minutes=-90),
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    item = response.data["items"][0]
    assert item["uuid"] == str(enrollment.uuid)
    assert item["fullName"] == "Lena Kursantka"
    assert item["phoneNumber"] == "+48 500 100 200"
    assert item["instructor"] == {
        "name": "Adam Instruktor",
        "phone": "+48 111 222 333",
        "assigned": True,
    }
    assert item["progress"]["practice"] == {"done": 8, "required": 30}
    assert item["payment"]["status"] == "SUCCEEDED"
    assert item["lessons"]["completed"] == 1


def test_school_students_list_supports_filters_and_pagination():
    manager = create_user("students-filter-manager@example.com")
    first_student = create_user(
        "students-filter-first@example.com",
        first_name="Anna",
        last_name="Nowak",
    )
    second_student = create_user(
        "students-filter-second@example.com",
        first_name="Piotr",
        last_name="Kowalski",
    )
    school = create_school("OSK Filtry Kursantów")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    first_enrollment = CourseEnrollment.objects.create(
        user=first_student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        instructor_name="",
        started_at=date(2026, 1, 10),
    )
    second_enrollment = CourseEnrollment.objects.create(
        user=second_student,
        school=school,
        category="A",
        course_label="Motocyklowy",
        status="SUSPENDED",
        instructor_name="Adam Instruktor",
        started_at=date(2026, 2, 1),
    )
    CoursePayment.objects.create(
        user=second_student,
        enrollment=second_enrollment,
        amount=450000,
        provider_reference="MOCK-STUDENT-FILTER",
        status="FAILED",
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/students/",
        {
            "szukaj": "anna",
            "status": "ACTIVE",
            "kategoria": "B",
            "instruktor": "unassigned",
            "platnosc": "MISSING",
            "limit": 1,
            "offset": 0,
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(first_enrollment.uuid)


def test_school_student_detail_returns_recent_lessons():
    manager = create_user("students-detail-manager@example.com")
    student = create_user("students-detail@example.com")
    school = create_school("OSK Szczegóły Kursanta")
    category = get_category("B")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=timezone.now() + timedelta(days=1),
        ends_at=timezone.now() + timedelta(days=1, minutes=90),
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/"
    )

    assert response.status_code == 200
    assert response.data["uuid"] == str(enrollment.uuid)
    assert response.data["recentLessons"][0]["uuid"] == str(lesson.uuid)


def test_school_students_require_student_view_permission():
    user = create_user("no-student-view@example.com")
    school = create_school("OSK Bez Dostępu Do Kursantów")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewStaff": True},
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/students/")

    assert response.status_code == 403


def test_my_course_readiness_marks_missing_documents_and_lessons():
    user = create_user("readiness-student@example.com", birth_date=date(2008, 7, 1))
    school = create_school("OSK Readiness")
    enrollment = CourseEnrollment.objects.create(
        user=user,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        theory_done=30,
        theory_required=30,
        first_aid_done=6,
        first_aid_required=6,
        practice_done=12,
        practice_required=30,
    )

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/my-courses/{enrollment.uuid}/readiness/")

    assert response.status_code == 200
    assert response.data["status"] == "MISSING_DOCUMENTS"
    assert response.data["guardianConsentRequired"] is True
    assert response.data["theoryExamReady"] is False
    assert response.data["practicalExamReady"] is False
    assert response.data["manual"]["internalExamRequired"] is True
    assert {item["key"]: item["status"] for item in response.data["items"]}["practice"] == "MISSING"


def test_staff_can_update_course_readiness_and_documents():
    manager = create_user("readiness-manager@example.com")
    student = create_user("readiness-managed-student@example.com", birth_date=date(1998, 1, 1))
    school = create_school("OSK Readiness Staff")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        theory_done=30,
        theory_required=30,
        first_aid_done=6,
        first_aid_required=6,
        practice_done=30,
        practice_required=30,
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/readiness/",
        {
            "pkkNumber": "PKK-123456",
            "pkkCompleted": True,
            "medicalCertificateCompleted": True,
            "guardianConsentCompleted": False,
            "theoryCompleted": True,
            "firstAidCompleted": True,
            "internalTheoryExamPassed": True,
            "internalPracticalExamPassed": True,
            "notes": "Kursant gotowy do egzaminu praktycznego.",
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == "READY_FOR_PRACTICAL_EXAM"
    assert response.data["practicalExamReady"] is True
    assert response.data["pkkNumber"] == "PKK-123456"
    requirement_status = CourseRequirementStatus.objects.get(enrollment=enrollment)
    assert requirement_status.updated_by == manager
    assert requirement_status.pkk_completed is True
    assert CourseDocument.objects.get(
        enrollment=enrollment,
        type=CourseDocumentType.PKK,
    ).status == CourseDocumentStatus.ACCEPTED


def test_staff_readiness_update_requires_student_management_permission():
    user = create_user("readiness-viewer@example.com")
    student = create_user("readiness-viewed-student@example.com")
    school = create_school("OSK Readiness No Manage")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewStudents": True},
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = APIClient()
    client.force_authenticate(user=user)

    get_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/readiness/"
    )
    patch_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/readiness/",
        {"pkkCompleted": True},
        format="json",
    )

    assert get_response.status_code == 200
    assert patch_response.status_code == 403

def test_request_join_school_by_code_creates_pending_request():
    user = create_user("candidate@example.com")
    school = create_school()
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.post(
        "/api/v1/schools/join-requests/",
        {"code": " ".join([school.join_code[:2], school.join_code[2:]])},
        format="json",
    )

    assert response.status_code == 201
    assert response.data["email"] == user.email
    assert response.data["status"] == SchoolStaffJoinRequestStatus.PENDING
    assert SchoolStaffJoinRequest.objects.filter(
        user=user,
        school=school,
        status=SchoolStaffJoinRequestStatus.PENDING,
    ).exists()

    duplicate_response = client.post(
        "/api/v1/schools/join-requests/",
        {"code": school.join_code.lower()},
        format="json",
    )

    assert duplicate_response.status_code == 200
    assert SchoolStaffJoinRequest.objects.filter(user=user, school=school).count() == 1


def test_pending_staff_requests_can_be_listed_and_approved_by_manager():
    manager = create_user("manager@example.com")
    candidate = create_user("candidate@example.com")
    school = create_school()
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    join_request = SchoolStaffJoinRequest.objects.create(
        user=candidate,
        school=school,
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    list_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/join-requests/"
    )

    assert list_response.status_code == 200
    assert list_response.data[0]["uuid"] == str(join_request.uuid)
    assert list_response.data[0]["email"] == candidate.email

    approve_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/join-requests/"
        f"{join_request.uuid}/approve/",
    )

    assert approve_response.status_code == 200
    join_request.refresh_from_db()
    assert join_request.status == SchoolStaffJoinRequestStatus.APPROVED
    assert join_request.reviewed_by == manager

    staff_membership = SchoolStaffMembership.objects.get(user=candidate, school=school)
    assert staff_membership.is_active is True
    assert staff_membership.permissions == INSTRUCTOR_WORK_PERMISSIONS

    empty_list_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/join-requests/"
    )
    assert empty_list_response.data == []


def test_pending_staff_requests_require_staff_management_permission():
    user = create_user("viewer@example.com")
    school = create_school()
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/join-requests/")

    assert response.status_code == 403


def test_pending_staff_request_can_be_rejected_by_manager():
    manager = create_user("reject-manager@example.com")
    candidate = create_user("reject-candidate@example.com")
    school = create_school()
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    join_request = SchoolStaffJoinRequest.objects.create(
        user=candidate,
        school=school,
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/join-requests/"
        f"{join_request.uuid}/reject/",
    )

    assert response.status_code == 200
    join_request.refresh_from_db()
    assert join_request.status == SchoolStaffJoinRequestStatus.REJECTED
    assert join_request.reviewed_by == manager
    assert not SchoolStaffMembership.objects.filter(
        user=candidate,
        school=school,
    ).exists()


def get_category(code="B"):
    from apps.licensing.models import LicenseCategory

    return LicenseCategory.objects.get(code=code)


def create_weekly_availability(
    school,
    instructor=None,
    start=time(8, 0),
    end=time(18, 0),
):
    for weekday in range(5):
        InstructorAvailabilitySlot.objects.create(
            school=school,
            instructor=instructor,
            weekday=weekday,
            starts_at=start,
            ends_at=end,
            is_available=True,
        )


def get_next_available_lesson_start(days_ahead=1):
    target_date = timezone.localdate() + timedelta(days=days_ahead)
    while target_date.weekday() >= 5:
        target_date += timedelta(days=1)
    return timezone.make_aware(datetime.combine(target_date, time(10, 0)))


def create_lesson_fixture():
    student = create_user(
        "lesson-student@example.com",
        first_name="Lena",
        last_name="Kursantka",
    )
    instructor_user = create_user(
        "lesson-instructor@example.com",
        first_name="Adam",
        last_name="Instruktor",
    )
    school = create_school("OSK Lekcje")
    create_weekly_availability(school)
    category = get_category("B")
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        practice_done=5,
        practice_required=30,
    )
    instructor = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        position="Instruktor",
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    vehicle = SchoolVehicle.objects.create(
        school=school,
        license_category=category,
        brand="Toyota",
        model="Yaris",
        year=2025,
    )
    starts_at = get_next_available_lesson_start()
    lesson = DrivingLesson.objects.create(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        status=DrivingLessonStatus.SCHEDULED,
        starts_at=starts_at,
        ends_at=starts_at + timedelta(minutes=90),
        practice_units=2,
    )
    return student, instructor_user, school, enrollment, instructor, lesson


def test_my_instructor_availability_can_be_updated():
    instructor_user = create_user("availability-instructor@example.com")
    school = create_school("OSK Dostępność Instruktora")
    membership = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = APIClient()
    client.force_authenticate(user=instructor_user)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/availability/me/",
        {
            "weeklyAvailability": {
                "MONDAY": {
                    "enabled": True,
                    "ranges": [{"from": "09:00", "to": "15:00"}],
                },
                "TUESDAY": {"enabled": False, "ranges": []},
                "WEDNESDAY": {"enabled": False, "ranges": []},
                "THURSDAY": {"enabled": False, "ranges": []},
                "FRIDAY": {"enabled": False, "ranges": []},
                "SATURDAY": {"enabled": False, "ranges": []},
                "SUNDAY": {"enabled": False, "ranges": []},
            },
            "dateExceptions": [
                {
                    "date": "2026-06-01",
                    "from": "00:00",
                    "to": "23:59",
                    "isAvailable": False,
                    "note": "Urlop",
                }
            ],
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["weeklyAvailability"]["MONDAY"] == {
        "enabled": True,
        "ranges": [{"from": "09:00", "to": "15:00"}],
    }
    assert response.data["dateExceptions"][0]["note"] == "Urlop"
    assert InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=membership,
    ).count() == 2


def test_manager_can_update_instructor_availability():
    manager = create_user("availability-manager@example.com")
    instructor_user = create_user("availability-managed-instructor@example.com")
    school = create_school("OSK Dostępność Kadry")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    instructor = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/"
        f"availability/instructors/{instructor.user.uuid}/",
        {
            "weeklyAvailability": {
                "MONDAY": {
                    "enabled": True,
                    "ranges": [{"from": "10:00", "to": "14:00"}],
                },
                "TUESDAY": {"enabled": False, "ranges": []},
                "WEDNESDAY": {"enabled": False, "ranges": []},
                "THURSDAY": {"enabled": False, "ranges": []},
                "FRIDAY": {"enabled": False, "ranges": []},
                "SATURDAY": {"enabled": False, "ranges": []},
                "SUNDAY": {"enabled": False, "ranges": []},
            },
        },
        format="json",
    )

    assert response.status_code == 200
    assert response.data["weeklyAvailability"]["MONDAY"] == {
        "enabled": True,
        "ranges": [{"from": "10:00", "to": "14:00"}],
    }
    assert InstructorAvailabilitySlot.objects.filter(
        school=school,
        instructor=instructor,
        weekday=0,
    ).exists()


def test_school_lesson_schedule_blocks_instructor_vacation():
    manager = create_user("lesson-vacation-manager@example.com")
    student = create_user("lesson-vacation-student@example.com")
    instructor_user = create_user("lesson-vacation-instructor@example.com")
    school = create_school("OSK Urlopy")
    create_weekly_availability(school)
    category = get_category("B")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    instructor = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    vehicle = SchoolVehicle.objects.create(
        school=school,
        license_category=category,
        brand="Toyota",
        model="Yaris",
        year=2025,
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)
    InstructorAvailabilitySlot.objects.create(
        school=school,
        instructor=instructor,
        date=timezone.localdate(starts_at),
        starts_at=time(0, 0),
        ends_at=time(23, 59),
        is_available=False,
        note="Urlop",
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at.isoformat(),
            "endsAt": (starts_at + timedelta(minutes=90)).isoformat(),
            "practiceUnits": 2,
        },
        format="json",
    )

    assert response.status_code == 400
    assert response.data[0] == "Termin lekcji jest poza dostępnością instruktora."


def test_my_upcoming_lessons_returns_student_lessons():
    student, _instructor_user, _school, _enrollment, _instructor, lesson = (
        create_lesson_fixture()
    )
    client = APIClient()
    client.force_authenticate(user=student)

    response = client.get("/api/v1/schools/my-lessons/upcoming/")

    assert response.status_code == 200
    assert len(response.data) == 1
    assert response.data[0]["uuid"] == str(lesson.uuid)
    assert response.data[0]["studentName"] == "Lena Kursantka"
    assert response.data[0]["vehicleName"] == "Toyota Yaris"
    assert response.data[0]["status"] == "scheduled"


def test_school_lessons_require_lesson_view_permission():
    user = create_user("lesson-no-permission@example.com")
    school = create_school("OSK Bez Uprawnień")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewStaff": True},
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/lessons/")

    assert response.status_code == 403


def test_school_lessons_can_be_listed_by_instructor():
    _student, instructor_user, school, _enrollment, _instructor, lesson = (
        create_lesson_fixture()
    )
    client = APIClient()
    client.force_authenticate(user=instructor_user)

    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {"status": "SCHEDULED", "kategoria": "B"},
    )

    assert response.status_code == 200
    assert response.data[0]["uuid"] == str(lesson.uuid)
    assert response.data[0]["canComplete"] is True


def test_school_lesson_can_be_scheduled_by_manager():
    manager = create_user("lesson-manager@example.com")
    student = create_user("lesson-new-student@example.com")
    instructor_user = create_user("lesson-new-instructor@example.com")
    school = create_school("OSK Planowanie Lekcji")
    create_weekly_availability(school)
    category = get_category("B")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    instructor = SchoolStaffMembership.objects.create(
        user=instructor_user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, instructor)
    vehicle = SchoolVehicle.objects.create(
        school=school,
        license_category=category,
        brand="Toyota",
        model="Yaris",
        year=2025,
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(instructor.user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at.isoformat(),
            "endsAt": (starts_at + timedelta(minutes=90)).isoformat(),
            "practiceUnits": 2,
        },
        format="json",
    )

    assert response.status_code == 201
    enrollment.refresh_from_db()
    assert enrollment.next_lesson_at == starts_at
    assert response.data["status"] == "scheduled"
    assert response.data["canCancel"] is True
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.LESSON_CONFIRMED,
    ).exists()


def test_school_lesson_schedule_blocks_student_conflict():
    student, _instructor_user, school, enrollment, instructor, lesson = (
        create_lesson_fixture()
    )
    manager = create_user("lesson-conflict-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    category = get_category("B")
    second_instructor = SchoolStaffMembership.objects.create(
        user=create_user("lesson-conflict-instructor@example.com"),
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    create_weekly_availability(school, second_instructor)
    second_vehicle = SchoolVehicle.objects.create(
        school=school,
        license_category=category,
        brand="Hyundai",
        model="i20",
        year=2024,
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "instructorUuid": str(second_instructor.user.uuid),
            "vehicleUuid": str(second_vehicle.uuid),
            "category": "B",
            "startsAt": (lesson.starts_at + timedelta(minutes=15)).isoformat(),
            "endsAt": (lesson.ends_at + timedelta(minutes=15)).isoformat(),
            "practiceUnits": 1,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "conflicts" in response.data
    assert UserNotification.objects.filter(user=student).count() == 0


def test_school_lesson_can_be_rescheduled_by_manager():
    student, _instructor_user, school, enrollment, _instructor, lesson = (
        create_lesson_fixture()
    )
    manager = create_user("lesson-reschedule-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    starts_at = get_next_available_lesson_start(days_ahead=3)

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/",
        {
            "startsAt": starts_at.isoformat(),
            "endsAt": (starts_at + timedelta(minutes=90)).isoformat(),
        },
        format="json",
    )

    assert response.status_code == 200
    lesson.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.CANCELLED
    assert lesson.cancelled_by == manager
    assert response.data["status"] == "scheduled"
    assert response.data["uuid"] != str(lesson.uuid)
    new_lesson = DrivingLesson.objects.get(uuid=response.data["uuid"])
    assert new_lesson.rescheduled_from == lesson
    enrollment.refresh_from_db()
    assert enrollment.next_lesson_at == starts_at
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.LESSON_RESCHEDULED,
    ).exists()


def test_school_lesson_can_be_cancelled_by_manager():
    student, _instructor_user, school, enrollment, _instructor, lesson = (
        create_lesson_fixture()
    )
    manager = create_user("lesson-cancel-manager@example.com")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )

    client = APIClient()
    client.force_authenticate(user=manager)
    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/cancel/",
        {"reason": "Instruktor jest niedostępny."},
        format="json",
    )

    assert response.status_code == 200
    assert response.data["status"] == "cancelled"
    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    assert lesson.status == DrivingLessonStatus.CANCELLED
    assert lesson.cancellation_reason == "Instruktor jest niedostępny."
    assert lesson.cancelled_by == manager
    assert enrollment.next_lesson_at is None
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.LESSON_CANCELLED,
    ).exists()


def test_school_lesson_completion_updates_enrollment_progress():
    _student, instructor_user, school, enrollment, _instructor, lesson = (
        create_lesson_fixture()
    )
    client = APIClient()
    client.force_authenticate(user=instructor_user)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/lessons/{lesson.uuid}/complete/"
    )

    assert response.status_code == 200
    assert response.data["status"] == "completed"
    lesson.refresh_from_db()
    enrollment.refresh_from_db()
    assert lesson.status == "COMPLETED"
    assert lesson.completed_at is not None
    assert enrollment.practice_done == 7
    assert enrollment.last_lesson_at == lesson.starts_at
    assert enrollment.next_lesson_at is None

def test_school_announcements_can_be_listed_by_staff_member():
    author = create_user("ann-author@example.com", first_name="Anna", last_name="Admin")
    school = create_school("OSK Ogłoszenia")
    SchoolStaffMembership.objects.create(
        user=author,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    announcement = SchoolAnnouncement.objects.create(
        school=school,
        author=author,
        title="Nowe zasady obiegu dokumentów",
        content="Od poniedziałku wszystkie dokumenty kursantów wpisujemy bezpośrednio w systemie.",
        pinned=True,
    )

    client = APIClient()
    client.force_authenticate(user=author)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/announcements/")

    assert response.status_code == 200
    assert len(response.data) == 1
    assert response.data[0]["uuid"] == str(announcement.uuid)
    assert response.data[0]["title"] == "Nowe zasady obiegu dokumentów"
    assert response.data[0]["authorName"] == "Anna Admin"
    assert response.data[0]["pinned"] is True


def test_school_announcement_crud_requires_manage_permission():
    manager = create_user("ann-manager@example.com")
    instructor = create_user("ann-instructor@example.com")
    school = create_school("OSK CRUD Ogłoszeń")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    SchoolStaffMembership.objects.create(
        user=instructor,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
    )

    client = APIClient()
    client.force_authenticate(user=instructor)
    forbidden_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/announcements/",
        {
            "title": "Ważne ogłoszenie testowe",
            "content": "Instruktor bez uprawnienia nie może tworzyć ogłoszeń.",
            "pinned": False,
        },
        format="json",
    )
    assert forbidden_response.status_code == 403

    client.force_authenticate(user=manager)
    create_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/announcements/",
        {
            "title": "Ważne ogłoszenie testowe",
            "content": "Manager z uprawnieniem może tworzyć ogłoszenia szkoły.",
            "pinned": False,
        },
        format="json",
    )
    assert create_response.status_code == 201
    announcement_uuid = create_response.data["uuid"]

    update_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/announcements/{announcement_uuid}/",
        {"pinned": True},
        format="json",
    )
    assert update_response.status_code == 200
    assert update_response.data["pinned"] is True
    assert update_response.data["editedAt"] is not None

    delete_response = client.delete(
        f"/api/v1/schools/memberships/{school.uuid}/announcements/{announcement_uuid}/"
    )
    assert delete_response.status_code == 204
    assert not SchoolAnnouncement.objects.filter(uuid=announcement_uuid).exists()


def test_school_dashboard_includes_announcement_preview():
    user = create_user("dashboard-ann@example.com")
    school = create_school("OSK Dashboard Ogłoszeń")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    SchoolAnnouncement.objects.create(
        school=school,
        author=user,
        title="Przypięte ogłoszenie dashboardowe",
        content="To ogłoszenie powinno pojawić się w podglądzie dashboardu szkoły.",
        pinned=True,
    )

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/dashboard/")

    assert response.status_code == 200
    assert response.data["announcements"]["items"][0]["title"] == (
        "Przypięte ogłoszenie dashboardowe"
    )
    assert response.data["announcements"]["items"][0]["preview"]

def test_school_course_offers_can_be_listed_by_pricing_staff():
    user = create_user("pricing-view@example.com")
    school = create_school("OSK Cennik")
    category = get_category("B")
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions={"canViewPricing": True},
    )
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category,
        name="Kurs podstawowy",
        base_price=3200,
        theory_hours=30,
        practice_hours=30,
    )
    offer.extras.create(
        name="Jazda dodatkowa",
        description="60 minut z instruktorem",
        price=180,
    )

    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/course-offers/")

    assert response.status_code == 200
    assert len(response.data) == 1
    assert response.data[0]["uuid"] == str(offer.uuid)
    assert response.data[0]["category"] == "B"
    assert response.data[0]["basePrice"] == 3200
    assert response.data[0]["extras"][0]["name"] == "Jazda dodatkowa"


def test_school_course_offer_crud_requires_management_permission():
    manager = create_user("pricing-manager@example.com")
    viewer = create_user("pricing-viewer@example.com")
    school = create_school("OSK CRUD Cennika")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    SchoolStaffMembership.objects.create(
        user=viewer,
        school=school,
        permissions={"canViewPricing": True},
    )

    client = APIClient()
    client.force_authenticate(user=viewer)
    forbidden_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/course-offers/",
        {
            "category": "B",
            "name": "Kurs podstawowy",
            "basePrice": 3300,
            "theoryHours": 30,
            "practiceHours": 30,
        },
        format="json",
    )
    assert forbidden_response.status_code == 403

    client.force_authenticate(user=manager)
    create_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/course-offers/",
        {
            "category": "B",
            "name": "Kurs podstawowy",
            "basePrice": 3300,
            "theoryHours": 30,
            "practiceHours": 30,
            "installmentsAvailable": True,
            "acceptsEnrollments": True,
            "extras": [
                {
                    "name": "Jazda dodatkowa",
                    "description": "60 minut z instruktorem",
                    "price": 180,
                    "isActive": True,
                }
            ],
        },
        format="json",
    )
    assert create_response.status_code == 201
    offer_uuid = create_response.data["uuid"]
    extra_uuid = create_response.data["extras"][0]["uuid"]

    update_response = client.patch(
        f"/api/v1/schools/memberships/{school.uuid}/course-offers/{offer_uuid}/",
        {
            "basePrice": 3500,
            "extras": [
                {
                    "uuid": extra_uuid,
                    "name": "Jazda dodatkowa premium",
                    "description": "90 minut z instruktorem",
                    "price": 250,
                    "isActive": True,
                }
            ],
        },
        format="json",
    )
    assert update_response.status_code == 200
    assert update_response.data["basePrice"] == 3500
    assert update_response.data["extras"][0]["name"] == "Jazda dodatkowa premium"

    deactivate_response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/course-offers/{offer_uuid}/deactivate/"
    )
    assert deactivate_response.status_code == 200
    assert deactivate_response.data["isActive"] is False
    assert deactivate_response.data["acceptsEnrollments"] is False


def test_school_finances_overview_lists_payments_and_summaries():
    manager = create_user("finance-manager@example.com")
    paid_student = create_user("finance-paid@example.com", first_name="Jan", last_name="Kowalski")
    missing_student = create_user("finance-missing@example.com", first_name="Anna", last_name="Nowak")
    school = create_school("OSK Finanse")
    category_b = get_category("B")
    category_a = get_category("A")
    offer_b = SchoolCourseOffer.objects.create(
        school=school,
        category=category_b,
        name="Kurs B",
        base_price=3200,
        theory_hours=30,
        practice_hours=30,
    )
    offer_a = SchoolCourseOffer.objects.create(
        school=school,
        category=category_a,
        name="Kurs A",
        base_price=2600,
        theory_hours=30,
        practice_hours=20,
    )
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions={"canViewFinances": True},
    )
    paid_enrollment = CourseEnrollment.objects.create(
        user=paid_student,
        school=school,
        course_offer=offer_b,
        category="B",
        course_label="Kurs B",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        total_price=3200,
    )
    CoursePayment.objects.create(
        user=paid_student,
        course_offer=offer_b,
        enrollment=paid_enrollment,
        amount=3200,
        provider_reference="MOCK-FINANCE-PAID",
        status="SUCCEEDED",
        paid_at=timezone.now(),
    )
    CourseEnrollment.objects.create(
        user=missing_student,
        school=school,
        course_offer=offer_a,
        category="A",
        course_label="Kurs A",
        status="ACTIVE",
        started_at=date(2026, 1, 12),
        total_price=2600,
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/finances/")

    assert response.status_code == 200
    assert response.data["summary"]["totalRevenue"] == 3200
    assert response.data["summary"]["outstandingAmount"] == 2600
    assert response.data["summary"]["paidCount"] == 1
    assert response.data["summary"]["overdueCount"] == 1
    assert {item["status"] for item in response.data["payments"]} == {
        "SUCCEEDED",
        "MISSING",
    }
    assert {item["category"] for item in response.data["categoryTotals"]} == {"A", "B"}

    filtered_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/finances/",
        {"status": "MISSING"},
    )
    assert filtered_response.status_code == 200
    assert len(filtered_response.data["payments"]) == 1
    assert filtered_response.data["payments"][0]["studentName"] == "Anna Nowak"


def test_school_finances_export_requires_finance_permission():
    manager = create_user("finance-export-manager@example.com")
    viewer = create_user("finance-export-viewer@example.com")
    student = create_user("finance-export-student@example.com")
    school = create_school("OSK Eksport Finansów")
    category = get_category("B")
    offer = SchoolCourseOffer.objects.create(
        school=school,
        category=category,
        name="Kurs B",
        base_price=3200,
        theory_hours=30,
        practice_hours=30,
    )
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions={"canViewFinances": True},
    )
    SchoolStaffMembership.objects.create(
        user=viewer,
        school=school,
        permissions={"canViewStudents": True},
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        course_offer=offer,
        category="B",
        course_label="Kurs B",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
        total_price=3200,
    )
    CoursePayment.objects.create(
        user=student,
        course_offer=offer,
        enrollment=enrollment,
        amount=3200,
        provider_reference="MOCK-FINANCE-EXPORT",
        status="SUCCEEDED",
        paid_at=timezone.now(),
    )

    client = APIClient()
    client.force_authenticate(user=viewer)
    forbidden_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/finances/export/"
    )
    assert forbidden_response.status_code == 403

    client.force_authenticate(user=manager)
    response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/finances/export/"
    )

    assert response.status_code == 200
    assert response["Content-Type"].startswith("text/csv")
    assert "Kursant" in response.content.decode("utf-8-sig")


def test_school_course_exams_can_be_managed_and_sync_readiness():
    manager = create_user("exam-manager@example.com")
    student = create_user("exam-student@example.com", first_name="Jan", last_name="Egzamin")
    school = create_school("OSK Egzaminy")
    SchoolStaffMembership.objects.create(
        user=manager,
        school=school,
        permissions=MANAGER_WORK_PERMISSIONS,
    )
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = APIClient()
    client.force_authenticate(user=manager)

    response = client.post(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {
            "enrollmentUuid": str(enrollment.uuid),
            "examKind": "INTERNAL",
            "examType": "THEORY",
            "status": "PASSED",
            "scheduledAt": "2026-06-10T09:00:00Z",
            "theoryPoints": 72,
            "resultNote": "Dobry wynik egzaminu wewnętrznego.",
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["examKind"] == "INTERNAL"
    assert response.data["examType"] == "THEORY"
    assert response.data["status"] == "PASSED"
    assert CourseExam.objects.filter(enrollment=enrollment).count() == 1

    requirement_status = CourseRequirementStatus.objects.get(enrollment=enrollment)
    assert requirement_status.internal_theory_exam_passed is True
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.EXAM_RESULT,
    ).exists()

    list_response = client.get(
        f"/api/v1/schools/memberships/{school.uuid}/exams/",
        {"status": "PASSED"},
    )

    assert list_response.status_code == 200
    assert list_response.data["totalCount"] == 1
    assert list_response.data["passedCount"] == 1
    assert list_response.data["items"][0]["studentName"] == "Jan Egzamin"


def test_student_can_add_state_exam_date_to_own_course():
    student = create_user("word-student@example.com")
    school = create_school("OSK WORD")
    enrollment = CourseEnrollment.objects.create(
        user=student,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    client = APIClient()
    client.force_authenticate(user=student)

    response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/",
        {
            "examType": "PRACTICAL",
            "status": "SCHEDULED",
            "scheduledAt": "2026-07-01T10:30:00Z",
            "resultNote": "Termin wpisany przez kursanta.",
        },
        format="json",
    )

    assert response.status_code == 201
    assert response.data["examKind"] == CourseExamKind.STATE
    assert response.data["examType"] == CourseExamType.PRACTICAL

    exam = CourseExam.objects.get(enrollment=enrollment)
    assert exam.kind == CourseExamKind.STATE
    assert exam.status == CourseExamStatus.SCHEDULED
    assert UserNotification.objects.filter(
        user=student,
        type=UserNotificationType.EXAM_SCHEDULED,
    ).exists()

    forbidden_response = client.post(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/exams/",
        {
            "examKind": "INTERNAL",
            "examType": "THEORY",
            "status": "PASSED",
        },
        format="json",
    )

    assert forbidden_response.status_code == 400
