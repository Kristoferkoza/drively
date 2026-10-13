from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.common.aware_datetimes import to_real_utc
from apps.licensing.models import LicenseCategory

from ..models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    DrivingLessonTopic,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..permissions import has_school_permission
from ..selectors.object_scope import instructor_within_branch_scope, visible_to
from ..selectors.service_orders import (
    get_active_school_hour_balances,
    get_scoped_active_hour_balances,
)
from ..selectors.vehicles import get_bookable_school_vehicles, get_scoped_bookable_vehicles
from .availability import create_availability_date_exception
from .availability_slot_fields import is_lesson_within_availability
from .branches import resolve_membership_home_branch
from .course_closure import assert_enrollment_open
from .lesson_conflicts import build_lesson_conflict, get_lesson_conflict_errors
from .lesson_daily_limit import validate_daily_practice_limit
from .lesson_practice_units import (
    calculate_practice_units_from_time_range,
    validate_course_practice_capacity,
    validate_driving_hour_balance_capacity,
)


def get_schedule_payload_value(data, field_name, lesson, fallback):
    if field_name in data:
        return data[field_name]
    if lesson is not None:
        return fallback(lesson)
    return None


def _staff_viewer(membership):
    """The membership whose reach narrows a lookup, or None for the learner.

    The learner's own booking reaches the same resolver with a stand-in that carries the school and nothing else, and staff scope is not the question there: the course is their own and the instructor came off the slot they picked.
    """

    return membership if isinstance(membership, SchoolStaffMembership) else None


def resolve_lesson_source(*, membership, enrollment_uuid, driving_hour_balance_uuid, lesson=None):
    school = membership.school
    if bool(enrollment_uuid) == bool(driving_hour_balance_uuid):
        raise ValidationError(
            {"fields": "Wybierz dokładnie jeden typ źródła lekcji: kurs albo saldo godzin."},
            code="lesson_source_ambiguous",
        )

    staff_viewer = _staff_viewer(membership)
    if enrollment_uuid:
        enrollments = CourseEnrollment.objects.filter(school=school)
        # Staff reach the courses the form offers; the course a lesson already
        # has stays reachable, so moving the lesson is not refused over it.
        keeps_course = (
            lesson is not None
            and lesson.enrollment_id is not None
            and str(lesson.enrollment.uuid) == str(enrollment_uuid)
        )
        if staff_viewer is not None and not keeps_course:
            enrollments = visible_to(enrollments, staff_viewer, owner_field="assigned_instructor")
        # A closed course is looked up without the status filter: "not found"
        # would send the front desk hunting for a typo that is not there.
        enrollment = get_object_or_404(
            enrollments.select_related("user", "school"),
            uuid=enrollment_uuid,
        )
        assert_enrollment_open(enrollment)
        if enrollment.status != CourseEnrollmentStatus.ACTIVE:
            raise ValidationError(
                {"detail": "Kurs nie jest aktywny, nie można zaplanować jazdy."},
                code="course_inactive",
            )
        return enrollment, None, enrollment.user

    # The learner's stand-in has no reach to narrow by; staff reach as far as
    # the order the balance came from.
    balances = (
        get_active_school_hour_balances(school)
        if staff_viewer is None
        else get_scoped_active_hour_balances(staff_viewer)
    )
    balance = get_object_or_404(
        balances.select_for_update(of=("self",))
        .select_related("school", "service")
        .prefetch_related("service__categories"),
        uuid=driving_hour_balance_uuid,
    )
    if balance.available_units <= 0:
        raise ValidationError(
            "Saldo godzin jazdy zostało już wykorzystane.", code="balance_used_up"
        )
    return None, balance, balance.user


def validate_lesson_category(*, category, enrollment, driving_hour_balance):
    if enrollment is not None and enrollment.category != category.code:
        raise ValidationError(
            "Kategoria lekcji musi być zgodna z kategorią kursu.", code="category_mismatches_course"
        )

    if driving_hour_balance is None:
        return

    if driving_hour_balance.category_id and driving_hour_balance.category_id != category.id:
        raise ValidationError(
            "Kategoria lekcji musi być zgodna z saldem godzin.", code="category_mismatches_balance"
        )

    service_category_codes = set(
        driving_hour_balance.service.categories.values_list("code", flat=True)
    )
    if service_category_codes and category.code not in service_category_codes:
        raise ValidationError(
            "Usługa nie obejmuje wybranej kategorii prawa jazdy.", code="category_not_in_service"
        )


def resolve_scheduled_lesson_payload(
    membership,
    data,
    lesson=None,
    *,
    include_conflict_details=False,
    allow_backdated=False,
):
    school = membership.school
    enrollment_uuid = get_schedule_payload_value(
        data,
        "enrollmentUuid",
        lesson,
        lambda item: item.enrollment.uuid if item.enrollment_id else None,
    )
    driving_hour_balance_uuid = get_schedule_payload_value(
        data,
        "drivingHourBalanceUuid",
        lesson,
        lambda item: item.driving_hour_balance.uuid if item.driving_hour_balance_id else None,
    )
    instructor_uuid = get_schedule_payload_value(
        data,
        "instructorUuid",
        lesson,
        lambda item: item.instructor.user.uuid if item.instructor_id else None,
    )
    vehicle_uuid = get_schedule_payload_value(
        data,
        "vehicleUuid",
        lesson,
        lambda item: item.vehicle.uuid if item.vehicle_id else None,
    )
    category_code = get_schedule_payload_value(
        data,
        "category",
        lesson,
        lambda item: item.category.code,
    )
    starts_at = get_schedule_payload_value(
        data,
        "startsAt",
        lesson,
        lambda item: item.starts_at,
    )
    ends_at = get_schedule_payload_value(
        data,
        "endsAt",
        lesson,
        lambda item: item.ends_at,
    )
    topic = (
        get_schedule_payload_value(
            data,
            "topic",
            lesson,
            lambda item: item.topic,
        )
        or DrivingLessonTopic.GENERAL
    )
    start_location = (
        get_schedule_payload_value(
            data,
            "startLocation",
            lesson,
            lambda item: item.start_location,
        )
        or ""
    ).strip()
    start_location_note = (
        get_schedule_payload_value(
            data,
            "startLocationNote",
            lesson,
            lambda item: item.start_location_note,
        )
        or ""
    ).strip()

    missing_fields = [
        label
        for label, value in (
            ("instructorUuid", instructor_uuid),
            ("vehicleUuid", vehicle_uuid),
            ("category", category_code),
            ("startsAt", starts_at),
            ("endsAt", ends_at),
        )
        if value in (None, "")
    ]
    if missing_fields:
        raise ValidationError(
            {"fields": f"Brak wymaganych pól: {', '.join(missing_fields)}."}, code="fields_missing"
        )

    # Compare on the real UTC instant, not the Europe/Warsaw wall clock:
    # both values share one tzinfo instance, so a naive `<=` here ignores
    # `fold` and misreads the autumn DST hour (apps/common/aware_datetimes.py).
    if to_real_utc(ends_at) <= to_real_utc(starts_at):
        raise ValidationError(
            "Godzina zakończenia musi być późniejsza niż rozpoczęcia.", code="end_before_start"
        )
    # `allow_backdated` is a caller opt-in, never a default, so the other three
    # callers refuse a past start by construction rather than by remembering to.
    if not allow_backdated and starts_at <= timezone.now():
        raise ValidationError(
            "Lekcję można zaplanować wyłącznie w przyszłości.", code="lesson_must_be_in_future"
        )

    enrollment, driving_hour_balance, student_user = resolve_lesson_source(
        membership=membership,
        enrollment_uuid=enrollment_uuid,
        driving_hour_balance_uuid=driving_hour_balance_uuid,
        lesson=lesson,
    )
    category = get_object_or_404(LicenseCategory, code=category_code, is_active=True)
    validate_lesson_category(
        category=category,
        enrollment=enrollment,
        driving_hour_balance=driving_hour_balance,
    )

    # Lock the instructor and the vehicle so the check and the insert are
    # serialized: two parallel writes give one success and one readable
    # conflict instead of a double booking. A no-op on the SQLite lane.
    instructor = get_object_or_404(
        SchoolStaffMembership.objects.select_for_update(of=("self",)).select_related("user"),
        school=school,
        user__uuid=instructor_uuid,
        status=SchoolStaffMembershipStatus.ACTIVE,
    )
    if not has_school_permission(instructor, "canTeachLessons"):
        raise ValidationError(
            "Wybrany pracownik nie ma uprawnień instruktora.", code="not_an_instructor"
        )
    if category.code not in instructor.categories:
        raise ValidationError(
            {
                "conflicts": [
                    build_lesson_conflict(
                        "instructorUuid",
                        "Instruktor nie prowadzi lekcji dla wybranej kategorii.",
                    )
                ]
            },
            code="instructor_category_mismatch",
        )

    staff_viewer = _staff_viewer(membership)
    vehicles = (
        get_bookable_school_vehicles(school)
        if staff_viewer is None
        else get_scoped_bookable_vehicles(staff_viewer)
    )
    vehicle = get_object_or_404(
        vehicles.select_for_update(of=("self",)).select_related("license_category"),
        uuid=vehicle_uuid,
    )
    if vehicle.license_category_id != category.id:
        raise ValidationError(
            {
                "conflicts": [
                    build_lesson_conflict(
                        "vehicleUuid",
                        "Pojazd musi obsługiwać kategorię wybranej lekcji.",
                    )
                ]
            },
            code="vehicle_category_mismatch",
        )

    practice_units = calculate_practice_units_from_time_range(starts_at, ends_at)
    validate_course_practice_capacity(
        enrollment=enrollment,
        practice_units=practice_units,
        excluded_lesson=lesson,
    )
    validate_driving_hour_balance_capacity(
        balance=driving_hour_balance,
        practice_units=practice_units,
        excluded_lesson=lesson,
    )

    if not is_lesson_within_availability(school, instructor, starts_at, ends_at):
        # Outside availability the caller may extend the schedule, the recovery the calendar drag
        # offers, but only with a reach that includes the instructor: booking crosses branches,
        # adding hours to somebody's week does not.
        may_extend = staff_viewer is None or instructor_within_branch_scope(
            staff_viewer, instructor
        )
        if data.get("extendAvailability", False) and may_extend:
            local_start = timezone.localtime(starts_at)
            local_end = timezone.localtime(ends_at)
            # An extra availability is one range on one day; across midnight, or in the hour the
            # clocks repeat in October, the wall-clock end is not after the start.
            if local_start.date() != local_end.date() or local_end.time() <= local_start.time():
                raise ValidationError(
                    {
                        "availability": [
                            "Dostępność dodasz tylko dla jazdy, która zaczyna się i kończy "
                            "tego samego dnia w jednym ciągu godzin. Wybierz inny termin."
                        ]
                    },
                    code="availability_extension_unsupported",
                )
            create_availability_date_exception(
                school,
                instructor,
                {
                    "date": local_start.date(),
                    "starts_at": local_start.time(),
                    "ends_at": local_end.time(),
                    "is_available": True,
                    "note": "Dostępność dodana przy zapisie jazdy.",
                },
            )
        else:
            raise ValidationError(
                {"availability": ["Termin jest poza dostępnością instruktora."]},
                code="outside_instructor_availability",
            )

    conflict_errors = get_lesson_conflict_errors(
        school=school,
        starts_at=starts_at,
        ends_at=ends_at,
        enrollment=enrollment,
        driving_hour_balance=driving_hour_balance,
        student_user=student_user,
        instructor=instructor,
        vehicle=vehicle,
        excluded_lesson=lesson,
        include_conflict_details=include_conflict_details,
        viewer_membership=membership,
    )
    if conflict_errors:
        raise ValidationError({"conflicts": conflict_errors}, code="lesson_conflict")

    # After the collision checks on purpose: a slot the learner, instructor or
    # vehicle already holds is the more specific refusal, and the daily cap only
    # means something for a slot that is otherwise free.
    validate_daily_practice_limit(
        school=school,
        student_user=student_user,
        category=category,
        enrollment=enrollment,
        driving_hour_balance=driving_hour_balance,
        starts_at=starts_at,
        practice_units=practice_units,
        excluded_lesson=lesson,
    )

    return {
        "enrollment": enrollment,
        "driving_hour_balance": driving_hour_balance,
        "school": school,
        "instructor": instructor,
        # Set here rather than at five call sites, two of which have no staff
        # membership, and read off the instructor because a lesson happens where
        # the instructor works, not where it was typed in.
        "branch": resolve_membership_home_branch(instructor),
        "vehicle": vehicle,
        "category": category,
        "starts_at": starts_at,
        "ends_at": ends_at,
        "practice_units": practice_units,
        "topic": topic,
        "start_location": start_location,
        "start_location_note": start_location_note,
    }
