"""A presentation profile is the school's identity and swappable: two profiles of different
shapes run the same scenario, so a demo for another school is a new file.
"""

from datetime import time, timedelta
from unittest import mock

import pytest
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.utils import timezone

from apps.common.demo_seed.background.constants import BACKGROUND_STUDENT_EMAIL_PREFIX
from apps.common.demo_seed.constants import (
    DEMO_DOMAIN,
    DEMO_USER_EMAIL,
    FAILED_EXAM_USER_EMAIL,
    INSTRUCTOR_USER_EMAIL,
    PAPERWORK_USER_EMAIL,
    PASSED_USER_EMAIL,
)
from apps.common.demo_seed.presentation.latarnia import LATARNIA_PRESENTATION
from apps.common.demo_seed.presentation.horyzont import HORYZONT_PRESENTATION
from apps.driver_zone.models import DriverZonePost
from apps.schools.models import (
    Branch,
    CandidateProfile,
    CourseDocument,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseExam,
    CoursePayment,
    DrivingLesson,
    DrivingLessonStatus,
    DrivingSchool,
    InstructorAvailabilitySlot,
    InstructorBookableLessonSlot,
    LessonOfficialEntry,
    LessonOfficialEntryStatus,
    SchoolCourseOffer,
    SchoolStaffMembership,
    SchoolVehicle,
    TheorySession,
)
from apps.schools.selectors.course_settlement import get_course_settlement
from apps.schools.selectors.enrollment_state import (
    awaiting_first_lesson_q,
    waiting_for_instructor_q,
)
from apps.schools.selectors.lesson_documentation import outstanding_official_entries
from apps.schools.services.candidate_profile import course_pkk
from apps.theory.models import ExamSession
from apps.users.models import UserNotification, UserNotificationType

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
    # The learner a school is shown runs no part of it.
    assert not SchoolStaffMembership.objects.filter(
        school=school, user__email=DEMO_USER_EMAIL
    ).exists()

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
    """The running and the closed course must stay apart on a one-category profile: the enrolment
    upsert, the payment reference and the closed course's vehicle must not key on a category.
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


def assert_in_office_hours(moment):
    assert time(8) <= timezone.localtime(moment).time() <= time(18), moment


def test_a_presentation_seeded_in_the_evening_reads_like_a_working_school(seeded_questions):
    """What a school sees in the first minutes of a demo: its book, its report, its calendar."""

    evening = timezone.localtime().replace(hour=21, minute=10, second=0, microsecond=0)
    with mock.patch("django.utils.timezone.now", return_value=evening):
        call_command("seed_demo_data", "--presentation", "latarnia")

    school = get_seeded_school(LATARNIA_PRESENTATION)
    pkk_documents = CourseDocument.objects.filter(
        enrollment__school=school,
        type=CourseDocumentType.PKK,
    ).exclude(document_number="")
    assert pkk_documents.exists()
    # One profile per person and category, so a learner's two B courses share one number.
    for document in pkk_documents:
        enrollment = document.enrollment
        profile = CandidateProfile.objects.get(user=enrollment.user, category=enrollment.category)
        assert profile.pkk_number in pkk_documents.filter(
            enrollment__user=enrollment.user,
            enrollment__category=enrollment.category,
        ).values_list("document_number", flat=True)

    assert TheorySession.objects.filter(school=school, starts_at__gt=evening).exists()

    exams = CourseExam.objects.filter(school=school)
    assert exams.exists()
    for exam in exams:
        assert_in_office_hours(exam.scheduled_at)
    attempts = ExamSession.objects.filter(user__email__endswith=f"@{DEMO_DOMAIN}")
    assert attempts.exists()
    for attempt in attempts:
        assert_in_office_hours(attempt.started_at)
        assert_in_office_hours(attempt.finished_at)

    for model in (InstructorAvailabilitySlot, InstructorBookableLessonSlot):
        notes = model.objects.filter(school=school).values_list("note", flat=True)
        assert [note for note in notes if "demo" in note.lower() or "slot" in note.lower()] == []

    plate_prefix = LATARNIA_PRESENTATION["school"]["plate_prefix"]
    plates = SchoolVehicle.objects.filter(school=school).values_list(
        "registration_number", flat=True
    )
    assert plates
    assert all(plate.startswith(f"{plate_prefix} ") for plate in plates), list(plates)

    # The shared accounts keep their sign-in addresses under invented, realistic names.
    placeholder_names = {
        "Jan Testowy",
        "Marta Manager",
        "Adam Instruktor",
        "Łukasz Mobilny",
        "Karolina Dokumenty",
        "Ewa Poprawka",
    }
    demo_users = get_user_model().objects.filter(email__endswith=f"@{DEMO_DOMAIN}")
    assert demo_users.filter(email=DEMO_USER_EMAIL).exists()
    assert not {user.get_full_name() for user in demo_users} & placeholder_names
    assert not DriverZonePost.objects.filter(author_name__in=placeholder_names).exists()
    for name in (*placeholder_names, "Janem Testowym"):
        assert not UserNotification.objects.filter(message__contains=name).exists(), name


def test_a_presentation_background_reads_like_a_school_that_works_day_to_day(seeded_questions):
    call_command("seed_demo_data", "--presentation", "latarnia")
    now = timezone.now()
    school = get_seeded_school(LATARNIA_PRESENTATION)

    people = get_user_model().objects.filter(email__endswith=f"@{DEMO_DOMAIN}")
    students = people.filter(email__startswith=BACKGROUND_STUDENT_EMAIL_PREFIX)
    assert len(set(students.values_list("last_name", flat=True))) >= 40
    assert not people.filter(phone__startswith="+48 700").exists()

    # "Kilkanaście": the scenario's own cards waiting for a signature, plus a few fresh ones.
    outstanding = outstanding_official_entries(now=now).filter(school=school)
    assert outstanding.count() <= 19
    assert not outstanding.filter(
        enrollment__user__email__startswith=BACKGROUND_STUDENT_EMAIL_PREFIX,
        ended_at__lt=now - timedelta(days=2),
    ).exists()

    driving = CourseEnrollment.objects.filter(
        school=school,
        user__email__startswith=BACKGROUND_STUDENT_EMAIL_PREFIX,
        driving_lessons__isnull=False,
    ).distinct()
    assert driving.exists()
    for enrollment in driving:
        accepted = CourseDocument.objects.filter(
            enrollment=enrollment, status=CourseDocumentStatus.ACCEPTED
        ).values_list("type", flat=True)
        assert {CourseDocumentType.PKK, CourseDocumentType.MEDICAL_CERTIFICATE} <= set(accepted)
        assert enrollment.requirement_status.candidate_profile.pkk_number

    # The inbox lists a learner for work the school has to do: nobody waits weeks
    # for an instructor, nobody with an instructor goes without a lesson.
    background = CourseEnrollment.objects.filter(
        school=school, user__email__startswith=BACKGROUND_STUDENT_EMAIL_PREFIX
    )
    waiting = background.filter(waiting_for_instructor_q())
    assert waiting.exists()
    assert not waiting.filter(started_at__lte=timezone.localdate(now)).exists()
    assert not background.filter(awaiting_first_lesson_q()).exists()
    assert not CourseEnrollment.objects.filter(
        school=school, status=CourseEnrollmentStatus.INACTIVE, closed_at__isnull=True
    ).exists()


def test_a_presentation_leaves_no_card_of_a_closed_course_to_finish(seeded_questions):
    call_command("seed_demo_data", "--presentation", "latarnia")
    now = timezone.now()
    school = get_seeded_school(LATARNIA_PRESENTATION)
    outstanding = outstanding_official_entries(now=now).filter(school=school)

    # The graduate's four cards and the dropout's two from two months ago were
    # signed and locked before their courses closed.
    assert not outstanding.filter(enrollment__user__email=PASSED_USER_EMAIL).exists()
    assert not outstanding.filter(
        enrollment__user__email=DEMO_USER_EMAIL,
        ended_at__lt=now - timedelta(days=30),
    ).exists()
    graduate = LessonOfficialEntry.objects.filter(
        school=school, enrollment__user__email=PASSED_USER_EMAIL
    )
    assert graduate.count() == 4
    for entry in graduate:
        assert entry.status == LessonOfficialEntryStatus.LOCKED
        assert entry.instructor_signed_at
        assert entry.student_signed_at
        assert entry.locked_at
        assert entry.official_topic
        assert entry.kilometers

    # The failed internal exam stays open on purpose: the presentation shows it.
    assert outstanding.filter(enrollment__user__email=FAILED_EXAM_USER_EMAIL).exists()


def test_a_presentation_course_adds_up_for_a_school_that_checks(seeded_questions):
    call_command("seed_demo_data", "--presentation", "latarnia")
    school = get_seeded_school(LATARNIA_PRESENTATION)
    scenario = CourseEnrollment.objects.filter(school=school).exclude(
        user__email__startswith=BACKGROUND_STUDENT_EMAIL_PREFIX
    )

    # The 30-hour course has no extended variant, so no learner passes it, booked lessons included.
    for course in scenario.filter(closed_at__isnull=True):
        booked = sum(
            course.driving_lessons.filter(
                status__in=(DrivingLessonStatus.SCHEDULED, DrivingLessonStatus.PROPOSED)
            ).values_list("practice_units", flat=True)
        )
        assert course.practice_done + booked <= course.practice_required, course.user.email

    # Instalments are the whole price and the only money in, refunds none.
    paperwork = scenario.get(user__email=PAPERWORK_USER_EMAIL)
    assert sum(paperwork.installments.values_list("amount", flat=True)) == paperwork.total_price
    assert not CoursePayment.objects.filter(enrollment=paperwork).exists()
    assert get_course_settlement(paperwork)["received"] < paperwork.total_price
    assert not CoursePayment.objects.filter(
        enrollment__school=school, refunded_amount__gt=0
    ).exists()

    # Every closed entry of the register prints a PKK number.
    for course in CourseEnrollment.objects.filter(school=school, closed_at__isnull=False):
        assert course_pkk(course).number, course.user.email

    # A pilot takes no payment online, so no learner's bell reports one.
    assert not UserNotification.objects.filter(
        user__email=DEMO_USER_EMAIL,
        type__in=(UserNotificationType.PAYMENT_STATUS, UserNotificationType.PAYMENT_REFUND),
    ).exists()
