from datetime import timedelta

from django.utils import timezone

from .choices import (
    CheckoutSessionStatus,
    PaymentProviderEventStatus,
    PaymentRefundStatus,
    PaymentSubscriptionStatus,
)
from .complaints import PAYMENT_COMPLAINT_OPEN_STATUSES
from .models import (
    PaymentCheckoutSession,
    PaymentComplaint,
    PaymentProviderEvent,
    PaymentRefund,
    PaymentSubscription,
)

PAYMENT_OPERATIONS_STALE_CHECKOUT_MINUTES = 30
PAYMENT_OPERATIONS_RECENT_FAILURE_DAYS = 7


def get_payment_operations_summary(*, now=None) -> dict:
    current_time = now or timezone.now()
    stale_checkout_cutoff = current_time - timedelta(
        minutes=PAYMENT_OPERATIONS_STALE_CHECKOUT_MINUTES,
    )
    recent_failure_cutoff = current_time - timedelta(
        days=PAYMENT_OPERATIONS_RECENT_FAILURE_DAYS,
    )

    pending_checkout_statuses = (
        CheckoutSessionStatus.PENDING,
        CheckoutSessionStatus.REQUIRES_ACTION,
    )
    pending_checkouts = PaymentCheckoutSession.objects.filter(
        status__in=pending_checkout_statuses,
    )
    overdue_checkout_count = pending_checkouts.filter(
        expires_at__isnull=False,
        expires_at__lte=current_time,
    ).count()
    stale_checkout_count = (
        pending_checkouts.filter(created_at__lte=stale_checkout_cutoff)
        .exclude(
            expires_at__isnull=False,
            expires_at__lte=current_time,
        )
        .count()
    )
    pending_provider_event_count = PaymentProviderEvent.objects.filter(
        status=PaymentProviderEventStatus.PENDING,
        created_at__lte=stale_checkout_cutoff,
    ).count()
    # QA-OPS-002: production code never writes FAILED on a provider event; the
    # one status it writes for "could not apply the operator's verdict" is
    # SKIPPED (settle_checkout_event, a webhook arriving with a conflicting
    # verdict after the checkout already went terminal). A counter on FAILED
    # was permanently zero outside demo data while the real anomaly went
    # uncounted.
    skipped_provider_event_count = PaymentProviderEvent.objects.filter(
        status=PaymentProviderEventStatus.SKIPPED,
    ).count()
    open_complaint_count = PaymentComplaint.objects.filter(
        status__in=PAYMENT_COMPLAINT_OPEN_STATUSES,
    ).count()
    refund_attention_count = PaymentRefund.objects.filter(
        status__in=(PaymentRefundStatus.PENDING, PaymentRefundStatus.FAILED),
    ).count()
    past_due_subscription_count = PaymentSubscription.objects.filter(
        status=PaymentSubscriptionStatus.PAST_DUE,
    ).count()
    recent_failed_checkout_count = PaymentCheckoutSession.objects.filter(
        status=CheckoutSessionStatus.FAILED,
        created_at__gte=recent_failure_cutoff,
    ).count()

    totals = {
        "pendingCheckoutCount": pending_checkouts.count(),
        "overdueCheckoutCount": overdue_checkout_count,
        "staleCheckoutCount": stale_checkout_count,
        "pendingProviderEventCount": pending_provider_event_count,
        "skippedProviderEventCount": skipped_provider_event_count,
        "openComplaintCount": open_complaint_count,
        "refundAttentionCount": refund_attention_count,
        "pastDueSubscriptionCount": past_due_subscription_count,
        "recentFailedCheckoutCount": recent_failed_checkout_count,
    }

    sections = [
        {
            "code": "OVERDUE_CHECKOUTS",
            "title": "Przeterminowane checkouty",
            "description": (
                "Płatności oczekujące przekroczyły expires_at i powinny zostać "
                "zamknięte przez expire_payment_checkouts."
            ),
            "severity": "critical" if overdue_checkout_count else "success",
            "count": overdue_checkout_count,
            "actionLabel": "Uruchom wygaszanie",
            "actionUrl": "",
        },
        {
            "code": "STALE_CHECKOUTS",
            "title": "Checkouty oczekujące zbyt długo",
            "description": (
                "Płatności w statusie oczekującym dłużej niż "
                f"{PAYMENT_OPERATIONS_STALE_CHECKOUT_MINUTES} minut, ale jeszcze "
                "bez przekroczonego expires_at."
            ),
            "severity": "warning" if stale_checkout_count else "success",
            "count": stale_checkout_count,
            "actionLabel": "Sprawdź operatora",
            "actionUrl": "",
        },
        {
            "code": "PROVIDER_EVENTS",
            "title": "Zdarzenia operatora wymagające uwagi",
            "description": (
                "Nieprzetworzone albo pominięte zdarzenia operatora mogą blokować "
                "finalizację płatności, zwrotów albo uprawnień."
            ),
            "severity": (
                "critical"
                if skipped_provider_event_count
                else "warning" if pending_provider_event_count else "success"
            ),
            "count": skipped_provider_event_count + pending_provider_event_count,
            "actionLabel": "Otwórz zdarzenia",
            "actionUrl": "/admin/payments/paymentproviderevent/",
        },
        {
            "code": "OPEN_COMPLAINTS",
            "title": "Otwarte reklamacje płatnicze",
            "description": (
                "Nowe zgłoszenia i sprawy w weryfikacji powinny być obsługiwane z kolejki supportu."
            ),
            "severity": "warning" if open_complaint_count else "success",
            "count": open_complaint_count,
            "actionLabel": "Otwórz reklamację",
            "actionUrl": "/platnosci/reklamacje?status=NEW",
        },
        {
            "code": "REFUNDS",
            "title": "Zwroty wymagające uwagi",
            "description": (
                "Zwroty oczekujące albo nieudane wymagają ręcznej weryfikacji "
                "przed rozliczeniem sprzedawcy."
            ),
            "severity": "critical" if refund_attention_count else "success",
            "count": refund_attention_count,
            "actionLabel": "Otwórz zwroty",
            "actionUrl": "/admin/payments/paymentrefund/",
        },
        {
            "code": "PAST_DUE_SUBSCRIPTIONS",
            "title": "Subskrypcje po nieudanej płatności",
            "description": (
                "Subskrypcje w statusie PAST_DUE oznaczają niedopięty scenariusz "
                "odnowienia lub potrzebę kontaktu z użytkownikiem."
            ),
            "severity": "warning" if past_due_subscription_count else "success",
            "count": past_due_subscription_count,
            "actionLabel": "Otwórz subskrypcje",
            "actionUrl": "/admin/payments/paymentsubscription/",
        },
        {
            "code": "RECENT_FAILED_CHECKOUTS",
            "title": "Odrzucone płatności z ostatnich dni",
            "description": (
                "Płatności odrzucone w ostatnich "
                f"{PAYMENT_OPERATIONS_RECENT_FAILURE_DAYS} dniach pomagają "
                "wykryć problemy UX lub integracji z operatorem."
            ),
            "severity": "warning" if recent_failed_checkout_count else "success",
            "count": recent_failed_checkout_count,
            "actionLabel": "Otwórz checkouty",
            "actionUrl": "/admin/payments/paymentcheckoutsession/",
        },
    ]

    return {
        "generatedAt": current_time,
        "staleCheckoutMinutes": PAYMENT_OPERATIONS_STALE_CHECKOUT_MINUTES,
        "recentFailureDays": PAYMENT_OPERATIONS_RECENT_FAILURE_DAYS,
        "totals": totals,
        "sections": sections,
    }
