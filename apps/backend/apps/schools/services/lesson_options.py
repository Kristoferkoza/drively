from django.db.models import Q, Sum
from django.utils import timezone

from ..models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseInstallment,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..permissions import has_school_permission
from ..presenters.users import get_user_display_name
from ..presenters.vehicles import get_vehicle_display_name
from ..selectors.installments import overdue_installment_q
from ..selectors.object_scope import visible_to
from ..selectors.service_orders import get_scoped_active_hour_balances
from ..selectors.staff import apply_staff_scope
from ..selectors.vehicles import get_scoped_bookable_vehicles
from .lesson_practice_units import get_bookable_driving_hour_units


def build_school_driving_lesson_options(membership, category=None):
    """What the new-lesson form may offer: students, instructors, balances, vehicles.

    All four are narrowed, because a picker offering another branch's colleague is the roster leaking through a dropdown.
    """
    enrollments = (
        visible_to(
            CourseEnrollment.objects.filter(
                school=membership.school,
                status=CourseEnrollmentStatus.ACTIVE,
            ),
            membership,
            owner_field="assigned_instructor",
        ).select_related("user")
        # The start date distinguishes one person's enrolments, so it orders
        # them: newest first, which is what the dialog should preselect.
        .order_by("user__last_name", "user__first_name", "user__email", "-started_at")
    )
    if category:
        enrollments = enrollments.filter(category=category)

    instructors = (
        apply_staff_scope(
            SchoolStaffMembership.objects.filter(
                school=membership.school,
                status=SchoolStaffMembershipStatus.ACTIVE,
            ),
            membership,
        )
        .select_related("user")
        .order_by("user__last_name", "user__first_name", "user__email")
    )
    instructor_options = [
        instructor
        for instructor in instructors
        if has_school_permission(instructor, "canTeachLessons")
        and (not category or category in instructor.categories)
    ]

    vehicles = (
        get_scoped_bookable_vehicles(membership)
        .select_related("license_category")
        .order_by("license_category__display_order", "brand", "model")
    )
    if category:
        vehicles = vehicles.filter(license_category__code=category)

    balances = (
        get_scoped_active_hour_balances(membership)
        .select_related("user", "service", "category")
        .prefetch_related("service__categories")
        .order_by("user__last_name", "user__first_name", "user__email")
    )
    if category:
        balances = balances.filter(
            Q(category__code=category)
            | Q(category__isnull=True, service__categories__code=category)
            | Q(category__isnull=True, service__categories__isnull=True)
        ).distinct()

    return {
        "students": build_school_lesson_student_options(enrollments),
        "instructors": build_school_lesson_instructor_options(instructor_options),
        "drivingHourBalances": build_school_lesson_balance_options(balances),
        "vehicles": build_school_lesson_vehicle_options(vehicles),
    }


def build_school_lesson_student_options(enrollments):
    enrollment_list = list(enrollments)
    overdue_amounts = get_overdue_installment_amounts_by_enrollment(
        enrollment.id for enrollment in enrollment_list
    )
    return [
        {
            "uuid": str(enrollment.uuid),
            "name": get_user_display_name(enrollment.user),
            "email": enrollment.user.email,
            "category": enrollment.category,
            # What tells one person's enrolments apart: the label repeats and
            # the instructor is often unassigned, the start date always differs.
            "startedAt": enrollment.started_at,
            # the office decided this while browsing the student's
            # card; it schedules the lesson from here, so the warning has to
            # travel with the option instead of staying on the other screen.
            "overdueInstallmentAmount": overdue_amounts.get(enrollment.id, 0),
            # A proposed date waits for a confirmation only a learner who can sign in gives.
            "accountActivated": enrollment.user.account_in_use,
        }
        for enrollment in enrollment_list
    ]


def get_overdue_installment_amounts_by_enrollment(enrollment_ids):
    """Sum of unpaid, past-due instalments per enrollment id, in one query."""
    enrollment_ids = list(enrollment_ids)
    if not enrollment_ids:
        return {}

    today = timezone.localdate()
    rows = (
        CourseInstallment.objects.filter(
            overdue_installment_q(today),
            enrollment_id__in=enrollment_ids,
        )
        .values("enrollment_id")
        .annotate(overdue_amount=Sum("amount"))
    )
    return {row["enrollment_id"]: row["overdue_amount"] for row in rows}


def build_school_lesson_instructor_options(instructors):
    return [
        {
            "uuid": str(instructor.user.uuid),
            "name": get_user_display_name(instructor.user),
            "email": instructor.user.email,
            "categories": instructor.categories,
        }
        for instructor in instructors
    ]


def build_school_lesson_balance_options(balances):
    options = []
    for balance in balances:
        available_units = get_bookable_driving_hour_units(balance)
        if available_units <= 0:
            continue
        options.append(
            {
                "uuid": str(balance.uuid),
                "studentName": get_user_display_name(balance.user),
                "studentEmail": balance.user.email,
                "serviceName": balance.service.name,
                "category": balance.category.code if balance.category_id else None,
                "purchasedUnits": balance.purchased_units,
                "usedUnits": balance.used_units,
                "scheduledUnits": balance.available_units - available_units,
                "availableUnits": available_units,
                "unitLabel": balance.unit_label,
            }
        )
    return options


def build_school_lesson_vehicle_options(vehicles):
    return [
        {
            "uuid": str(vehicle.uuid),
            "name": get_vehicle_display_name(vehicle),
            "category": vehicle.license_category.code,
            # The office picks a vehicle without opening the service tab, so an
            # expired inspection has to travel with the option.
            "inspectionValidUntil": vehicle.inspection_valid_until,
            "inspectionExpired": vehicle.is_inspection_expired,
            "insuranceValidUntil": vehicle.insurance_valid_until,
            "insuranceExpired": vehicle.is_insurance_expired,
        }
        for vehicle in vehicles
    ]
