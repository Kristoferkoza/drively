"""A presentation profile is the school's identity, and it is swappable.

Two profiles, two different shapes: one category and one address against two
categories and two branches. Both run the same scenario, which is the whole
claim being made here - preparing a demo for another school is a new file, not
an edit in the seed.
"""

import pytest
from django.core.management import call_command

from apps.common.demo_seed.constants import DEMO_USER_EMAIL, INSTRUCTOR_USER_EMAIL
from apps.common.demo_seed.presentation.latarnia import LATARNIA_PRESENTATION
from apps.common.demo_seed.presentation.horyzont import HORYZONT_PRESENTATION
from apps.schools.models import (
    Branch,
    CourseEnrollment,
    CoursePayment,
    DrivingLesson,
    DrivingSchool,
    SchoolCourseOffer,
    SchoolStaffMembership,
    SchoolVehicle,
)

pytestmark = pytest.mark.django_db


def get_seeded_school(profile):
    return DrivingSchool.objects.get(slug=profile["school"]["key"])


def assert_scenario_stands_on(school, profile):
    """The parts a demo is walked through, on whichever school the profile names."""

    assert CourseEnrollment.objects.filter(school=school).exists()
    assert DrivingLesson.objects.filter(school=school).exists()
    assert SchoolVehicle.objects.filter(school=school).exists()

    instructor = SchoolStaffMembership.objects.get(
        school=school,
        user__email=INSTRUCTOR_USER_EMAIL,
    )
    assert instructor.instructor_record_number == (profile["staff"]["record_numbers"]["instructor"])
    assert instructor.categories == profile["staff"]["instructor_categories"]

    # The default branch plus whatever extra addresses the profile lists.
    assert Branch.objects.filter(school=school).count() == 1 + len(profile["branches"])


def test_presentation_profile_puts_a_named_school_under_the_shared_scenario(seeded_questions):
    call_command("seed_demo_data", "--presentation", "latarnia")

    school = get_seeded_school(LATARNIA_PRESENTATION)
    assert school.name == "OSK Latarnia"
    assert school.city == "Warszawa"
    assert school.street == "ul. Konwiktorska 7 lok. 5"

    offer = SchoolCourseOffer.objects.get(school=school, category__code="B")
    assert offer.base_price == 4499

    assert_scenario_stands_on(school, LATARNIA_PRESENTATION)
    # One category, so both the current and the closed course are that one.
    assert not SchoolCourseOffer.objects.filter(school=school, category__code="A").exists()
    assert CourseEnrollment.objects.filter(school=school, user__email=DEMO_USER_EMAIL).exists()


def test_a_second_profile_of_a_different_shape_runs_the_same_scenario(seeded_questions):
    call_command("seed_demo_data", "--presentation", "horyzont")

    school = get_seeded_school(HORYZONT_PRESENTATION)
    assert school.name == "OSK Horyzont"
    assert school.city == "Gdynia"

    assert_scenario_stands_on(school, HORYZONT_PRESENTATION)
    # The identity that differs from Latarnia: a second category and a branch.
    assert SchoolCourseOffer.objects.filter(school=school, category__code="A").exists()
    assert Branch.objects.filter(school=school).count() == 2


def test_a_single_category_school_keeps_both_courses_of_its_learner(seeded_questions):
    """The running and the closed course collapse into one if nothing tells them apart.

    Three things used to key on a category the school does not sell: the
    enrolment upsert, the payment reference and the vehicle the closed course's
    lessons ran on. On a one-category profile that lost a course, lost its
    payment and asked for a bike the school has not got.
    """

    call_command("seed_demo_data", "--presentation", "latarnia")

    school = get_seeded_school(LATARNIA_PRESENTATION)
    courses = CourseEnrollment.objects.filter(school=school, user__email=DEMO_USER_EMAIL)

    assert courses.count() == 2
    assert {course.category for course in courses} == {"B"}
    assert len({course.course_variant_id for course in courses}) == 2
    for course in courses:
        assert CoursePayment.objects.filter(enrollment=course).exists(), course.course_label

    closed_course = courses.get(status="INACTIVE")
    for lesson in DrivingLesson.objects.filter(enrollment=closed_course):
        assert lesson.category.code == "B"
        assert lesson.vehicle is None or lesson.vehicle.license_category.code == "B"


def test_seeding_a_presentation_profile_twice_leaves_one_school(seeded_questions):
    call_command("seed_demo_data", "--presentation", "latarnia")
    call_command("seed_demo_data", "--presentation", "latarnia")

    assert DrivingSchool.objects.filter(slug=LATARNIA_PRESENTATION["school"]["key"]).count() == 1
    school = get_seeded_school(LATARNIA_PRESENTATION)
    assert (
        SchoolStaffMembership.objects.filter(
            school=school,
            user__email=INSTRUCTOR_USER_EMAIL,
        ).count()
        == 1
    )
