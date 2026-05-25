from datetime import datetime

from django.db.models import Q
from rest_framework.exceptions import ValidationError

from ..models import CourseEnrollment, CoursePaymentStatus

FINANCE_PAYMENT_STATUS_MISSING = "MISSING"
FINANCE_PAYMENT_STATUSES = (
    CoursePaymentStatus.SUCCEEDED,
    CoursePaymentStatus.FAILED,
    FINANCE_PAYMENT_STATUS_MISSING,
)


def get_school_finance_enrollments(school):
    return (
        CourseEnrollment.objects.filter(school=school)
        .select_related("user", "payment", "course_offer", "course_offer__category")
        .order_by("-started_at", "user__last_name", "user__first_name")
    )


def parse_finance_date_param(request, key):
    value = (request.query_params.get(key) or "").strip()
    if not value:
        return None

    try:
        return datetime.fromisoformat(value).date()
    except ValueError as exc:
        raise ValidationError({key: "Data musi mieć format YYYY-MM-DD."}) from exc


def apply_school_finance_filters(queryset, request):
    search = (
        request.query_params.get("search")
        or request.query_params.get("szukaj")
        or ""
    ).strip()
    if search:
        queryset = queryset.filter(
            Q(user__first_name__icontains=search)
            | Q(user__last_name__icontains=search)
            | Q(user__email__icontains=search)
            | Q(course_label__icontains=search)
        )

    category = (
        request.query_params.get("category")
        or request.query_params.get("kategoria")
        or ""
    ).strip()
    if category:
        queryset = queryset.filter(category=category)

    payment_status = (
        request.query_params.get("status")
        or request.query_params.get("platnosc")
        or ""
    ).strip()
    if payment_status:
        if payment_status not in FINANCE_PAYMENT_STATUSES:
            raise ValidationError({"status": "Nieprawidłowy status płatności."})
        if payment_status == FINANCE_PAYMENT_STATUS_MISSING:
            queryset = queryset.filter(payment__isnull=True)
        else:
            queryset = queryset.filter(payment__status=payment_status)

    date_from = parse_finance_date_param(request, "dateFrom")
    if date_from is None:
        date_from = parse_finance_date_param(request, "od")
    if date_from is not None:
        queryset = queryset.filter(
            Q(payment__paid_at__date__gte=date_from)
            | Q(payment__paid_at__isnull=True, started_at__gte=date_from)
        )

    date_to = parse_finance_date_param(request, "dateTo")
    if date_to is None:
        date_to = parse_finance_date_param(request, "do")
    if date_to is not None:
        queryset = queryset.filter(
            Q(payment__paid_at__date__lte=date_to)
            | Q(payment__paid_at__isnull=True, started_at__lte=date_to)
        )

    return queryset
