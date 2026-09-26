"""Reusable factories for school API tests.

The helpers intentionally use plain Django ORM calls instead of factory_boy so
that the test suite keeps the same dependency footprint while avoiding repeated
setup code in large school-related test modules.
"""

import itertools
from datetime import date, datetime, time, timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone

from apps.licensing.models import LicenseCategory
from apps.payments.seller_accounts import approve_school_seller_account
from apps.schools.models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    DrivingLesson,
    DrivingLessonStatus,
    DrivingSchool,
    InstructorAvailabilitySlot,
    InstructorBookableLessonSlot,
    SchoolReview,
    SchoolReviewStatus,
    SchoolStaffMembership,
    SchoolVehicle,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.users.legal import CURRENT_PRIVACY_VERSION, CURRENT_TERMS_VERSION


def create_user(email="driver@example.com", **extra_fields):
    """Create an email-verified user who has accepted the current documents.

    Both halves are the same idea: the fixture is an account somebody could
    really be signed in as. Without the consent versions the gate in
    DEFAULT_PERMISSION_CLASSES refuses every request (L26-OPER-08).
    """
    defaults = {
        "email_verified_at": timezone.now(),
        "terms_accepted_at": timezone.now(),
        "terms_accepted_version": CURRENT_TERMS_VERSION,
        "privacy_accepted_at": timezone.now(),
        "privacy_accepted_version": CURRENT_PRIVACY_VERSION,
    }
    defaults["password"] = "StrongPass123!"
    return get_user_model().objects.create_user(
        email=email,
        **{**defaults, **extra_fields},
    )


def create_school(name="OSK AutoStart"):
    """Create a driving school with stable default contact data.

    Deliberately not approved to take money. A school reaches that state through
    onboarding and a human (`L26-PAY-02`), and one test asserts that merely
    reading a school's finances does not bring its billing account into
    existence, which approving here would defeat. A test that sells calls
    `approve_school_seller_account` itself, which also says out loud that
    selling is what the test is about.
    """
    return DrivingSchool.objects.create(
        name=name,
        city="Kraków",
        street="ul. Karmelicka 12",
        postal_code="31-128",
        phone="+48 12 345 67 89",
        email="kontakt@example.com",
    )


def create_membership(user, school, permissions, **extra_fields):
    """Put ``user`` on ``school``'s staff with exactly ``permissions``.

    The permission list is positional on purpose. Nearly four hundred tests
    wrote this call out, and in almost every one of them the role is the subject:
    the same request answered differently for a manager, an instructor and an
    office worker. A default would let a test ask about a role it never named.

    ``data_scope`` defaults to what the migration would have derived from the
    same permission map, so a test that only needs a working manager gets one
    without restating a field it is not asking about. A test whose subject *is*
    reach passes ``data_scope=`` explicitly, and should: the map no longer
    decides it in production either.
    """
    extra_fields.setdefault("data_scope", _scope_matching_permissions(permissions))
    return SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions=permissions,
        **extra_fields,
    )


# The same tiers migration 0119 used to convert existing memberships, kept here
# so fixtures land where their real counterparts did. Not imported from
# ``apps.schools.permissions``: the functions that computed these are gone, and
# reviving them for tests would resurrect the very coupling this removed.
_OWNER_KEYS = (
    "canManageStaff",
    "canManageStaffPermissions",
    "canManageFinances",
    "canEditSchoolSettings",
    "canManageLessons",
)
_MANAGER_KEYS = ("canManageStaff", "canManageFinances", "canEditSchoolSettings")
_OFFICE_KEYS = ("canManageStudents", "canManageDocuments", "canManageLessons")


def _scope_matching_permissions(permissions):
    permissions = permissions or {}
    if all(permissions.get(key) for key in _OWNER_KEYS):
        return SchoolStaffDataScope.SCHOOL
    if any(permissions.get(key) for key in _MANAGER_KEYS):
        return SchoolStaffDataScope.SCHOOL
    if any(permissions.get(key) for key in _OFFICE_KEYS):
        return SchoolStaffDataScope.SCHOOL
    return SchoolStaffDataScope.OWN


_VEHICLE_PLATES = itertools.count(1)


def create_vehicle(
    school,
    license_category,
    *,
    brand="Toyota",
    model="Yaris",
    year=2025,
    **extra_fields,
):
    """Put a car in ``school``'s fleet.

    The make defaults to the one thirty tests already used, so a fixture says
    something only when the car itself is what the test is about (a second
    vehicle to tell apart, an expiring document, a branch).
    """
    # Required and unique per school, and no test is about its value.
    extra_fields.setdefault("registration_number", f"TEST {next(_VEHICLE_PLATES)}")
    return SchoolVehicle.objects.create(
        school=school,
        license_category=license_category,
        brand=brand,
        model=model,
        year=year,
        **extra_fields,
    )


def create_selling_school(name="OSK AutoStart"):
    """A school that has finished onboarding and may take money.

    For tests whose subject is a purchase. Without the approval the checkout
    refuses the sale (`L26-PAY-02`) and the test would be asserting the
    onboarding rule instead of its own subject.
    """
    school = create_school(name)
    approve_school_seller_account(school)
    return school


def give_public_reviews(school, *ratings: int, category_code: str = "B"):
    """Public reviews whose average is the school's public rating.

    The rating is counted from reviews now, so a test that wants a school to
    score 4.5 gives it a four and a five instead of writing 4.5 into a column
    nothing maintained.
    """
    category = LicenseCategory.objects.get(code=category_code)

    return [
        SchoolReview.objects.create(
            school=school,
            category=category,
            author_name=f"Kursant {index + 1}",
            rating=rating,
            status=SchoolReviewStatus.PUBLIC,
        )
        for index, rating in enumerate(ratings)
    ]


def get_category(code="B"):
    """Return an active license category used by school test fixtures."""
    return LicenseCategory.objects.get(code=code)


def create_weekly_availability(
    school,
    instructor=None,
    start=time(8, 0),
    end=time(18, 0),
):
    """Create Monday-Friday availability slots for a school or instructor."""
    for weekday in range(5):
        InstructorAvailabilitySlot.objects.create(
            school=school,
            instructor=instructor,
            weekday=weekday,
            starts_at=start,
            ends_at=end,
            is_available=True,
        )


def create_bookable_lesson_slot(
    school,
    instructor,
    *,
    date_value=None,
    start=time(10, 0),
    end=time(11, 30),
    note="",
):
    if date_value is None:
        date_value = get_next_available_lesson_start().date()
    return InstructorBookableLessonSlot.objects.create(
        school=school,
        instructor=instructor,
        date=date_value,
        starts_at=start,
        ends_at=end,
        note=note,
    )


def get_next_available_lesson_start(days_ahead=1):
    """Return a weekday-aware lesson start timestamp."""
    target_date = timezone.localdate() + timedelta(days=days_ahead)
    while target_date.weekday() >= 5:
        target_date += timedelta(days=1)
    return timezone.make_aware(datetime.combine(target_date, time(10, 0)))


def get_past_lesson_start(hours_ago=2):
    """Return a lesson start timestamp far enough in the past that the lesson
    has already ended too (lessons in this suite run 90 minutes)."""
    return timezone.now() - timedelta(hours=hours_ago)


def create_lesson_fixture(*, starts_at=None):
    """Create a complete scheduled lesson fixture.

    Returns student user, instructor user, school, enrollment, instructor
    membership and the scheduled lesson, matching the tuple shape used by the
    existing lesson API tests.

    `starts_at` defaults to a near-future slot, matching most tests that
    schedule, reschedule or cancel a lesson. Tests that close it (complete /
    no-show) need a lesson that has already started (QA-WEB-011) and should
    pass `starts_at=get_past_lesson_start()`.
    """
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
    enrollment = create_enrollment(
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
        registration_number=f"TEST {next(_VEHICLE_PLATES)}",
    )
    starts_at = starts_at or get_next_available_lesson_start()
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


def create_enrollment(**fields):
    """Put a learner on a course of one school.

    The three fields every call used to repeat are defaults here, so a new
    required column on the model is one edit rather than one per test file.
    """
    defaults = {
        "category": "B",
        "course_label": "Kurs kat. B",
        "status": CourseEnrollmentStatus.ACTIVE,
    }
    return CourseEnrollment.objects.create(**{**defaults, **fields})


def create_driving_lesson(**fields):
    """Put one lesson in the calendar.

    Two fields nearly every call repeated are defaults here: a lesson is
    scheduled unless the test is about another state, and it lasts the ninety
    minutes the product books by default. Anything passed in still wins.
    """
    starts_at = fields.get("starts_at")
    defaults = {"status": DrivingLessonStatus.SCHEDULED}
    if starts_at is not None:
        defaults["ends_at"] = starts_at + timedelta(minutes=90)
    return DrivingLesson.objects.create(**{**defaults, **fields})
