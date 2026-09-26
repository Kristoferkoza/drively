import csv

from django.db.models import Max, Sum
from django.http import HttpResponse
from django.utils import timezone

from apps.payments.choices import PaymentRefundStatus, PaymentSellerAccountStatus
from apps.payments.models import PaymentCheckoutSession, PaymentRefund
from apps.payments.seller_accounts import ensure_school_seller_account
from apps.payments.settlements import (
    build_seller_settlement_details,
    build_seller_settlement_summary,
)

from ..models import (
    COURSE_PAYMENT_PAID_STATUSES,
    CoursePayment,
    CoursePaymentStatus,
    DataSensitivity,
    DrivingHourBalanceStatus,
    SchoolServiceOrder,
    SchoolServiceOrderFulfillmentStatus,
    SchoolServiceOrderStatus,
)
from ..models.choices import SchoolStaffDataScope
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
    "Zwrocono",
    "Prowizja platformy",
    "Oplata operatora",
    "Nalezne szkole",
    "Kod promocyjny",
    "Rabat",
    "Zaleglosc",
    "Data platnosci",
    "Data rozpoczecia",
)

# Characters a spreadsheet executes on open, so a student who controls a text
# field could smuggle =HYPERLINK(...) into a finance export the office opens.
_CSV_FORMULA_TRIGGERS = ("=", "+", "-", "@", "\t", "\r")


def _csv_safe(value):
    """Neutralize CSV/DDE formula injection by quoting a leading trigger.

    Only strings, because a negative amount has to stay a number for the sums to work.
    """
    if isinstance(value, str) and value and value[0] in _CSV_FORMULA_TRIGGERS:
        return "'" + value
    return value


def sync_course_payment_refund_state(session):
    """Mirror a checkout session's SUCCEEDED refunds onto its CoursePayment.

    Recomputed from the ledger every time, so repeated calls converge instead of adding up.
    """
    payment = CoursePayment.objects.filter(provider_reference=session.provider_reference).first()
    if payment is None or payment.status not in COURSE_PAYMENT_PAID_STATUSES:
        return

    totals = PaymentRefund.objects.filter(
        checkout_session=session,
        status=PaymentRefundStatus.SUCCEEDED,
    ).aggregate(amount=Sum("amount"), last_processed_at=Max("processed_at"))
    refunded_amount = min(totals["amount"] or 0, payment.amount)

    if refunded_amount > 0 and refunded_amount >= payment.amount:
        status_value = CoursePaymentStatus.REFUNDED
    elif refunded_amount > 0:
        status_value = CoursePaymentStatus.PARTIALLY_REFUNDED
    else:
        status_value = CoursePaymentStatus.SUCCEEDED

    payment.refunded_amount = refunded_amount
    payment.refunded_at = totals["last_processed_at"] if refunded_amount > 0 else None
    payment.status = status_value
    payment.save(update_fields=("refunded_amount", "refunded_at", "status"))


def unwind_school_service_fulfilment_after_refund(session):
    """Take back what a refunded school-service order handed over.

    Scheduling never consults entitlements, so a refunded ten-hour package stayed spendable; only a full refund unwinds, and never below the hours already driven.
    """
    orders = SchoolServiceOrder.objects.filter(checkout_session=session).exclude(
        status=SchoolServiceOrderStatus.REFUNDED
    )
    if not orders.exists():
        return

    refunded_amount = (
        PaymentRefund.objects.filter(
            checkout_session=session,
            status=PaymentRefundStatus.SUCCEEDED,
        ).aggregate(amount=Sum("amount"))["amount"]
        or 0
    )
    if refunded_amount < session.amount:
        return

    for order in orders.select_related("driving_hour_balance"):
        order.status = SchoolServiceOrderStatus.REFUNDED
        order.fulfillment_status = SchoolServiceOrderFulfillmentStatus.CANCELLED
        order.save(update_fields=("status", "fulfillment_status", "updated_at"))

        balance = getattr(order, "driving_hour_balance", None)
        if balance is None or balance.status != DrivingHourBalanceStatus.ACTIVE:
            continue
        balance.purchased_units = balance.used_units
        balance.status = DrivingHourBalanceStatus.CANCELLED
        balance.save(update_fields=("purchased_units", "status", "updated_at"))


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


def get_finance_refunded_amount(enrollment):
    payment = getattr(enrollment, "payment", None)
    if payment is None:
        return 0
    return payment.refunded_amount


def get_finance_outstanding_amount(enrollment):
    status_value = get_finance_payment_status(enrollment)
    if status_value in COURSE_PAYMENT_PAID_STATUSES:
        return get_finance_refunded_amount(enrollment)
    return get_finance_payment_amount(enrollment)


def is_course_paid_in_full(row):
    """What "opłacony kurs" means everywhere in finances: the charge arrived and none is owed."""
    return row["outstandingAmount"] == 0 and row["status"] in COURSE_PAYMENT_PAID_STATUSES


def is_course_partly_paid(row):
    # The charge arrived, but part or all of it has since gone back.
    return row["outstandingAmount"] > 0 and row["status"] in COURSE_PAYMENT_PAID_STATUSES


def count_course_settlement(rows):
    # Anything owed, a course never paid or money since refunded, counts as "z zaległością".
    return {
        "paidCount": sum(1 for row in rows if is_course_paid_in_full(row)),
        "overdueCount": sum(1 for row in rows if row["outstandingAmount"] > 0),
    }


def build_course_settlement_row(enrollment):
    return {
        "status": get_finance_payment_status(enrollment),
        "amount": get_finance_payment_amount(enrollment),
        "outstandingAmount": get_finance_outstanding_amount(enrollment),
    }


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


def get_refund_fee_totals_by_provider_reference(checkout_sessions_by_reference):
    """Aggregate SUCCEEDED refund fee splits per checkout session.

    Summed from the ledger rather than recomputed, so the summary equals the settlement's math.
    """
    if not checkout_sessions_by_reference:
        return {}

    rows = (
        PaymentRefund.objects.filter(
            checkout_session__provider_reference__in=checkout_sessions_by_reference.keys(),
            status=PaymentRefundStatus.SUCCEEDED,
        )
        .values("checkout_session__provider_reference")
        .annotate(
            platform_fee_amount=Sum("platform_fee_amount"),
            provider_fee_amount=Sum("provider_fee_amount"),
            seller_amount=Sum("seller_amount"),
        )
    )
    return {row["checkout_session__provider_reference"]: row for row in rows}


def build_finance_payment_row(
    enrollment,
    checkout_sessions_by_reference,
    refund_fee_totals_by_reference,
):
    payment = getattr(enrollment, "payment", None)
    checkout_session = (
        checkout_sessions_by_reference.get(payment.provider_reference)
        if payment is not None
        else None
    )
    refund_fee_totals = (
        refund_fee_totals_by_reference.get(payment.provider_reference, {})
        if payment is not None
        else {}
    )
    status_value = get_finance_payment_status(enrollment)
    amount = get_finance_payment_amount(enrollment)
    refunded_amount = get_finance_refunded_amount(enrollment)
    platform_fee_amount = 0
    provider_fee_amount = 0
    seller_amount = 0
    # The school funds most of a Drively discount, so its row has to name one.
    # Read from the checkout snapshot, which survives the code being deleted.
    promotion_code = ""
    promotion_discount_amount = 0

    if status_value in COURSE_PAYMENT_PAID_STATUSES:
        if checkout_session is not None:
            promotion_code = checkout_session.promotion_code_snapshot.get("code", "")
            promotion_discount_amount = checkout_session.promotion_discount_amount
            platform_fee_amount = max(
                0,
                checkout_session.platform_fee_amount
                - (refund_fee_totals.get("platform_fee_amount") or 0),
            )
            provider_fee_amount = max(
                0,
                checkout_session.provider_fee_amount
                - (refund_fee_totals.get("provider_fee_amount") or 0),
            )
            # "owed to school" nets out both costs in the row, not only the
            # commission already inside seller_amount. Mirrors settlements.py.
            seller_amount = max(
                0,
                checkout_session.seller_amount
                - (refund_fee_totals.get("seller_amount") or 0)
                - provider_fee_amount,
            )
        else:
            seller_amount = max(0, amount - refunded_amount)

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
        "refundedAmount": refunded_amount,
        "refundedAt": payment.refunded_at if payment else None,
        "platformFeeAmount": platform_fee_amount,
        "providerFeeAmount": provider_fee_amount,
        "sellerAmount": seller_amount,
        "promotionCode": promotion_code,
        "promotionDiscountAmount": promotion_discount_amount,
        "outstandingAmount": get_finance_outstanding_amount(enrollment),
        "totalPrice": enrollment.total_price,
        "paidAt": payment.paid_at if payment else None,
        "startedAt": enrollment.started_at,
    }


def build_finance_payment_rows(enrollments):
    checkout_sessions_by_reference = get_checkout_sessions_by_provider_reference(enrollments)
    refund_fee_totals_by_reference = get_refund_fee_totals_by_provider_reference(
        checkout_sessions_by_reference
    )
    return [
        build_finance_payment_row(
            enrollment,
            checkout_sessions_by_reference,
            refund_fee_totals_by_reference,
        )
        for enrollment in enrollments
    ]


def build_school_finance_rows(membership, params):
    enrollments = list(
        apply_school_finance_filters(
            get_school_finance_enrollments(membership),
            params,
        )
    )
    return build_finance_payment_rows(enrollments)


def build_finance_monthly_revenue(rows):
    current_year = timezone.localdate().year
    revenue_by_month = dict.fromkeys(range(1, 13), 0)

    for row in rows:
        paid_at = row["paidAt"]
        if row["status"] not in COURSE_PAYMENT_PAID_STATUSES or paid_at is None:
            continue
        paid_at = timezone.localtime(paid_at)
        if paid_at.year != current_year:
            continue
        # A refund reduces revenue in the month the payment landed; proper
        # accounting periods arrive with the corrections ledger.
        revenue_by_month[paid_at.month] += row["amount"] - row["refundedAmount"]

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
        if row["status"] in COURSE_PAYMENT_PAID_STATUSES:
            totals[key]["revenue"] += row["amount"] - row["refundedAmount"]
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
    outstanding_amount = 0

    for row in rows:
        outstanding_amount += row["outstandingAmount"]
        is_paid_family = row["status"] in COURSE_PAYMENT_PAID_STATUSES
        if is_paid_family:
            net_amount = row["amount"] - row["refundedAmount"]
            total_revenue += net_amount
            total_platform_fee_amount += row["platformFeeAmount"]
            total_provider_fee_amount += row["providerFeeAmount"]
            total_seller_amount += row["sellerAmount"]
            paid_at = row["paidAt"]
            if paid_at is not None:
                local_paid_at = timezone.localtime(paid_at)
                if local_paid_at.year == current_year and local_paid_at.month == current_month:
                    monthly_revenue += net_amount
                    monthly_platform_fee_amount += row["platformFeeAmount"]
                    monthly_provider_fee_amount += row["providerFeeAmount"]
                    monthly_seller_amount += row["sellerAmount"]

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
        **count_course_settlement(rows),
    }


def build_school_finance_overview_payload(membership, params):
    """The finance overview: rows narrowed by scope, settlement only school-wide.

    The seller account knows the school and not its branches, so a narrower member gets no settlement block rather than one branch's revenue beside the whole school's payouts.
    """
    rows = build_school_finance_rows(membership, params)
    total_count = len(rows)
    offset, limit = params["offset"], params["limit"]
    school_wide = membership.data_scope == SchoolStaffDataScope.SCHOOL

    return {
        "summary": build_finance_summary(rows),
        "monthlyRevenue": build_finance_monthly_revenue(rows),
        "categoryTotals": build_finance_category_totals(rows),
        "payments": rows[offset : offset + limit],
        "paymentsTotalCount": total_count,
        "settlement": (
            build_seller_settlement_summary(ensure_school_seller_account(membership.school))
            if school_wide
            else None
        ),
    }


def build_school_finance_settlement_payload(school):
    seller_account = ensure_school_seller_account(school)
    return build_seller_settlement_details(seller_account)


def finance_csv_status_label(status_value):
    return dict(CoursePaymentStatus.choices).get(status_value, "Brak płatności")


def build_school_finance_csv_response(membership, params):
    """Finance export, with the personal columns held to their own ceiling.

    Granting the books is not granting the address book, so the name and e-mail are redacted rather than dropped, because a shifting column count breaks every spreadsheet reading the file.
    """
    can_export_personal = can_export_data(membership, DataSensitivity.PERSONAL, module="students")
    rows = build_school_finance_rows(membership, params)
    response = HttpResponse(content_type="text/csv; charset=utf-8")
    response["Content-Disposition"] = f'attachment; filename="{membership.school.uuid}-finanse.csv"'
    response.write("\ufeff")

    writer = csv.writer(response)
    writer.writerow(FINANCE_CSV_COLUMNS)
    for row in rows:
        paid_at = row["paidAt"]
        writer.writerow(
            [
                _csv_safe(row["studentName"]) if can_export_personal else "",
                _csv_safe(row["studentEmail"]) if can_export_personal else "",
                _csv_safe(row["category"]),
                _csv_safe(row["courseLabel"]),
                finance_csv_status_label(row["status"]),
                row["amount"],
                row["refundedAmount"],
                row["platformFeeAmount"],
                row["providerFeeAmount"],
                row["sellerAmount"],
                _csv_safe(row["promotionCode"]),
                row["promotionDiscountAmount"],
                row["outstandingAmount"],
                timezone.localtime(paid_at).date().isoformat() if paid_at is not None else "",
                row["startedAt"].isoformat(),
            ]
        )
    return response


def build_school_seller_account_payload(school) -> dict:
    """The billing state in the words the school reads, not the enum values.

    `canSell` is computed here because a rule the client reimplements is a rule with two answers.
    """
    seller_account = ensure_school_seller_account(school)

    return {
        "status": seller_account.status,
        "statusLabel": seller_account.get_status_display(),
        "onboardingStatus": seller_account.onboarding_status,
        "onboardingLabel": seller_account.get_onboarding_status_display(),
        "canSell": seller_account.status == PaymentSellerAccountStatus.ACTIVE,
        "taxId": seller_account.tax_id,
        "registryId": seller_account.registry_id,
        "bankAccount": seller_account.bank_account,
        "companyDataSubmittedAt": seller_account.company_data_submitted_at,
    }
