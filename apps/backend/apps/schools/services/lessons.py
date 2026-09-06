from datetime import timedelta
from decimal import Decimal

from django.db import transaction
from django.db.models import Q, Sum
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from apps.common.aware_datetimes import to_real_utc
from apps.common.panel_urls import school_upcoming_lessons_url
from apps.licensing.models import LicenseCategory
from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

from ..models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    DrivingHourBalance,
    DrivingHourBalanceStatus,
    DrivingLesson,
    DrivingLessonStatus,
    DrivingLessonTopic,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from ..permissions import has_school_permission
from ..presenters.users import get_user_display_name
from ..selectors.lessons import apply_instructor_lesson_scope
from .availability import create_availability_date_exception, is_lesson_within_availability
from .branches import resolve_membership_home_branch
from .course_closure import assert_enrollment_open
from .lesson_daily_limit import validate_daily_practice_limit
from .lesson_statuses import ACTIVE_LESSON_PROPOSAL_STATUSES
from .readiness.payload import format_hours_pl

LESSON_PROPOSAL_CONFIRMATION_WINDOW = timedelta(hours=24)


def get_lesson_confirmation_deadline(lesson):
    return lesson.starts_at - LESSON_PROPOSAL_CONFIRMATION_WINDOW


def get_student_response_lesson_statuses():
    return ACTIVE_LESSON_PROPOSAL_STATUSES


def validate_lesson_proposal_start(starts_at):
    if starts_at <= timezone.now() + LESSON_PROPOSAL_CONFIRMATION_WINDOW:
        raise ValidationError("Propozycja jazdy musi zaczynać się później niż 24 godziny od teraz.")


def can_complete_driving_lesson(membership, lesson):
    if has_school_permission(membership, "canManageLessons"):
        return True
    return bool(
        has_school_permission(membership, "canTeachLessons")
        and lesson.instructor_id
        and lesson.instructor_id == membership.id
    )


def can_manage_driving_lesson(membership, lesson):
    return has_school_permission(membership, "canManageLessons")


def can_mark_driving_lesson_no_show(membership, lesson):
    return can_complete_driving_lesson(membership, lesson)


def update_enrollment_next_lesson(enrollment):
    if enrollment is None:
        return
    next_lesson = (
        enrollment.driving_lessons.filter(
            status=DrivingLessonStatus.SCHEDULED,
            starts_at__gt=timezone.now(),
        )
        .order_by("starts_at", "id")
        .first()
    )
    enrollment.next_lesson_at = next_lesson.starts_at if next_lesson else None
    enrollment.save(update_fields=["next_lesson_at", "updated_at"])


@transaction.atomic
def expire_unconfirmed_lesson_proposals(*, now=None):
    now = now or timezone.now()
    cutoff = now + LESSON_PROPOSAL_CONFIRMATION_WINDOW
    lessons = list(
        DrivingLesson.objects.select_for_update(of=("self",))
        .select_related(
            "category",
            "enrollment",
            "enrollment__user",
            "driving_hour_balance",
            "driving_hour_balance__user",
            "instructor",
            "instructor__user",
            "school",
        )
        .filter(
            status=DrivingLessonStatus.PROPOSED,
            starts_at__lte=cutoff,
        )
        .order_by("starts_at", "id")
    )

    # Every read path calls this before listing, so in a request it sweeps
    # schools the caller has nothing to do with. That was harmless until the
    # tenant floor reached enrollments: the lesson row is readable, the learner
    # behind it is not, and expiring a proposal whose student we cannot name
    # means cancelling silently and notifying nobody. The global pass belongs
    # to `manage.py expire_lesson_proposals`, which runs as the owner outside
    # any request and sees all of them (L26-SEC-09).
    lessons = [lesson for lesson in lessons if lesson.get_student() is not None]

    for lesson in lessons:
        lesson.status = DrivingLessonStatus.EXPIRED
        lesson.cancellation_reason = (
            "Propozycja wygasła, bo nie została potwierdzona przez kursanta "
            "do 24 godzin przed startem."
        )
        lesson.cancelled_at = now
        lesson.save(
            update_fields=[
                "status",
                "cancellation_reason",
                "cancelled_at",
                "updated_at",
            ]
        )
        create_lesson_notification(
            lesson,
            UserNotificationType.LESSON_PROPOSAL_EXPIRED,
            "Propozycja jazdy wygasła",
            (
                f"Propozycja jazdy w {lesson.school.name} na "
                f"{build_lesson_time_label(lesson)} wygasła, bo nie została "
                "potwierdzona na czas."
            ),
        )
        create_staff_lesson_notification(
            lesson,
            UserNotificationType.LESSON_PROPOSAL_EXPIRED,
            "Propozycja jazdy wygasła",
            (f"Kursant nie potwierdził propozycji jazdy na {build_lesson_time_label(lesson)}."),
        )

    return lessons


def get_scheduled_driving_hour_units(balance, *, excluded_lesson=None):
    queryset = balance.driving_lessons.filter(status__in=ACTIVE_LESSON_PROPOSAL_STATUSES)
    if excluded_lesson is not None and excluded_lesson.pk:
        queryset = queryset.exclude(pk=excluded_lesson.pk)
    return queryset.aggregate(total=Sum("practice_units"))["total"] or Decimal("0.00")


def get_bookable_driving_hour_units(balance, *, excluded_lesson=None):
    return max(
        balance.available_units
        - get_scheduled_driving_hour_units(
            balance,
            excluded_lesson=excluded_lesson,
        ),
        Decimal("0.00"),
    )


def get_scheduled_course_practice_units(enrollment, *, excluded_lesson=None):
    queryset = enrollment.driving_lessons.filter(status__in=ACTIVE_LESSON_PROPOSAL_STATUSES)
    if excluded_lesson is not None and excluded_lesson.pk:
        queryset = queryset.exclude(pk=excluded_lesson.pk)
    return queryset.aggregate(total=Sum("practice_units"))["total"] or Decimal("0.00")


def get_bookable_course_practice_units(enrollment, *, excluded_lesson=None):
    return max(
        enrollment.practice_required
        - enrollment.practice_done
        - get_scheduled_course_practice_units(
            enrollment,
            excluded_lesson=excluded_lesson,
        ),
        Decimal("0.00"),
    )


def get_no_show_course_practice_units(enrollment):
    return enrollment.driving_lessons.filter(status=DrivingLessonStatus.NO_SHOW).aggregate(
        total=Sum("practice_units")
    )["total"] or Decimal("0.00")


def get_forfeited_course_practice_units(enrollment):
    return enrollment.driving_lessons.filter(
        status=DrivingLessonStatus.CANCELLED,
        hours_forfeited=True,
    ).aggregate(total=Sum("practice_units"))["total"] or Decimal("0.00")


def get_used_course_practice_units(enrollment):
    """Course practice hours that are permanently gone.

    Completed lessons consume hours; a no-show and a late student cancellation
    (`hours_forfeited`) are lost as well. Ordinary cancellations release the
    hour back into the bookable pool, so they are intentionally excluded from
    used hours; only realized and forfeited hours count here.
    """
    return (
        enrollment.practice_done
        + get_no_show_course_practice_units(enrollment)
        + get_forfeited_course_practice_units(enrollment)
    )


def validate_course_practice_capacity(
    *,
    enrollment,
    practice_units,
    excluded_lesson=None,
):
    if enrollment is None:
        return

    bookable_units = get_bookable_course_practice_units(
        enrollment,
        excluded_lesson=excluded_lesson,
    )
    if practice_units > bookable_units:
        raise ValidationError(
            {
                "practiceUnits": (
                    "Limit godzin praktyki w kursie nie wystarcza na zaplanowanie lekcji. "
                    f"Dostępne do zaplanowania: {format_hours_pl(bookable_units)}."
                )
            }
        )


def calculate_practice_units_from_time_range(starts_at, ends_at):
    # Subtract on the real UTC instant: two Europe/Warsaw-zoned datetimes
    # share one tzinfo instance, so a naive subtraction here ignores `fold`
    # and misreads the autumn DST hour (apps/common/aware_datetimes.py).
    duration_seconds = Decimal(str((to_real_utc(ends_at) - to_real_utc(starts_at)).total_seconds()))
    return (duration_seconds / Decimal("3600")).quantize(Decimal("0.01"))


def create_lesson_notification(lesson, notification_type, title, message):
    student = lesson.get_student()
    if student is None:
        return

    action_url = "/profil/platnosci"
    action_label = "Zobacz usługę"
    if lesson.enrollment_id:
        action_url = f"/moje-kursy/{lesson.enrollment.uuid}"
        action_label = "Zobacz kurs"

    create_user_notification(
        user=student,
        notification_type=notification_type,
        title=title,
        message=message,
        status=UserNotificationStatus.INFO,
        priority=UserNotificationPriority.MEDIUM,
        school_name=lesson.school.name,
        action_url=action_url,
        action_label=action_label,
    )


def create_staff_lesson_notification(lesson, notification_type, title, message):
    if not lesson.instructor_id:
        return

    create_user_notification(
        user=lesson.instructor.user,
        notification_type=notification_type,
        title=title,
        message=message,
        status=UserNotificationStatus.INFO,
        priority=UserNotificationPriority.MEDIUM,
        school_name=lesson.school.name,
        action_url=school_upcoming_lessons_url(lesson.school),
        action_label="Zobacz plan",
    )


def build_lesson_time_label(lesson):
    start = timezone.localtime(lesson.starts_at)
    end = timezone.localtime(lesson.ends_at)
    return f"{start:%d.%m.%Y} w godzinach {start:%H:%M}-{end:%H:%M}"


def build_lesson_conflict(field, message):
    return {
        "field": field,
        "message": message,
    }


def _describe_conflicting_lesson_student(lesson):
    student = lesson.get_student()
    if student is None:
        return "Kursant nieprzypisany"
    return get_user_display_name(student)


def _describe_conflicting_lesson_instructor(lesson):
    if lesson.instructor_id is None:
        return "Instruktor nieprzypisany"
    return get_user_display_name(lesson.instructor.user)


def _describe_conflict_vehicle(vehicle):
    # QA-WEB-074/QA-WEB-069: the plate is what tells apart two vehicles of the
    # same brand and model, which "brand model" alone (the convention used on
    # the vehicle option list, `lesson_options.py`) cannot.
    label = f"{vehicle.brand} {vehicle.model}"
    return f"{label} {vehicle.registration_number}" if vehicle.registration_number else label


def _conflict_details_visible(lesson, viewer_membership):
    """Whether naming `lesson`'s own counterpart to `viewer_membership` is safe.

    QA-SEC-002 (found in security review of QA-WEB-074): the office scope is
    per-branch, not just per-school, so a branch-scoped member could otherwise
    force a conflict against another branch's vehicle or instructor and read
    that branch's student/instructor name out of the resulting error, a
    lesson they could never open directly. `viewer_membership` is only ever a
    real `SchoolStaffMembership` from an office call site; the two
    self-service call sites never request details in the first place (see
    `get_lesson_conflict_errors`), so the `isinstance` guard is a defensive
    backstop, not the primary gate.
    """
    if not isinstance(viewer_membership, SchoolStaffMembership):
        return False
    return apply_instructor_lesson_scope(
        DrivingLesson.objects.filter(pk=lesson.pk), viewer_membership
    ).exists()


def get_lesson_conflict_errors(
    *,
    school,
    starts_at,
    ends_at,
    enrollment,
    driving_hour_balance,
    student_user,
    instructor,
    vehicle,
    excluded_lesson=None,
    include_conflict_details=False,
    viewer_membership=None,
):
    """Find the lesson(s) the requested slot collides with.

    `include_conflict_details` names the blocking lesson's own time and
    counterpart in the message (QA-WEB-074: the office otherwise gets a bare
    "already taken" with nothing to act on). It defaults to off because this
    function also runs for a student's own self-service booking and reschedule
    (`student_lesson_booking.py`, `student_lesson_changes.py`): naming another
    student there would leak that student's identity to a peer who has no
    business seeing it. Only office call sites, where the acting membership
    already has visibility of its own branch's schedule, pass it True, and even
    then `viewer_membership` narrows the detail to what that membership's own
    branch scope may see (`_conflict_details_visible`); the block itself stays
    school-wide regardless, a branch-A office must still be refused a
    branch-B vehicle or instructor that is genuinely busy.
    """
    queryset = DrivingLesson.objects.filter(
        school=school,
        status__in=ACTIVE_LESSON_PROPOSAL_STATUSES,
        starts_at__lt=ends_at,
        ends_at__gt=starts_at,
    ).select_related(
        "instructor__user",
        "enrollment__user",
        "driving_hour_balance__user",
    )
    if excluded_lesson is not None and excluded_lesson.pk:
        queryset = queryset.exclude(pk=excluded_lesson.pk)

    errors = []
    if student_user:
        conflicting_lesson = (
            queryset.filter(
                Q(enrollment__user=student_user) | Q(driving_hour_balance__user=student_user)
            )
            .order_by("starts_at", "id")
            .first()
        )
        if conflicting_lesson is not None:
            message = "Kursant ma już zaplanowaną lekcję w tym terminie."
            if include_conflict_details and _conflict_details_visible(
                conflicting_lesson, viewer_membership
            ):
                message = (
                    "Kursant ma już zaplanowaną jazdę "
                    f"{build_lesson_time_label(conflicting_lesson)} "
                    f"z instruktorem {_describe_conflicting_lesson_instructor(conflicting_lesson)}."
                )
            errors.append(
                build_lesson_conflict(
                    "drivingHourBalanceUuid" if driving_hour_balance else "enrollmentUuid",
                    message,
                )
            )
    if instructor:
        conflicting_lesson = (
            queryset.filter(instructor=instructor).order_by("starts_at", "id").first()
        )
        if conflicting_lesson is not None:
            message = "Instruktor ma już zaplanowaną lekcję w tym terminie."
            if include_conflict_details and _conflict_details_visible(
                conflicting_lesson, viewer_membership
            ):
                message = (
                    "Instruktor ma już zaplanowaną jazdę "
                    f"{build_lesson_time_label(conflicting_lesson)} "
                    f"z kursantem {_describe_conflicting_lesson_student(conflicting_lesson)}."
                )
            errors.append(build_lesson_conflict("instructorUuid", message))
    if vehicle:
        conflicting_lesson = queryset.filter(vehicle=vehicle).order_by("starts_at", "id").first()
        if conflicting_lesson is not None:
            message = "Pojazd jest już zajęty w tym terminie."
            if include_conflict_details and _conflict_details_visible(
                conflicting_lesson, viewer_membership
            ):
                message = (
                    f"{_describe_conflict_vehicle(vehicle)} ma już zaplanowaną jazdę "
                    f"{build_lesson_time_label(conflicting_lesson)} "
                    f"z kursantem {_describe_conflicting_lesson_student(conflicting_lesson)}."
                )
            errors.append(build_lesson_conflict("vehicleUuid", message))
    return errors


def get_schedule_payload_value(data, field_name, lesson, fallback):
    if field_name in data:
        return data[field_name]
    if lesson is not None:
        return fallback(lesson)
    return None


def resolve_lesson_source(*, membership, enrollment_uuid, driving_hour_balance_uuid):
    school = membership.school
    if bool(enrollment_uuid) == bool(driving_hour_balance_uuid):
        raise ValidationError(
            {"fields": "Wybierz dokładnie jeden typ źródła lekcji: kurs albo saldo godzin."}
        )

    if enrollment_uuid:
        # A closed course is looked up without the status filter on purpose
        # (L26-KUR-03): "nie znaleziono kursanta" would send the front desk
        # hunting for a typo, when the truth is that the course is finished and
        # its register entry is already written.
        enrollment = get_object_or_404(
            CourseEnrollment.objects.select_related("user", "school"),
            school=school,
            uuid=enrollment_uuid,
        )
        assert_enrollment_open(enrollment)
        if enrollment.status != CourseEnrollmentStatus.ACTIVE:
            raise ValidationError({"detail": "Kurs nie jest aktywny, nie można zaplanować jazdy."})
        return enrollment, None, enrollment.user

    balance = get_object_or_404(
        DrivingHourBalance.objects.select_for_update(of=("self",))
        .select_related("user", "school", "service")
        .prefetch_related("service__categories"),
        school=school,
        uuid=driving_hour_balance_uuid,
        status=DrivingHourBalanceStatus.ACTIVE,
    )
    if balance.available_units <= 0:
        raise ValidationError("Saldo godzin jazdy zostało już wykorzystane.")
    return None, balance, balance.user


def validate_lesson_category(*, category, enrollment, driving_hour_balance):
    if enrollment is not None and enrollment.category != category.code:
        raise ValidationError("Kategoria lekcji musi być zgodna z kategorią kursu.")

    if driving_hour_balance is None:
        return

    if driving_hour_balance.category_id and driving_hour_balance.category_id != category.id:
        raise ValidationError("Kategoria lekcji musi być zgodna z saldem godzin.")

    service_category_codes = set(
        driving_hour_balance.service.categories.values_list("code", flat=True)
    )
    if service_category_codes and category.code not in service_category_codes:
        raise ValidationError("Usługa nie obejmuje wybranej kategorii prawa jazdy.")


def validate_driving_hour_balance_capacity(
    *,
    balance,
    practice_units,
    excluded_lesson=None,
):
    if balance is None:
        return

    bookable_units = get_bookable_driving_hour_units(
        balance,
        excluded_lesson=excluded_lesson,
    )
    if practice_units > bookable_units:
        raise ValidationError(
            {
                "practiceUnits": (
                    "Saldo godzin jazdy nie wystarcza na zaplanowanie lekcji. "
                    f"Dostępne do zaplanowania: {format_hours_pl(bookable_units)}."
                )
            }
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
        raise ValidationError({"fields": f"Brak wymaganych pól: {', '.join(missing_fields)}."})

    # Compare on the real UTC instant, not the Europe/Warsaw wall clock:
    # both values share one tzinfo instance, so a naive `<=` here ignores
    # `fold` and misreads the autumn DST hour (apps/common/aware_datetimes.py).
    if to_real_utc(ends_at) <= to_real_utc(starts_at):
        raise ValidationError("Godzina zakończenia musi być późniejsza niż rozpoczęcia.")
    # QA-WEB-010: `allow_backdated` is a caller opt-in, never a default. Only
    # `record_backdated_school_driving_lesson` passes `True`; the other three
    # callers of this shared function (office reschedule, both student
    # self-service paths) keep rejecting a past `starts_at` exactly as before,
    # by construction rather than by remembering to check this at review time.
    if not allow_backdated and starts_at <= timezone.now():
        raise ValidationError("Lekcję można zaplanować wyłącznie w przyszłości.")

    enrollment, driving_hour_balance, student_user = resolve_lesson_source(
        membership=membership,
        enrollment_uuid=enrollment_uuid,
        driving_hour_balance_uuid=driving_hour_balance_uuid,
    )
    category = get_object_or_404(LicenseCategory, code=category_code, is_active=True)
    validate_lesson_category(
        category=category,
        enrollment=enrollment,
        driving_hour_balance=driving_hour_balance,
    )

    # Lock the instructor (and the vehicle below) for the rest of this
    # transaction so the conflict check and the lesson insert are serialized
    # against a concurrent booking for the same slot: two parallel writes then
    # produce one success and one readable conflict instead of a double-booking.
    # No-op on SQLite (the fast test lane); real row lock on PostgreSQL.
    instructor = get_object_or_404(
        SchoolStaffMembership.objects.select_for_update(of=("self",)).select_related("user"),
        school=school,
        user__uuid=instructor_uuid,
        status=SchoolStaffMembershipStatus.ACTIVE,
    )
    if not has_school_permission(instructor, "canTeachLessons"):
        raise ValidationError("Wybrany pracownik nie ma uprawnień instruktora.")
    if category.code not in instructor.categories:
        raise ValidationError(
            {
                "conflicts": [
                    build_lesson_conflict(
                        "instructorUuid",
                        "Instruktor nie prowadzi lekcji dla wybranej kategorii.",
                    )
                ]
            }
        )

    vehicle = get_object_or_404(
        SchoolVehicle.objects.select_for_update(of=("self",)).select_related("license_category"),
        school=school,
        uuid=vehicle_uuid,
        is_active=True,
        status=SchoolVehicleStatus.ACTIVE,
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
            }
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
        # QA-WEB-001: the same recovery the drag-to-reschedule calendar already
        # offers (create the one-off exception and proceed) instead of a dead
        # end, shared by every caller of this function, not just reschedule.
        if data.get("extendAvailability", False):
            local_start = timezone.localtime(starts_at)
            local_end = timezone.localtime(ends_at)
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
            raise ValidationError({"availability": ["outside_instructor_availability"]})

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
        raise ValidationError({"conflicts": conflict_errors})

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
        # Set here, not at the five call sites that spread this payload into
        # `DrivingLesson.objects.create`: two of them are the learner's own
        # booking and reschedule, where there is no staff membership to read.
        # Read off the instructor rather than off whoever creates the record,
        # because a lesson happens where the instructor works: an office member
        # of one branch scheduling for an instructor of another would otherwise
        # hide the lesson from the branch that has to run it.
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


def respond_to_lesson_proposal(lesson, *, accepted, responded_by):
    if lesson.status != DrivingLessonStatus.PROPOSED:
        raise ValidationError("Ta propozycja jazdy nie oczekuje już na decyzję.")

    now = timezone.now()
    if get_lesson_confirmation_deadline(lesson) <= now:
        raise ValidationError("Ta propozycja jazdy wygasła, bo nie została potwierdzona na czas.")

    if accepted:
        lesson.status = DrivingLessonStatus.SCHEDULED
        lesson.save(update_fields=["status", "updated_at"])
        update_enrollment_next_lesson(lesson.enrollment)
        create_lesson_notification(
            lesson,
            UserNotificationType.LESSON_CONFIRMED,
            "Potwierdzono jazdę",
            (
                f"Potwierdzono Twoją jazdę w {lesson.school.name} "
                f"na {build_lesson_time_label(lesson)}."
            ),
        )
        create_staff_lesson_notification(
            lesson,
            UserNotificationType.LESSON_CONFIRMED,
            "Kursant potwierdził jazdę",
            (
                f"{get_user_display_name(responded_by)} potwierdził jazdę "
                f"na {build_lesson_time_label(lesson)}."
            ),
        )
        return lesson

    lesson.status = DrivingLessonStatus.CANCELLED
    lesson.cancellation_reason = "Kursant odrzucił zaproponowany termin."
    lesson.cancelled_by = responded_by
    lesson.cancelled_at = now
    lesson.save(
        update_fields=[
            "status",
            "cancellation_reason",
            "cancelled_by",
            "cancelled_at",
            "updated_at",
        ]
    )
    update_enrollment_next_lesson(lesson.enrollment)
    create_lesson_notification(
        lesson,
        UserNotificationType.LESSON_CANCELLED,
        "Odrzucono propozycję jazdy",
        (
            f"Odrzucono propozycję jazdy w {lesson.school.name} "
            f"na {build_lesson_time_label(lesson)}."
        ),
    )
    create_staff_lesson_notification(
        lesson,
        UserNotificationType.LESSON_CANCELLED,
        "Kursant odrzucił propozycję jazdy",
        (
            f"{get_user_display_name(responded_by)} odrzucił propozycję jazdy "
            f"na {build_lesson_time_label(lesson)}."
        ),
    )
    return lesson


def build_lesson_serializer_context(membership):
    return {
        "can_complete_lesson": lambda lesson: can_complete_driving_lesson(
            membership,
            lesson,
        ),
        "can_manage_lesson": lambda lesson: can_manage_driving_lesson(
            membership,
            lesson,
        ),
        "can_mark_no_show_lesson": lambda lesson: can_mark_driving_lesson_no_show(
            membership,
            lesson,
        ),
    }
