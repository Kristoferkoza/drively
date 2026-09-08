from django.db.models import Q, Sum
from django.utils import timezone

from ..models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    CourseInstallment,
    DrivingHourBalance,
    DrivingHourBalanceStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
    SchoolVehicle,
    SchoolVehicleStatus,
)
from ..permissions import has_school_permission
from ..presenters.users import get_user_display_name
from ..presenters.vehicles import get_vehicle_display_name
from ..selectors.object_scope import visible_to
from ..selectors.staff import apply_staff_scope
from .lessons import get_bookable_driving_hour_units


def build_school_driving_lesson_options(membership, category=None):
    """What the new-lesson form may offer: students, instructors, vehicles.

    Every list here is a list of people or resources this membership is allowed
    to reach, so all three are narrowed. A picker that offers a colleague from
    another branch is not just untidy, it is the roster leaking through a
    dropdown.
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
        # QA-40: the start date now distinguishes one person's enrolments, so
        # it also orders them. Newest first, which is both what
        # `CourseEnrollment.Meta.ordering` says everywhere else and the more
        # useful default: the dialog preselects the first row, and for a
        # learner who restarted a course the current one is the newer one.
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
        SchoolVehicle.objects.filter(
            school=membership.school,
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
            school=membership.school,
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
            # QA-40: what tells apart one person's enrolments in the same
            # category, the same answer QA-11 settled for the exam dialog. The
            # course label is usually identical across them and the instructor
            # is often unassigned, while the start date is always filled and
            # always differs.
            "startedAt": enrollment.started_at,
            # L26-FIN-02: the office decided this while browsing the student's
            # card; it schedules the lesson from here, so the warning has to
            # travel with the option instead of staying on the other screen.
            "overdueInstallmentAmount": overdue_amounts.get(enrollment.id, 0),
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
            enrollment_id__in=enrollment_ids,
            paid_at__isnull=True,
            due_on__lt=today,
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
            # QA-WEB-070: the office picks a vehicle here without opening the
            # separate Serwis tab, so an expired inspection or OC has to
            # travel with the option, the same way an overdue instalment
            # already travels with a student option (L26-FIN-02, above).
            "inspectionValidUntil": vehicle.inspection_valid_until,
            "inspectionExpired": vehicle.is_inspection_expired,
            "insuranceValidUntil": vehicle.insurance_valid_until,
            "insuranceExpired": vehicle.is_insurance_expired,
        }
        for vehicle in vehicles
    ]
