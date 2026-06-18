from datetime import date, timedelta

import pytest
from django.utils import timezone
from rest_framework.test import APIClient

from apps.schools.models import (
    CourseEnrollment,
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CoursePayment,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolCourseOffer,
    SchoolStaffMembership,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from tests.helpers.schools import create_school, create_user, get_category

pytestmark = pytest.mark.django_db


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
        provider_reference="DEMO-MY-COURSES",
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


def test_school_membership_detail_includes_public_profile_data():
    user = create_user("membership-profile@example.com")
    school = create_school("OSK Profil")
    school.description = "Szkoła jazdy z pełnym profilem publicznym."
    school.website = "https://osk-profil.example.com"
    school.image_url = "https://example.com/school.jpg"
    school.opening_hours = "Pon-Pt 8:00-18:00"
    school.latitude = 50.06465
    school.longitude = 19.94498
    school.rating = 4.75
    school.review_count = 24
    school.pass_rate = 82
    school.registry_number = "OSK/12345"
    school.registry_authority = "Prezydent Miasta Krakowa"
    school.registry_verified_at = timezone.now()
    school.is_registry_verified = True
    school.save()
    school.refresh_from_db()
    category = get_category("B")
    SchoolCourseOffer.objects.create(school=school, category=category)
    for index, status in enumerate(
        [CourseExamStatus.PASSED] * 9 + [CourseExamStatus.FAILED] * 2,
        start=1,
    ):
        exam_student = create_user(f"membership-profile-result-{index}@example.com")
        enrollment = CourseEnrollment.objects.create(
            user=exam_student,
            school=school,
            category="B",
            course_label="Standardowy",
            status="INACTIVE",
            started_at=date(2026, 1, 10),
        )
        CourseExam.objects.create(
            enrollment=enrollment,
            school=school,
            kind=CourseExamKind.STATE,
            type=CourseExamType.PRACTICAL,
            status=status,
            practice_passed=status == CourseExamStatus.PASSED,
        )
    SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions=INSTRUCTOR_WORK_PERMISSIONS,
    )
    client = APIClient()
    client.force_authenticate(user=user)

    response = client.get(f"/api/v1/schools/memberships/{school.uuid}/")

    assert response.status_code == 200
    assert response.data["schoolName"] == "OSK Profil"
    assert response.data["description"] == "Szkoła jazdy z pełnym profilem publicznym."
    assert response.data["website"] == "https://osk-profil.example.com"
    assert response.data["imageUrl"] == "https://example.com/school.jpg"
    assert response.data["openingHours"] == "Pon-Pt 8:00-18:00"
    assert response.data["rating"] == 4.75
    assert response.data["reviewCount"] == 24
    assert response.data["passRate"] == 82
    assert response.data["categories"] == ["B"]
    assert response.data["location"] == {
        "latitude": 50.06465,
        "longitude": 19.94498,
        "googleMapsUrl": school.google_maps_url,
    }
    assert response.data["registryNumber"] == "OSK/12345"
    assert response.data["registryAuthority"] == "Prezydent Miasta Krakowa"
    assert response.data["registryVerifiedAt"] is not None
    assert response.data["isRegistryVerified"] is True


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
