from datetime import datetime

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

    Takes the membership rather than the school because the finance screen has
    the same two questions as every other one: the permission decides whether it
    opens, the data scope decides how many rows it shows. It used to take only
    the school, so a branch-scoped bookkeeper read the whole company.
    """
    enrollments = (
        CourseEnrollment.objects.filter(school=membership.school)
        .select_related("user", "payment", "course_offer", "course_offer__category")
        .order_by("-started_at", "user__last_name", "user__first_name")
    )
    return visible_to(enrollments, membership, owner_field="assigned_instructor")


def parse_finance_date_param(request, key):
    value = (request.query_params.get(key) or "").strip()
    if not value:
        return None

    try:
        return datetime.fromisoformat(value).date()
    except ValueError as exc:
        raise ValidationError({key: "Data musi mieć format YYYY-MM-DD."}) from exc


def apply_school_finance_filters(queryset, request):
    search = (request.query_params.get("search") or "").strip()
    if search:
        queryset = queryset.filter(
            Q(user__first_name__icontains=search)
            | Q(user__last_name__icontains=search)
            | Q(user__email__icontains=search)
            | Q(course_label__icontains=search)
        )

    category = (request.query_params.get("category") or "").strip()
    if category:
        queryset = queryset.filter(category=category)

    payment_status = (request.query_params.get("status") or "").strip()
    if payment_status:
        if payment_status not in FINANCE_PAYMENT_STATUSES:
            raise ValidationError({"status": "Nieprawidłowy status płatności."})
        if payment_status == FINANCE_PAYMENT_STATUS_MISSING:
            queryset = queryset.filter(payment__isnull=True)
        else:
            queryset = queryset.filter(payment__status=payment_status)

    date_from = parse_finance_date_param(request, "dateFrom")
    if date_from is not None:
        queryset = queryset.filter(
            Q(payment__paid_at__date__gte=date_from)
            | Q(payment__paid_at__isnull=True, started_at__gte=date_from)
        )

    date_to = parse_finance_date_param(request, "dateTo")
    if date_to is not None:
        queryset = queryset.filter(
            Q(payment__paid_at__date__lte=date_to)
            | Q(payment__paid_at__isnull=True, started_at__lte=date_to)
        )

    return queryset
