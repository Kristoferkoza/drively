import csv

from django.http import HttpResponse
from django.utils import timezone

from apps.common.pagination import get_limit_query_param, get_offset_query_param

from ..models import CoursePaymentStatus
from ..presenters.dates import MONTH_LABELS
from ..presenters.users import get_user_display_name
from ..selectors.finances import (
    FINANCE_PAYMENT_STATUS_MISSING,
    apply_school_finance_filters,
    get_school_finance_enrollments,
)

FINANCE_CSV_COLUMNS = (
    "Kursant",
    "Email",
    "Kategoria",
    "Kurs",
    "Status",
    "Kwota",
    "Zaleglosc",
    "Data platnosci",
    "Data rozpoczecia",
)


def get_finance_payment_status(enrollment):
    payment = getattr(enrollment, "payment", None)
    if payment is None:
        return FINANCE_PAYMENT_STATUS_MISSING
    return payment.status


def get_finance_payment_amount(enrollment):
    payment = getattr(enrollment, "payment", None)
    if payment is None:
        return enrollment.total_price
    return payment.amount


def get_finance_outstanding_amount(enrollment):
    status_value = get_finance_payment_status(enrollment)
    if status_value == CoursePaymentStatus.SUCCEEDED:
        return 0
    return get_finance_payment_amount(enrollment)


def get_enrollment_category_name(enrollment):
    category = getattr(getattr(enrollment, "course_offer", None), "category", None)
    if category is not None:
        return category.name
    return f"Kategoria {enrollment.category}"


def build_finance_payment_row(enrollment):
    payment = getattr(enrollment, "payment", None)
    status_value = get_finance_payment_status(enrollment)
    amount = get_finance_payment_amount(enrollment)
    return {
        "uuid": enrollment.uuid,
        "enrollmentUuid": enrollment.uuid,
        "paymentUuid": payment.uuid if payment else None,
        "studentName": get_user_display_name(enrollment.user),
        "studentEmail": enrollment.user.email,
        "courseLabel": enrollment.course_label or f"Kurs kategorii {enrollment.category}",
        "category": enrollment.category,
        "categoryName": get_enrollment_category_name(enrollment),
        "status": status_value,
        "amount": amount,
        "outstandingAmount": 0
        if status_value == CoursePaymentStatus.SUCCEEDED
        else amount,
        "totalPrice": enrollment.total_price,
        "paidAt": payment.paid_at if payment else None,
        "startedAt": enrollment.started_at,
    }


def build_finance_payment_rows(enrollments):
    return [build_finance_payment_row(enrollment) for enrollment in enrollments]


def build_school_finance_rows(school, request):
    enrollments = list(
        apply_school_finance_filters(
            get_school_finance_enrollments(school),
            request,
        )
    )
    return build_finance_payment_rows(enrollments)


def build_finance_monthly_revenue(rows):
    current_year = timezone.localdate().year
    revenue_by_month = {month: 0 for month in range(1, 13)}

    for row in rows:
        paid_at = row["paidAt"]
        if row["status"] != CoursePaymentStatus.SUCCEEDED or paid_at is None:
            continue
        paid_at = timezone.localtime(paid_at)
        if paid_at.year != current_year:
            continue
        revenue_by_month[paid_at.month] += row["amount"]

    return [
        {
            "month": month,
            "fullMonth": full_month,
            "revenue": revenue_by_month.get(index, 0),
        }
        for index, (month, full_month) in enumerate(MONTH_LABELS, start=1)
    ]


def build_finance_category_totals(rows):
    totals = {}
    for row in rows:
        key = row["category"]
        if key not in totals:
            totals[key] = {
                "category": row["category"],
                "categoryName": row["categoryName"],
                "revenue": 0,
                "outstandingAmount": 0,
                "paymentsCount": 0,
            }

        totals[key]["paymentsCount"] += 1
        totals[key]["outstandingAmount"] += row["outstandingAmount"]
        if row["status"] == CoursePaymentStatus.SUCCEEDED:
            totals[key]["revenue"] += row["amount"]

    return sorted(totals.values(), key=lambda item: item["category"])


def build_finance_summary(rows):
    current_month = timezone.localdate().month
    current_year = timezone.localdate().year
    total_revenue = 0
    monthly_revenue = 0
    paid_count = 0
    overdue_count = 0
    outstanding_amount = 0

    for row in rows:
        outstanding_amount += row["outstandingAmount"]
        if row["status"] == CoursePaymentStatus.SUCCEEDED:
            paid_count += 1
            total_revenue += row["amount"]
            paid_at = row["paidAt"]
            if paid_at is not None:
                local_paid_at = timezone.localtime(paid_at)
                if local_paid_at.year == current_year and local_paid_at.month == current_month:
                    monthly_revenue += row["amount"]
        else:
            overdue_count += 1

    return {
        "monthlyRevenue": monthly_revenue,
        "totalRevenue": total_revenue,
        "outstandingAmount": outstanding_amount,
        "paidCount": paid_count,
        "overdueCount": overdue_count,
    }


def build_school_finance_overview_payload(school, request):
    rows = build_school_finance_rows(school, request)
    total_count = len(rows)
    offset = get_offset_query_param(request)
    limit = get_limit_query_param(request, default=10)

    return {
        "summary": build_finance_summary(rows),
        "monthlyRevenue": build_finance_monthly_revenue(rows),
        "categoryTotals": build_finance_category_totals(rows),
        "payments": rows[offset : offset + limit],
        "paymentsTotalCount": total_count,
    }


def finance_csv_status_label(status_value):
    if status_value == CoursePaymentStatus.SUCCEEDED:
        return "Opłacona"
    if status_value == CoursePaymentStatus.FAILED:
        return "Odrzucona"
    return "Brak płatności"


def build_school_finance_csv_response(school, request):
    rows = build_school_finance_rows(school, request)
    response = HttpResponse(content_type="text/csv; charset=utf-8")
    response["Content-Disposition"] = (
        f'attachment; filename="{school.uuid}-finanse.csv"'
    )
    response.write("\ufeff")

    writer = csv.writer(response)
    writer.writerow(FINANCE_CSV_COLUMNS)
    for row in rows:
        paid_at = row["paidAt"]
        writer.writerow(
            [
                row["studentName"],
                row["studentEmail"],
                row["category"],
                row["courseLabel"],
                finance_csv_status_label(row["status"]),
                row["amount"],
                row["outstandingAmount"],
                timezone.localtime(paid_at).date().isoformat()
                if paid_at is not None
                else "",
                row["startedAt"].isoformat(),
            ]
        )
    return response
