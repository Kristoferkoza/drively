from operator import itemgetter

from django.conf import settings
from django.db.models import Sum
from django.utils import timezone

from apps.common.row_sorting import sort_rows
from apps.payments.choices import PaymentRefundStatus, PaymentSellerAccountStatus
from apps.payments.models import PaymentCheckoutSession, PaymentRefund
from apps.payments.seller_accounts import find_school_seller_account, school_seller_account_or_blank
from apps.payments.settlements import (
    build_seller_settlement_details,
    build_seller_settlement_summary,
)

from ..models import (
    COURSE_PAYMENT_PAID_STATUSES,
    SchoolStaffDataScope,
)
from ..presenters.dates import MONTH_LABELS
from ..presenters.users import get_user_display_name
from ..selectors.course_settlement import (
    get_course_receipts,
    get_course_settlement,
    sum_receipts_by_month,
)
from ..selectors.finances import (
    apply_school_finance_filters,
    get_school_finance_enrollments,
)
from .payments import (
    count_course_settlement,
    get_finance_payment_amount,
    get_finance_payment_status,
    get_finance_refunded_amount,
)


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


def _settlement_fields(enrollment):
    # The course's settlement, so a course paid in instalments is not owed its whole price.
    settlement = get_course_settlement(enrollment)
    return {
        "settlementState": settlement["state"],
        "receivedAmount": settlement["received"],
        "outstandingAmount": settlement["remaining"],
        # Dated money for the revenue months; the payment serializer leaves it out.
        "receipts": get_course_receipts(enrollment),
    }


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
        **_settlement_fields(enrollment),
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


# What a column header of the payments table sorts by, keyed by its `sortBy` value.
FINANCE_PAYMENT_SORT_KEYS = {
    "amount": itemgetter("amount"),
    "seller": itemgetter("sellerAmount"),
    "paid-at": itemgetter("paidAt"),
    "outstanding": itemgetter("outstandingAmount"),
}


def build_school_finance_rows(membership, params):
    enrollments = list(
        apply_school_finance_filters(
            get_school_finance_enrollments(membership),
            params,
        )
    )
    # The arrears and the paid date exist only once a row is built, so the order is applied here.
    return sort_rows(
        build_finance_payment_rows(enrollments),
        params.get("sortBy"),
        FINANCE_PAYMENT_SORT_KEYS,
    )


def _revenue_by_month(rows):
    # A refund reduces revenue in the month the payment landed; proper
    # accounting periods arrive with the corrections ledger.
    receipts = (receipt for row in rows for receipt in row["receipts"])
    return sum_receipts_by_month(receipts, year=timezone.localdate().year)


def build_finance_monthly_revenue(rows):
    revenue_by_month = _revenue_by_month(rows)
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

        totals[key]["outstandingAmount"] += row["outstandingAmount"]
        # Counted like revenue by offer: an enrolment not yet paid is arrears, not a payment.
        totals[key]["revenue"] += row["receivedAmount"]
        totals[key]["paymentsCount"] += len(row["receipts"])
        # Only a checkout carries fees and an amount the platform owes the school.
        if row["status"] in COURSE_PAYMENT_PAID_STATUSES:
            totals[key]["platformFeeAmount"] += row["platformFeeAmount"]
            totals[key]["providerFeeAmount"] += row["providerFeeAmount"]
            totals[key]["sellerAmount"] += row["sellerAmount"]

    return sorted(totals.values(), key=lambda item: item["category"])


def build_finance_summary(rows):
    current_month = timezone.localdate().month
    current_year = timezone.localdate().year
    # Money paid before import counts in the total only, since it has no month.
    total_revenue = sum(row["receivedAmount"] for row in rows)
    monthly_revenue = _revenue_by_month(rows)[current_month]
    total_platform_fee_amount = 0
    total_provider_fee_amount = 0
    total_seller_amount = 0
    monthly_platform_fee_amount = 0
    monthly_provider_fee_amount = 0
    monthly_seller_amount = 0
    outstanding_amount = 0

    for row in rows:
        outstanding_amount += row["outstandingAmount"]
        # Fees and the school's share exist only for money that went through checkout.
        if row["status"] in COURSE_PAYMENT_PAID_STATUSES:
            total_platform_fee_amount += row["platformFeeAmount"]
            total_provider_fee_amount += row["providerFeeAmount"]
            total_seller_amount += row["sellerAmount"]
            paid_at = row["paidAt"]
            if paid_at is not None:
                local_paid_at = timezone.localtime(paid_at)
                if local_paid_at.year == current_year and local_paid_at.month == current_month:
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
        # Off with the marketplace, like the settlement tab: payouts from the platform do not exist then.
        "settlement": (
            build_seller_settlement_summary(find_school_seller_account(membership.school))
            if school_wide and settings.FEATURE_MARKETPLACE
            else None
        ),
    }


def build_school_finance_settlement_payload(school):
    seller_account = find_school_seller_account(school)
    return build_seller_settlement_details(seller_account)


def build_school_seller_account_payload(school) -> dict:
    """The billing state in the words the school reads, not the enum values.

    `canSell` is computed here because a rule the client reimplements is a rule with two answers. A school that never wrote its data has no row, and reading creates none.
    """
    seller_account = school_seller_account_or_blank(school)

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
