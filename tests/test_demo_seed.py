from datetime import date

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone

from apps.common.demo_seed.schools import create_demo_school_data
from apps.schools.models import (
    CourseExam,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    DrivingSchool,
    InstructorAvailabilitySlot,
    SchoolCourseOffer,
    SchoolReview,
    SchoolReviewStatus,
    SchoolVehicle,
)

pytestmark = pytest.mark.django_db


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


def public_review_count(school):
    return SchoolReview.objects.filter(
        school=school,
        status=SchoolReviewStatus.PUBLIC,
    ).count()


def practical_word_attempts(school):
    return CourseExam.objects.filter(
        school=school,
        kind=CourseExamKind.STATE,
        type=CourseExamType.PRACTICAL,
    )


def test_demo_school_data_enriches_student_schools():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)

    auto_start = DrivingSchool.objects.get(name="OSK AutoStart Warszawa")
    v_max = DrivingSchool.objects.get(name="Ośrodek Szkolenia Kierowców V-Max")

    assert {auto_start.city, v_max.city} == {"Warszawa"}
    assert auto_start.registry_authority == "Prezydent m.st. Warszawy"
    assert v_max.registry_authority == "Prezydent m.st. Warszawy"

    assert SchoolCourseOffer.objects.filter(school=auto_start, is_active=True).count() == 3
    assert SchoolCourseOffer.objects.filter(school=v_max, is_active=True).count() == 6

    assert SchoolVehicle.objects.filter(school=auto_start).count() == 8
    assert SchoolVehicle.objects.filter(school=v_max).count() == 9
    assert not SchoolVehicle.objects.filter(
        school__in=[auto_start, v_max],
        registration_number="",
    ).exists()

    assert InstructorAvailabilitySlot.objects.filter(
        school=auto_start,
        instructor__isnull=True,
        weekday__isnull=False,
    ).count() >= 10
    assert InstructorAvailabilitySlot.objects.filter(
        school=v_max,
        instructor__isnull=True,
        weekday__isnull=False,
    ).count() >= 11
    assert InstructorAvailabilitySlot.objects.filter(
        school__in=[auto_start, v_max],
        instructor__isnull=False,
    ).exists()

    assert public_review_count(auto_start) == auto_start.review_count
    assert public_review_count(v_max) == v_max.review_count
    assert auto_start.review_count >= 18
    assert v_max.review_count >= 20
    assert SchoolReview.objects.filter(
        school__in=[auto_start, v_max],
        status=SchoolReviewStatus.PENDING,
    ).count() >= 7
    assert SchoolReview.objects.filter(
        school__in=[auto_start, v_max],
        status=SchoolReviewStatus.HIDDEN,
    ).count() >= 5
    assert SchoolReview.objects.filter(
        school__in=[auto_start, v_max],
        status=SchoolReviewStatus.PUBLIC,
        comment="",
    ).exists()

    auto_attempts = practical_word_attempts(auto_start)
    vmax_attempts = practical_word_attempts(v_max)
    assert auto_attempts.count() == 31
    assert vmax_attempts.count() == 42
    assert auto_attempts.filter(status=CourseExamStatus.PASSED).count() == 19
    assert auto_attempts.filter(status=CourseExamStatus.FAILED).count() == 7
    assert vmax_attempts.filter(status=CourseExamStatus.PASSED).count() == 27
    assert vmax_attempts.filter(status=CourseExamStatus.FAILED).count() == 8
    assert auto_start.pass_rate == 73
    assert v_max.pass_rate == 77


def test_demo_school_data_is_idempotent_for_enriched_records():
    users = create_users()
    now = timezone.now()

    seed_demo_schools(users, now)
    auto_start = DrivingSchool.objects.get(name="OSK AutoStart Warszawa")
    v_max = DrivingSchool.objects.get(name="Ośrodek Szkolenia Kierowców V-Max")
    first_counts = {
        "offers": SchoolCourseOffer.objects.filter(school__in=[auto_start, v_max]).count(),
        "vehicles": SchoolVehicle.objects.filter(school__in=[auto_start, v_max]).count(),
        "reviews": SchoolReview.objects.filter(school__in=[auto_start, v_max]).count(),
        "availability": InstructorAvailabilitySlot.objects.filter(school__in=[auto_start, v_max]).count(),
        "exams": CourseExam.objects.filter(school__in=[auto_start, v_max]).count(),
    }

    seed_demo_schools(users, now)

    assert SchoolCourseOffer.objects.filter(school__in=[auto_start, v_max]).count() == first_counts["offers"]
    assert SchoolVehicle.objects.filter(school__in=[auto_start, v_max]).count() == first_counts["vehicles"]
    assert SchoolReview.objects.filter(school__in=[auto_start, v_max]).count() == first_counts["reviews"]
    assert InstructorAvailabilitySlot.objects.filter(school__in=[auto_start, v_max]).count() == first_counts["availability"]
    assert CourseExam.objects.filter(school__in=[auto_start, v_max]).count() == first_counts["exams"]
