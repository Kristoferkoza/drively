from django.db.models import Q

from ..models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    DrivingHourBalance,
    DrivingHourBalanceStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from ..permissions import has_school_permission
from ..presenters.users import get_user_display_name
from .lessons import get_bookable_driving_hour_units


def build_school_driving_lesson_options(school, category=None):
    enrollments = (
        CourseEnrollment.objects.filter(
            school=school,
            status=CourseEnrollmentStatus.ACTIVE,
        )
        .select_related("user")
        .order_by("user__last_name", "user__first_name", "user__email")
    )
    if category:
        enrollments = enrollments.filter(category=category)

    instructors = (
        SchoolStaffMembership.objects.filter(
            school=school,
            status=SchoolStaffMembershipStatus.ACTIVE,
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
        SchoolVehicle.objects.filter(
            school=school,
            is_active=True,
            status=SchoolVehicleStatus.ACTIVE,
        )
        .select_related("license_category")
        .order_by("license_category__display_order", "brand", "model")
    )
    if category:
        vehicles = vehicles.filter(license_category__code=category)

    balances = (
        DrivingHourBalance.objects.filter(
            school=school,
            status=DrivingHourBalanceStatus.ACTIVE,
        )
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
    return [
        {
            "uuid": str(enrollment.uuid),
            "name": get_user_display_name(enrollment.user),
            "email": enrollment.user.email,
            "category": enrollment.category,
        }
        for enrollment in enrollments
    ]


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
            "name": f"{vehicle.brand} {vehicle.model}",
            "category": vehicle.license_category.code,
        }
        for vehicle in vehicles
    ]
