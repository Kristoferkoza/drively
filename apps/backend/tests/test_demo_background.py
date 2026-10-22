import itertools
from collections import Counter, defaultdict

import pytest
from django.core.management import call_command
from django.db.models import Q
from django.utils import timezone

from apps.common.demo_seed.background.availability import create_background_availability
from apps.common.demo_seed.background.constants import (
    BACKGROUND_FLEET,
    BACKGROUND_INSTRUCTOR_CATEGORIES,
    BACKGROUND_INSTRUCTOR_COUNT,
    BACKGROUND_INSTRUCTOR_EMAIL_PREFIX,
    BACKGROUND_LESSON_MINIMUM,
    BACKGROUND_NAME_CAPACITY,
    BACKGROUND_STUDENT_COUNT,
    BACKGROUND_UNASSIGNED_INSTRUCTOR_STUDENT_INDICES,
    background_person_name,
)
from apps.common.demo_seed.background.fleet import create_background_fleet
from apps.common.demo_seed.background.lessons import (
    create_background_lessons,
    settle_background_documentation,
)
from apps.common.demo_seed.background.people import create_background_people
from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    CourseEnrollment,
    DrivingLessonStatus,
    DrivingSchool,
    InstructorAvailabilitySlot,
    LessonOfficialEntry,
    LessonOfficialEntryStatus,
    SchoolCourseOffer,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from apps.schools.services.availability_slot_fields import is_lesson_within_availability

pytestmark = pytest.mark.django_db

MANAGED_SCHOOL = ("AUTOWERA", "Warszawa")
SCENARIO_KEY = "demo:school:background-test"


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

    instructors = create_background_people(
        school=school, offer=_b_offer(school), now=now, scenario_key=SCENARIO_KEY
    )

    assert len(instructors) == BACKGROUND_INSTRUCTOR_COUNT

    enrollments = CourseEnrollment.objects.filter(
        school=school,
        user__email__startswith="bg-student-",
    )
    unassigned_count = len(BACKGROUND_UNASSIGNED_INSTRUCTOR_STUDENT_INDICES)
    # Every background student is created; the "waiting for an instructor"
    # personas stay off the rosters (and therefore get no lessons) by design.
    assert enrollments.count() == BACKGROUND_STUDENT_COUNT
    assert enrollments.filter(assigned_instructor__isnull=True).count() == unassigned_count
    rostered_students = sum(len(instr.roster) for instr in instructors)
    assert rostered_students == BACKGROUND_STUDENT_COUNT - unassigned_count

    for index, instr in enumerate(instructors):
        assert instr.membership.school == school
        assert instr.membership.status == SchoolStaffMembershipStatus.ACTIVE
        assert (
            instr.membership.categories
            == BACKGROUND_INSTRUCTOR_CATEGORIES[index % len(BACKGROUND_INSTRUCTOR_CATEGORIES)]
        )
        assert not instr.membership.user.has_usable_password()
        for student in instr.roster:
            assert student.enrollment.assigned_instructor == instr.membership
            assert student.enrollment.category == "B"
            assert not student.enrollment.user.has_usable_password()


def test_background_people_never_share_a_name():
    """Background learners get distinct names,
    because the panel tells one learner from another by name.
    """
    call_command("seed_school_course_offers", reset=True)
    school = _managed_school()

    create_background_people(
        school=school, offer=_b_offer(school), now=timezone.now(), scenario_key=SCENARIO_KEY
    )

    # Every enrolment, not only the active ones: the students list shows the
    # suspended and the finished too, and a duplicate name is just as
    # unreadable there.
    names = [
        (enrollment.user.first_name, enrollment.user.last_name)
        for enrollment in CourseEnrollment.objects.filter(school=school).select_related("user")
    ]
    duplicates = {name for name, count in Counter(names).items() if count > 1}
    assert not duplicates, f"two demo people share a name in one school: {sorted(duplicates)}"
    # Instructors share the index space with the students, so a name colliding
    # across the two roles would be just as unreadable in the panel.
    staff_names = {
        (membership.user.first_name, membership.user.last_name)
        for membership in SchoolStaffMembership.objects.filter(
            school=school,
            user__email__startswith=BACKGROUND_INSTRUCTOR_EMAIL_PREFIX,
        ).select_related("user")
    }
    assert not staff_names & set(names)


def test_the_varied_spread_also_gives_every_index_its_own_name():
    seen = {background_person_name(index, varied=True) for index in range(BACKGROUND_NAME_CAPACITY)}
    assert len(seen) == BACKGROUND_NAME_CAPACITY


def test_background_person_name_refuses_to_repeat_itself():
    """The pools are finite, and `--students` raises the roster. Past the last
    pair the generator says so instead of handing out a second Natalia Kowal."""
    seen = {background_person_name(index) for index in range(BACKGROUND_NAME_CAPACITY)}
    assert len(seen) == BACKGROUND_NAME_CAPACITY

    with pytest.raises(ValueError, match="distinct names"):
        background_person_name(BACKGROUND_NAME_CAPACITY)


def test_create_background_people_is_idempotent():
    call_command("seed_school_course_offers", reset=True)
    school = _managed_school()
    now = timezone.now()

    create_background_people(
        school=school, offer=_b_offer(school), now=now, scenario_key=SCENARIO_KEY
    )
    first_members = SchoolStaffMembership.objects.filter(school=school).count()
    first_enrollments = CourseEnrollment.objects.filter(school=school).count()

    create_background_people(
        school=school, offer=_b_offer(school), now=now, scenario_key=SCENARIO_KEY
    )
    assert SchoolStaffMembership.objects.filter(school=school).count() == first_members
    assert CourseEnrollment.objects.filter(school=school).count() == first_enrollments


def test_create_background_availability_creates_weekly_slots():
    call_command("seed_school_course_offers", reset=True)
    school = _managed_school()
    now = timezone.now()
    instructors = create_background_people(
        school=school, offer=_b_offer(school), now=now, scenario_key=SCENARIO_KEY
    )

    create_background_availability(
        school=school, background_instructors=instructors, now=now, scenario_key=SCENARIO_KEY
    )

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
    instructors = create_background_people(
        school=school, offer=_b_offer(school), now=now, scenario_key=SCENARIO_KEY
    )

    create_background_availability(
        school=school, background_instructors=instructors, now=now, scenario_key=SCENARIO_KEY
    )
    memberships = [instr.membership for instr in instructors]
    first = InstructorAvailabilitySlot.objects.filter(instructor__in=memberships).count()
    create_background_availability(
        school=school, background_instructors=instructors, now=now, scenario_key=SCENARIO_KEY
    )
    second = InstructorAvailabilitySlot.objects.filter(instructor__in=memberships).count()

    assert first == second


def _seed_background_layer():
    call_command("seed_school_course_offers", reset=True)
    school = _managed_school()
    now = timezone.now()
    vehicles = create_background_fleet(school=school, now=now)
    instructors = create_background_people(
        school=school, offer=_b_offer(school), now=now, scenario_key=SCENARIO_KEY
    )
    create_background_availability(
        school=school, background_instructors=instructors, now=now, scenario_key=SCENARIO_KEY
    )
    lessons = create_background_lessons(
        school=school,
        background_instructors=instructors,
        vehicles=vehicles,
        now=now,
        scenario_key=SCENARIO_KEY,
    )
    return school, now, instructors, lessons


def test_background_lessons_reach_volume_target():
    _school, _now, _instructors, lessons = _seed_background_layer()
    assert len(lessons) >= BACKGROUND_LESSON_MINIMUM


def test_background_lessons_stay_within_instructor_availability():
    school, _now, _instructors, lessons = _seed_background_layer()
    for lesson in lessons:
        assert is_lesson_within_availability(
            school,
            lesson.instructor,
            lesson.starts_at,
            lesson.ends_at,
        ), f"lesson {lesson.pk} at {lesson.starts_at} is outside instructor availability"


def test_background_lessons_have_standard_times():
    _school, _now, _instructors, lessons = _seed_background_layer()
    for lesson in lessons:
        local_start = timezone.localtime(lesson.starts_at)
        local_end = timezone.localtime(lesson.ends_at)
        assert local_start.minute in {0, 30}
        assert local_end.minute in {0, 30}
        assert 8 <= local_start.hour <= 18


def _has_overlap(intervals):
    intervals = sorted(intervals)
    return any(later[0] < earlier[1] for earlier, later in itertools.pairwise(intervals))


def test_background_lessons_have_no_double_booking():
    _school, _now, _instructors, lessons = _seed_background_layer()
    by_instructor = defaultdict(list)
    by_student = defaultdict(list)
    by_vehicle = defaultdict(list)
    for lesson in lessons:
        by_instructor[lesson.instructor_id].append((lesson.starts_at, lesson.ends_at))
        by_student[lesson.enrollment_id].append((lesson.starts_at, lesson.ends_at))
        by_vehicle[lesson.vehicle_id].append((lesson.starts_at, lesson.ends_at))
    for intervals in by_instructor.values():
        assert not _has_overlap(intervals)
    for intervals in by_student.values():
        assert not _has_overlap(intervals)
    for intervals in by_vehicle.values():
        assert not _has_overlap(intervals)


def test_background_completed_lessons_have_documentation():
    _school, now, _instructors, lessons = _seed_background_layer()
    completed = [lesson for lesson in lessons if lesson.status == DrivingLessonStatus.COMPLETED]
    assert completed
    assert LessonOfficialEntry.objects.filter(lesson__in=completed).count() == len(completed)
    # past window only holds terminal statuses; future only scheduled/cancelled
    for lesson in lessons:
        if lesson.starts_at < now:
            assert lesson.status in {
                DrivingLessonStatus.COMPLETED,
                DrivingLessonStatus.CANCELLED,
                DrivingLessonStatus.NO_SHOW,
            }
        else:
            assert lesson.status in {
                DrivingLessonStatus.SCHEDULED,
                DrivingLessonStatus.CANCELLED,
            }


def test_background_locks_only_entries_both_people_signed():
    school, now, _instructors, _lessons = _seed_background_layer()
    settle_background_documentation(school=school, now=now)

    locked = LessonOfficialEntry.objects.filter(
        school=school, status=LessonOfficialEntryStatus.LOCKED
    )
    assert locked.exists()
    assert not locked.filter(
        Q(instructor_signed_at__isnull=True) | Q(student_signed_at__isnull=True)
    ).exists()
