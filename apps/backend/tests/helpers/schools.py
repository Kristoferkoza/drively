"""Factories for school API tests, in plain Django ORM rather than factory_boy."""

import itertools
from datetime import date, datetime, time, timedelta

from django.contrib.auth import get_user_model
from django.utils import timezone

from apps.licensing.models import LicenseCategory
from apps.payments.seller_accounts import (
    approve_school_seller_account,
    submit_school_company_data,
)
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
    SchoolStaffDataScope,
    SchoolStaffMembership,
    SchoolVehicle,
)
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from apps.schools.selectors.students import get_school_student_detail_queryset
from apps.users.legal import CURRENT_PRIVACY_VERSION, CURRENT_TERMS_VERSION


def create_user(email="driver@example.com", **extra_fields):
    """Create an email-verified user who has accepted the current documents, an account somebody
    could really sign in as; without the consents the default permission gate refuses everything.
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
    """Create a driving school with stable default contact data, not approved to take money:
    approval comes through onboarding, and a test that sells calls
    `approve_school_seller_account` itself.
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
    """Put ``user`` on ``school``'s staff with exactly ``permissions``, positional because the role
    is usually the subject. ``data_scope`` defaults to what the migration derived from the map;
    a test about reach passes it explicitly.
    """
    extra_fields.setdefault("data_scope", _scope_matching_permissions(permissions))
    return SchoolStaffMembership.objects.create(
        user=user,
        school=school,
        permissions=permissions,
        **extra_fields,
    )


def load_student_card(enrollment):
    """``enrollment`` as the student card reads it, counts and prefetched lists included."""
    reader, _created = get_user_model().objects.get_or_create(
        email=f"card-reader-{enrollment.school_id}@example.com"
    )
    membership, _created = SchoolStaffMembership.objects.get_or_create(
        user=reader,
        school=enrollment.school,
        defaults={"permissions": {}, "data_scope": SchoolStaffDataScope.SCHOOL},
    )
    return get_school_student_detail_queryset(membership).get(pk=enrollment.pk)


# The tiers migration 0119 used for existing memberships, so fixtures land where real ones
# did; not imported, because the functions that computed them are gone on purpose.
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
    """Put a car in ``school``'s fleet; the make defaults, so a fixture says something only when
    the car is what the test is about.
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
    """A school that has finished onboarding and may take money, for tests whose subject is a
    purchase rather than the onboarding rule.
    """
    school = create_school(name)
    approve_school_for_sale(school)
    return school


def approve_school_for_sale(school):
    """Company data given and approved: the onboarding a purchase test is not about."""
    submit_school_company_data(
        school=school,
        tax_id="5272559528",
        registry_id="123456785",
        bank_account="PL17105014451000000098765430",
    )
    return approve_school_seller_account(school)


def give_public_reviews(school, *ratings: int, category_code: str = "B"):
    """Public reviews whose average is the school's public rating, which is counted from reviews."""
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


def get_next_october_fold():
    """Return the next last Sunday of October after today, the night Europe/Warsaw repeats
    02:00-03:00, so a lesson placed in that hour is still in the future."""
    year = timezone.localdate().year
    while True:
        fold = date(year, 10, 31)
        fold -= timedelta(days=(fold.weekday() + 1) % 7)
        if fold > timezone.localdate():
            return fold
        year += 1


def create_lesson_fixture(*, starts_at=None):
    """Create a complete scheduled lesson fixture: student, instructor, school, enrollment,
    instructor membership and lesson. `starts_at` defaults to the near future; a test that
    closes the lesson passes `starts_at=get_past_lesson_start()`.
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
    """Put one lesson in the calendar: scheduled and ninety minutes unless the test says
    otherwise; anything passed in wins.
    """
    starts_at = fields.get("starts_at")
    defaults = {"status": DrivingLessonStatus.SCHEDULED}
    if starts_at is not None:
        defaults["ends_at"] = starts_at + timedelta(minutes=90)
    return DrivingLesson.objects.create(**{**defaults, **fields})
