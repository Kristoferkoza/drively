from django.db.models import Q
from rest_framework.exceptions import ValidationError

from ..models import CourseEnrollment, CoursePaymentStatus
from .object_scope import visible_to

FINANCE_PAYMENT_STATUS_MISSING = "MISSING"
FINANCE_PAYMENT_STATUSES = (
    CoursePaymentStatus.SUCCEEDED,
    CoursePaymentStatus.PARTIALLY_REFUNDED,
    CoursePaymentStatus.REFUNDED,
    CoursePaymentStatus.FAILED,
    FINANCE_PAYMENT_STATUS_MISSING,
)


def get_school_finance_enrollments(membership):
    """Course enrollments this membership may see the money for.

    The membership rather than the school, because the permission decides whether the screen opens and the data scope decides how many rows it shows.
    """
    enrollments = (
        CourseEnrollment.objects.filter(school=membership.school)
        .select_related("user", "payment", "course_offer", "course_offer__category")
        .order_by("-started_at", "user__last_name", "user__first_name")
    )
    return visible_to(enrollments, membership, owner_field="assigned_instructor")


def apply_school_finance_filters(queryset, params):
    search = (params.get("search") or "").strip()
    if search:
        queryset = queryset.filter(
            Q(user__first_name__icontains=search)
            | Q(user__last_name__icontains=search)
            | Q(user__email__icontains=search)
            | Q(course_label__icontains=search)
        )

    category = (params.get("category") or "").strip()
    if category:
        queryset = queryset.filter(category=category)

    payment_status = (params.get("status") or "").strip()
    if payment_status:
        if payment_status not in FINANCE_PAYMENT_STATUSES:
            raise ValidationError(
                {"status": "Nieprawidłowy status płatności."}, code="invalid_payment_status"
            )
        if payment_status == FINANCE_PAYMENT_STATUS_MISSING:
            queryset = queryset.filter(payment__isnull=True)
        else:
            queryset = queryset.filter(payment__status=payment_status)

    date_from = params.get("dateFrom")
    if date_from is not None:
        queryset = queryset.filter(
            Q(payment__paid_at__date__gte=date_from)
            | Q(payment__paid_at__isnull=True, started_at__gte=date_from)
        )

    date_to = params.get("dateTo")
    if date_to is not None:
        queryset = queryset.filter(
            Q(payment__paid_at__date__lte=date_to)
            | Q(payment__paid_at__isnull=True, started_at__lte=date_to)
        )

    return queryset
