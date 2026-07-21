import csv

from django.http import HttpResponse
from django.utils import timezone

from apps.common.pagination import get_limit_query_param, get_offset_query_param
from apps.payments.models import PaymentCheckoutSession
from apps.payments.seller_accounts import ensure_school_seller_account
from apps.payments.settlements import (
    build_seller_settlement_details,
    build_seller_settlement_summary,
)

from ..models import CoursePaymentStatus, DataSensitivity
from ..presenters.dates import MONTH_LABELS
from ..presenters.users import get_user_display_name
from ..selectors.finances import (
    FINANCE_PAYMENT_STATUS_MISSING,
    apply_school_finance_filters,
    get_school_finance_enrollments,
)
from ..sensitivity import can_export_data

FINANCE_CSV_COLUMNS = (
    "Kursant",
    "Email",
    "Kategoria",
    "Kurs",
    "Status",
    "Kwota brutto",
    "Prowizja platformy",
    "Oplata operatora",
    "Nalezne szkole",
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


def get_checkout_sessions_by_provider_reference(enrollments):
    provider_references = [
        enrollment.payment.provider_reference
        for enrollment in enrollments
        if getattr(enrollment, "payment", None) is not None
    ]
    if not provider_references:
        return {}

    return {
        session.provider_reference: session
        for session in PaymentCheckoutSession.objects.filter(
            provider_reference__in=provider_references
        )
    }


def build_finance_payment_row(enrollment, checkout_sessions_by_reference):
    payment = getattr(enrollment, "payment", None)
    checkout_session = (
        checkout_sessions_by_reference.get(payment.provider_reference)
        if payment is not None
        else None
    )
    status_value = get_finance_payment_status(enrollment)
    amount = get_finance_payment_amount(enrollment)
    platform_fee_amount = 0
    provider_fee_amount = 0
    seller_amount = 0

    if status_value == CoursePaymentStatus.SUCCEEDED:
        if checkout_session is not None:
            platform_fee_amount = checkout_session.platform_fee_amount
            provider_fee_amount = checkout_session.provider_fee_amount
            seller_amount = checkout_session.seller_amount
        else:
            seller_amount = amount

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
        "platformFeeAmount": platform_fee_amount,
        "providerFeeAmount": provider_fee_amount,
        "sellerAmount": seller_amount,
        "outstandingAmount": 0 if status_value == CoursePaymentStatus.SUCCEEDED else amount,
        "totalPrice": enrollment.total_price,
        "paidAt": payment.paid_at if payment else None,
        "startedAt": enrollment.started_at,
    }


def build_finance_payment_rows(enrollments):
    checkout_sessions_by_reference = get_checkout_sessions_by_provider_reference(enrollments)
    return [
        build_finance_payment_row(enrollment, checkout_sessions_by_reference)
        for enrollment in enrollments
    ]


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
    revenue_by_month = dict.fromkeys(range(1, 13), 0)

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
                "platformFeeAmount": 0,
                "providerFeeAmount": 0,
                "sellerAmount": 0,
                "outstandingAmount": 0,
                "paymentsCount": 0,
            }

        totals[key]["paymentsCount"] += 1
        totals[key]["outstandingAmount"] += row["outstandingAmount"]
        if row["status"] == CoursePaymentStatus.SUCCEEDED:
            totals[key]["revenue"] += row["amount"]
            totals[key]["platformFeeAmount"] += row["platformFeeAmount"]
            totals[key]["providerFeeAmount"] += row["providerFeeAmount"]
            totals[key]["sellerAmount"] += row["sellerAmount"]

    return sorted(totals.values(), key=lambda item: item["category"])


def build_finance_summary(rows):
    current_month = timezone.localdate().month
    current_year = timezone.localdate().year
    total_revenue = 0
    total_platform_fee_amount = 0
    total_provider_fee_amount = 0
    total_seller_amount = 0
    monthly_revenue = 0
    monthly_platform_fee_amount = 0
    monthly_provider_fee_amount = 0
    monthly_seller_amount = 0
    paid_count = 0
    overdue_count = 0
    outstanding_amount = 0

    for row in rows:
        outstanding_amount += row["outstandingAmount"]
        if row["status"] == CoursePaymentStatus.SUCCEEDED:
            paid_count += 1
            total_revenue += row["amount"]
            total_platform_fee_amount += row["platformFeeAmount"]
            total_provider_fee_amount += row["providerFeeAmount"]
            total_seller_amount += row["sellerAmount"]
            paid_at = row["paidAt"]
            if paid_at is not None:
                local_paid_at = timezone.localtime(paid_at)
                if local_paid_at.year == current_year and local_paid_at.month == current_month:
                    monthly_revenue += row["amount"]
                    monthly_platform_fee_amount += row["platformFeeAmount"]
                    monthly_provider_fee_amount += row["providerFeeAmount"]
                    monthly_seller_amount += row["sellerAmount"]
        else:
            overdue_count += 1

    return {
        "monthlyRevenue": monthly_revenue,
        "monthlyPlatformFeeAmount": monthly_platform_fee_amount,
        "monthlyProviderFeeAmount": monthly_provider_fee_amount,
        "monthlySellerAmount": monthly_seller_amount,
        "totalRevenue": total_revenue,
        "totalPlatformFeeAmount": total_platform_fee_amount,
        "totalProviderFeeAmount": total_provider_fee_amount,
        "totalSellerAmount": total_seller_amount,
        "outstandingAmount": outstanding_amount,
        "paidCount": paid_count,
        "overdueCount": overdue_count,
    }


def build_school_finance_overview_payload(school, request):
    rows = build_school_finance_rows(school, request)
    seller_account = ensure_school_seller_account(school)
    total_count = len(rows)
    offset = get_offset_query_param(request)
    limit = get_limit_query_param(request, default=10)

    return {
        "summary": build_finance_summary(rows),
        "monthlyRevenue": build_finance_monthly_revenue(rows),
        "categoryTotals": build_finance_category_totals(rows),
        "payments": rows[offset : offset + limit],
        "paymentsTotalCount": total_count,
        "settlement": build_seller_settlement_summary(seller_account),
    }


def build_school_finance_settlement_payload(school):
    seller_account = ensure_school_seller_account(school)
    return build_seller_settlement_details(seller_account)


def finance_csv_status_label(status_value):
    if status_value == CoursePaymentStatus.SUCCEEDED:
        return "Opłacona"
    if status_value == CoursePaymentStatus.FAILED:
        return "Odrzucona"
    return "Brak płatności"


def build_school_finance_csv_response(school, request, *, membership=None):
    """Finance export, with the personal columns held to their own ceiling.

    The endpoint is finance-gated, but the file it produces is not purely
    financial: the first two columns are a student's name and e-mail. Someone
    granted the books is not thereby granted the address book, so those columns
    are redacted unless the subject could read personal data on screen
    (ABAC-03). Redacted rather than dropped — a finance CSV with a shifting
    column count would break every spreadsheet consuming it.
    """
    can_export_personal = can_export_data(membership, DataSensitivity.PERSONAL, module="students")
    rows = build_school_finance_rows(school, request)
    response = HttpResponse(content_type="text/csv; charset=utf-8")
    response["Content-Disposition"] = f'attachment; filename="{school.uuid}-finanse.csv"'
    response.write("\ufeff")

    writer = csv.writer(response)
    writer.writerow(FINANCE_CSV_COLUMNS)
    for row in rows:
        paid_at = row["paidAt"]
        writer.writerow(
            [
                row["studentName"] if can_export_personal else "",
                row["studentEmail"] if can_export_personal else "",
                row["category"],
                row["courseLabel"],
                finance_csv_status_label(row["status"]),
                row["amount"],
                row["platformFeeAmount"],
                row["providerFeeAmount"],
                row["sellerAmount"],
                row["outstandingAmount"],
                timezone.localtime(paid_at).date().isoformat() if paid_at is not None else "",
                row["startedAt"].isoformat(),
            ]
        )
    return response
