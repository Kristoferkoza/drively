import uuid
from dataclasses import dataclass
from datetime import timedelta
from decimal import ROUND_HALF_UP, Decimal

from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import models, transaction
from django.utils import timezone
from django.utils.text import slugify

from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

from .catalog import (
    get_catalog_items,
    get_commission_policy_items,
    get_provider_fee_policy_items,
)
from .choices import (
    CheckoutSessionStatus,
    PaymentAccessMode,
    PaymentBillingDocumentStatus,
    PaymentBillingDocumentType,
    PaymentCheckoutConsentType,
    PaymentComplaintStatus,
    PaymentEntitlementGrantSource,
    PaymentEntitlementStatus,
    PaymentOrderStatus,
    PaymentPayoutStatus,
    PaymentProductType,
    PaymentPromotionDiscountType,
    PaymentPromotionRedemptionStatus,
    PaymentProvider,
    PaymentProviderEventStatus,
    PaymentProviderEventType,
    PaymentRefundStatus,
    PaymentScenario,
    PaymentSellerAccountStatus,
    PaymentSellerAccountType,
    PaymentSellerOnboardingStatus,
    PaymentSettlementModel,
    PaymentSubscriptionStatus,
    PaymentTransactionStatus,
)
from .constants import (
    COURSE_ENROLLMENT_COMMISSION_RATE,
    COURSE_ENROLLMENT_PRODUCT_CODE,
    DRIVER_ZONE_MATERIAL_COMMISSION_RATE,
    DRIVER_ZONE_MATERIAL_PRODUCT_CODE,
    PREMIUM_ACCESS_ENTITLEMENT,
    THEORY_ACCESS_ENTITLEMENT,
)
from .models import (
    PaymentBillingDocument,
    PaymentCheckoutConsent,
    PaymentCheckoutSession,
    PaymentCommissionPolicy,
    PaymentComplaint,
    PaymentEntitlement,
    PaymentOrder,
    PaymentOrderLine,
    PaymentPayout,
    PaymentPrice,
    PaymentProduct,
    PaymentPromotionCode,
    PaymentPromotionRedemption,
    PaymentProviderEvent,
    PaymentProviderFeePolicy,
    PaymentRefund,
    PaymentSellerAccount,
    PaymentSubscription,
    PaymentTransaction,
)

PAYMENT_COMPLAINT_OPEN_STATUSES = {
    PaymentComplaintStatus.NEW,
    PaymentComplaintStatus.IN_REVIEW,
}

PAYMENT_OPERATIONS_STALE_CHECKOUT_MINUTES = 30
PAYMENT_OPERATIONS_RECENT_FAILURE_DAYS = 7

MANUAL_CHECKOUT_STATUS_EVENT_TYPES = {
    CheckoutSessionStatus.SUCCEEDED: PaymentProviderEventType.CHECKOUT_SUCCEEDED,
    CheckoutSessionStatus.FAILED: PaymentProviderEventType.CHECKOUT_FAILED,
    CheckoutSessionStatus.CANCELLED: PaymentProviderEventType.CHECKOUT_CANCELLED,
    CheckoutSessionStatus.EXPIRED: PaymentProviderEventType.CHECKOUT_EXPIRED,
}

MANUAL_CHECKOUT_TRANSACTION_STATUSES = {
    CheckoutSessionStatus.SUCCEEDED: PaymentTransactionStatus.SUCCEEDED,
    CheckoutSessionStatus.FAILED: PaymentTransactionStatus.FAILED,
    CheckoutSessionStatus.CANCELLED: PaymentTransactionStatus.CANCELLED,
    CheckoutSessionStatus.EXPIRED: PaymentTransactionStatus.EXPIRED,
}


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
    failed_provider_event_count = PaymentProviderEvent.objects.filter(
        status=PaymentProviderEventStatus.FAILED,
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
        "failedProviderEventCount": failed_provider_event_count,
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
                "Nieprzetworzone albo błędne zdarzenia operatora mogą blokować "
                "finalizację płatności, zwrotów albo uprawnień."
            ),
            "severity": (
                "critical"
                if failed_provider_event_count
                else "warning"
                if pending_provider_event_count
                else "success"
            ),
            "count": failed_provider_event_count + pending_provider_event_count,
            "actionLabel": "Otwórz zdarzenia",
            "actionUrl": "/admin/payments/paymentproviderevent/",
        },
        {
            "code": "OPEN_COMPLAINTS",
            "title": "Otwarte reklamacje płatnicze",
            "description": (
                "Nowe zgłoszenia i sprawy w weryfikacji powinny być obsługiwane "
                "z kolejki supportu."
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
PAYMENT_COMPLAINT_FINAL_STATUSES = {
    PaymentComplaintStatus.RESOLVED,
    PaymentComplaintStatus.REJECTED,
    PaymentComplaintStatus.CANCELLED,
}

CHECKOUT_CONSENT_VERSION = "2026-06"
CHECKOUT_CONSENT_DEFINITIONS = {
    PaymentCheckoutConsentType.TERMS_AND_CONDITIONS: {
        "label": "Regulamin i polityka prywatności",
        "statement": "Akceptuję regulamin Drively oraz politykę prywatności.",
    },
    PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS: {
        "label": "Rozpoczęcie dostępu cyfrowego",
        "statement": (
            "Wyrażam zgodę na rozpoczęcie dostarczania treści lub usługi "
            "cyfrowej przed upływem terminu odstąpienia od umowy."
        ),
    },
    PaymentCheckoutConsentType.REFUND_POLICY: {
        "label": "Polityka odstąpienia i zwrotów",
        "statement": (
            "Przyjmuję do wiadomości zasady odstąpienia od umowy, reklamacji "
            "i wyjątkowych zwrotów opisane dla kupowanego produktu."
        ),
    },
    PaymentCheckoutConsentType.SUBSCRIPTION_RENEWAL: {
        "label": "Automatyczne odnowienie subskrypcji",
        "statement": (
            "Rozumiem, że subskrypcja odnawia się automatycznie, a anulowanie "
            "zatrzymuje kolejne odnowienia bez skracania bieżącego opłaconego okresu."
        ),
    },
}


@dataclass(frozen=True)
class CheckoutResult:
    session: PaymentCheckoutSession

    @property
    def succeeded(self) -> bool:
        return self.session.status == CheckoutSessionStatus.SUCCEEDED


@dataclass(frozen=True)
class CommissionCalculation:
    policy: PaymentCommissionPolicy | None
    rate: Decimal
    fixed_fee_amount: int
    min_fee_amount: int
    max_fee_amount: int | None
    platform_fee_amount: int
    seller_amount: int

    @property
    def snapshot(self) -> dict:
        return {
            "policyCode": self.policy.code if self.policy else "",
            "policyName": self.policy.name if self.policy else "",
            "rate": str(self.rate),
            "fixedFeeAmount": self.fixed_fee_amount,
            "minFeeAmount": self.min_fee_amount,
            "maxFeeAmount": self.max_fee_amount,
        }


@dataclass(frozen=True)
class ProviderFeeCalculation:
    policy: PaymentProviderFeePolicy | None
    rate: Decimal
    fixed_fee_amount: int
    min_fee_amount: int
    max_fee_amount: int | None
    provider_fee_amount: int

    @property
    def snapshot(self) -> dict:
        return {
            "policyCode": self.policy.code if self.policy else "",
            "policyName": self.policy.name if self.policy else "",
            "provider": self.policy.provider if self.policy else PaymentProvider.DEMO,
            "rate": str(self.rate),
            "fixedFeeAmount": self.fixed_fee_amount,
            "minFeeAmount": self.min_fee_amount,
            "maxFeeAmount": self.max_fee_amount,
        }



@dataclass(frozen=True)
class PromotionCalculation:
    promotion_code: PaymentPromotionCode | None
    original_amount: int
    discount_amount: int
    final_amount: int

    @property
    def snapshot(self) -> dict:
        promotion = self.promotion_code
        if promotion is None:
            return {
                "code": "",
                "name": "",
                "discountType": PaymentPromotionDiscountType.NONE,
                "discountPercent": "0.00",
                "discountAmount": 0,
                "bonusEntitlementCode": "",
                "bonusEntitlementLabel": "",
                "bonusDurationDays": None,
                "requiresPurchase": True,
                "restrictions": build_promotion_restrictions_payload(None),
            }
        return {
            "code": promotion.code,
            "name": promotion.name,
            "discountType": promotion.discount_type,
            "discountPercent": str(promotion.discount_percent),
            "discountAmount": promotion.discount_amount,
            "bonusEntitlementCode": promotion.bonus_entitlement_code,
            "bonusEntitlementLabel": promotion.bonus_entitlement_label,
            "bonusDurationDays": promotion.bonus_duration_days,
            "requiresPurchase": promotion.requires_purchase,
            "restrictions": build_promotion_restrictions_payload(promotion),
        }


@dataclass(frozen=True)
class PromotionPreview:
    promotion: PromotionCalculation
    product: PaymentProduct | None
    price: PaymentPrice | None
    currency: str
    source_type: str = ""
    source_id: str = ""
    source_label: str = ""

    @property
    def payload(self) -> dict:
        snapshot = self.promotion.snapshot
        return {
            "code": snapshot["code"],
            "name": snapshot["name"],
            "discountType": snapshot["discountType"],
            "discountPercent": snapshot["discountPercent"],
            "configuredDiscountAmount": snapshot["discountAmount"],
            "originalAmount": self.promotion.original_amount,
            "discountAmount": self.promotion.discount_amount,
            "finalAmount": self.promotion.final_amount,
            "currency": self.currency,
            "requiresPurchase": snapshot["requiresPurchase"],
            "bonusEntitlementCode": snapshot["bonusEntitlementCode"],
            "bonusEntitlementLabel": snapshot["bonusEntitlementLabel"],
            "bonusDurationDays": snapshot["bonusDurationDays"],
            "productCode": self.product.code if self.product is not None else "",
            "productName": self.product.name if self.product is not None else "",
            "productType": self.product.product_type if self.product is not None else "",
            "priceCode": self.price.code if self.price is not None else "",
            "priceLabel": self.price.label if self.price is not None else "",
            "sourceType": self.source_type,
            "sourceId": self.source_id,
            "sourceLabel": self.source_label,
            "restrictions": snapshot["restrictions"],
        }


class PaymentCheckoutError(ValueError):
    pass


def build_provider_reference() -> str:
    now = timezone.now().strftime("%Y%m%d%H%M%S")
    suffix = uuid.uuid4().hex[:8].upper()
    return f"DEMO-{now}-{suffix}"


def normalize_idempotency_key(value) -> str:
    return str(value or "").strip()[:120]


def normalize_promotion_code(value) -> str:
    return str(value or "").strip().upper()[:40]


def normalize_checkout_consent_types(value) -> set[str]:
    if not value:
        return set()
    return {str(item).strip() for item in value if str(item).strip()}


def get_checkout_consent_definition(consent_type: str) -> dict:
    definition = CHECKOUT_CONSENT_DEFINITIONS[consent_type]
    return {
        "consentType": consent_type,
        "version": CHECKOUT_CONSENT_VERSION,
        "label": definition["label"],
        "statement": definition["statement"],
    }


def get_required_checkout_consent_types(product: PaymentProduct) -> list[str]:
    consent_types = [
        PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
        PaymentCheckoutConsentType.REFUND_POLICY,
    ]

    if product.access_mode == PaymentAccessMode.SUBSCRIPTION:
        consent_types.extend(
            (
                PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
                PaymentCheckoutConsentType.SUBSCRIPTION_RENEWAL,
            )
        )
    elif product.product_type == PaymentProductType.DRIVER_ZONE_MATERIAL:
        consent_types.append(PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS)

    return list(dict.fromkeys(consent_types))


def get_required_checkout_consents(product: PaymentProduct) -> list[dict]:
    return [
        get_checkout_consent_definition(consent_type)
        for consent_type in get_required_checkout_consent_types(product)
    ]


def validate_checkout_consents(
    *,
    product: PaymentProduct,
    accepted_consents,
) -> set[str]:
    accepted = normalize_checkout_consent_types(accepted_consents)
    required = set(get_required_checkout_consent_types(product))
    missing = sorted(required - accepted)
    if missing:
        raise PaymentCheckoutError(
            "Zaakceptuj wymagane zgody checkoutu przed utworzeniem płatności."
        )
    return accepted


def build_provider_event_id(*, provider_reference: str, event_type: str) -> str:
    return f"{provider_reference}:{event_type}"


def record_provider_event(
    *,
    event_type: str,
    event_id: str,
    checkout_session: PaymentCheckoutSession | None = None,
    payment_transaction: PaymentTransaction | None = None,
    refund: PaymentRefund | None = None,
    provider: str | None = None,
    payload: dict | None = None,
    status: str = PaymentProviderEventStatus.PROCESSED,
    error: str = "",
) -> PaymentProviderEvent:
    if provider is None:
        provider = (
            checkout_session.provider
            if checkout_session is not None
            else payment_transaction.provider
            if payment_transaction is not None
            else refund.provider
            if refund is not None
            else PaymentProvider.DEMO
        )
    event, _created = PaymentProviderEvent.objects.update_or_create(
        event_id=event_id,
        defaults={
            "provider": provider,
            "event_type": event_type,
            "status": status,
            "checkout_session": checkout_session,
            "transaction": payment_transaction,
            "refund": refund,
            "processed_at": (
                timezone.now()
                if status == PaymentProviderEventStatus.PROCESSED
                else None
            ),
            "payload": payload or {},
            "error": error,
        },
    )
    return event


PAYMENT_SUBSCRIPTION_ENDING_SOON_DAYS = 3


def get_payment_checkout_url(session: PaymentCheckoutSession) -> str:
    return f"/platnosci/{session.uuid}"


def get_payment_billing_document_number_prefix(document_type: str) -> str:
    if document_type == PaymentBillingDocumentType.INVOICE:
        return "FV"
    return "R"


def build_payment_billing_document_number(
    *,
    session: PaymentCheckoutSession,
    document_type: str,
    issue_date=None,
) -> str:
    current_issue_date = issue_date or timezone.localdate()
    number_prefix = get_payment_billing_document_number_prefix(document_type)
    checkout_part = str(session.uuid).replace("-", "")[:12].upper()
    return f"DRV/{number_prefix}/{current_issue_date:%Y/%m}/{checkout_part}"


def get_payment_billing_buyer_name(user) -> str:
    full_name = user.get_full_name().strip()
    return full_name or user.email


def issue_demo_billing_document_for_session(
    *,
    session: PaymentCheckoutSession,
    document_type: str = PaymentBillingDocumentType.RECEIPT,
    buyer_name: str = "",
    buyer_tax_id: str = "",
    buyer_email: str = "",
    download_url: str = "",
    metadata: dict | None = None,
) -> PaymentBillingDocument | None:
    if session.status != CheckoutSessionStatus.SUCCEEDED:
        return None

    order = ensure_order_for_session(session)
    issue_date = timezone.localdate()
    completed_at = session.completed_at or timezone.now()
    sale_date = timezone.localtime(completed_at).date()
    normalized_document_type = document_type or PaymentBillingDocumentType.RECEIPT
    normalized_buyer_name = buyer_name.strip() or get_payment_billing_buyer_name(
        session.user,
    )
    normalized_buyer_tax_id = buyer_tax_id.strip()
    normalized_buyer_email = buyer_email.strip() or session.user.email
    document_number = build_payment_billing_document_number(
        session=session,
        document_type=normalized_document_type,
        issue_date=issue_date,
    )

    document, created = PaymentBillingDocument.objects.update_or_create(
        checkout_session=session,
        document_type=normalized_document_type,
        defaults={
            "user": session.user,
            "order": order,
            "status": PaymentBillingDocumentStatus.ISSUED,
            "number": document_number,
            "buyer_name": normalized_buyer_name,
            "buyer_tax_id": normalized_buyer_tax_id,
            "buyer_email": normalized_buyer_email,
            "issue_date": issue_date,
            "sale_date": sale_date,
            "amount": session.amount,
            "currency": session.currency,
            "provider_reference": session.provider_reference,
            "download_url": download_url.strip(),
            "metadata": {
                "provider": session.provider,
                "sourceType": session.source_type,
                "sourceId": session.source_id,
                "sourceLabel": session.source_label,
                "orderUuid": str(order.uuid),
                "demoDocument": True,
                **(metadata or {}),
            },
        },
    )

    if created:
        record_provider_event(
            event_type=PaymentProviderEventType.BILLING_DOCUMENT_ISSUED,
            event_id=build_provider_event_id(
                provider_reference=session.provider_reference,
                event_type=(
                    f"{PaymentProviderEventType.BILLING_DOCUMENT_ISSUED}:"
                    f"{document.document_type}"
                ),
            ),
            checkout_session=session,
            payload={
                "documentUuid": str(document.uuid),
                "documentType": document.document_type,
                "number": document.number,
                "status": document.status,
                "amount": document.amount,
                "currency": document.currency,
                "issueDate": document.issue_date.isoformat(),
                "demoDocument": True,
            },
        )

    return document


def get_payment_status_notification_key(status: str) -> str:
    return f"checkoutStatus:{status}"


def has_metadata_notification(metadata: dict | None, key: str) -> bool:
    notifications = (metadata or {}).get("notifications") or {}
    return bool(notifications.get(key))


def mark_metadata_notification_sent(obj, key: str, *, sent_at=None) -> None:
    current_time = sent_at or timezone.now()
    metadata = dict(obj.metadata or {})
    notifications = dict(metadata.get("notifications") or {})
    notifications[key] = current_time.isoformat()
    metadata["notifications"] = notifications
    obj.metadata = metadata
    obj.save(update_fields=("metadata", "updated_at"))


def notify_checkout_terminal_status(session: PaymentCheckoutSession) -> None:
    if session.status not in (
        CheckoutSessionStatus.SUCCEEDED,
        CheckoutSessionStatus.FAILED,
        CheckoutSessionStatus.CANCELLED,
        CheckoutSessionStatus.EXPIRED,
    ):
        return

    notification_key = get_payment_status_notification_key(session.status)
    if has_metadata_notification(session.metadata, notification_key):
        return

    if session.status == CheckoutSessionStatus.SUCCEEDED:
        title = "Płatność została przyjęta"
        message = (
            "Płatność w Drively została potwierdzona, a dostęp lub zamówienie "
            "zostały zaktualizowane."
        )
        status = UserNotificationStatus.SUCCESS
        priority = UserNotificationPriority.MEDIUM
    elif session.status == CheckoutSessionStatus.FAILED:
        title = "Płatność została odrzucona"
        message = session.failure_reason or (
            "Operator odrzucił płatność. Możesz wrócić do produktu i spróbować ponownie."
        )
        status = UserNotificationStatus.ERROR
        priority = UserNotificationPriority.HIGH
    elif session.status == CheckoutSessionStatus.CANCELLED:
        title = "Płatność została anulowana"
        message = session.failure_reason or "Checkout został anulowany przed opłaceniem."
        status = UserNotificationStatus.WARNING
        priority = UserNotificationPriority.MEDIUM
    else:
        title = "Płatność wygasła"
        message = session.failure_reason or (
            "Sesja płatności wygasła przed potwierdzeniem przez operatora."
        )
        status = UserNotificationStatus.WARNING
        priority = UserNotificationPriority.MEDIUM

    create_user_notification(
        user=session.user,
        notification_type=UserNotificationType.PAYMENT_STATUS,
        title=title,
        message=message,
        status=status,
        priority=priority,
        action_url=get_payment_checkout_url(session),
        action_label="Otwórz płatność",
    )
    mark_metadata_notification_sent(session, notification_key)


def notify_payment_refund_succeeded(refund: PaymentRefund) -> None:
    notification_key = f"refund:{refund.uuid}:succeeded"
    if has_metadata_notification(refund.metadata, notification_key):
        return

    create_user_notification(
        user=refund.checkout_session.user,
        notification_type=UserNotificationType.PAYMENT_REFUND,
        title="Zwrot płatności został zapisany",
        message=(
            "Support Drively utworzył zwrot powiązany z Twoją płatnością. "
            "Szczegóły znajdziesz przy płatności."
        ),
        status=UserNotificationStatus.SUCCESS,
        priority=UserNotificationPriority.MEDIUM,
        action_url=get_payment_checkout_url(refund.checkout_session),
        action_label="Otwórz płatność",
    )
    mark_metadata_notification_sent(refund, notification_key)


def notify_payment_subscription_expired(subscription: PaymentSubscription) -> None:
    notification_key = f"subscription:{subscription.uuid}:expired"
    if has_metadata_notification(subscription.metadata, notification_key):
        return

    create_user_notification(
        user=subscription.user,
        notification_type=UserNotificationType.PAYMENT_SUBSCRIPTION,
        title="Subskrypcja wygasła",
        message=(
            "Opłacony okres subskrypcji dobiegł końca. Dostęp powiązany z tym "
            "planem został zaktualizowany."
        ),
        status=UserNotificationStatus.WARNING,
        priority=UserNotificationPriority.MEDIUM,
        action_url="/profil/platnosci",
        action_label="Otwórz płatności",
    )
    mark_metadata_notification_sent(subscription, notification_key)


def notify_payment_subscription_ending_soon(
    *,
    subscription: PaymentSubscription,
    now=None,
    window_days: int = PAYMENT_SUBSCRIPTION_ENDING_SOON_DAYS,
) -> bool:
    current_time = now or timezone.now()
    notification_key = f"subscription:{subscription.uuid}:ending_soon"
    if has_metadata_notification(subscription.metadata, notification_key):
        return False

    create_user_notification(
        user=subscription.user,
        notification_type=UserNotificationType.PAYMENT_SUBSCRIPTION,
        title="Subskrypcja kończy się wkrótce",
        message=(
            "Opłacony okres subskrypcji kończy się niedługo. "
            "Sprawdź swoje płatności, jeśli chcesz zachować dostęp."
        ),
        status=UserNotificationStatus.INFO,
        priority=UserNotificationPriority.MEDIUM,
        action_url="/profil/platnosci",
        action_label="Otwórz płatności",
    )
    mark_metadata_notification_sent(subscription, notification_key, sent_at=current_time)
    record_provider_event(
        provider=PaymentProvider.MANUAL,
        event_type=PaymentProviderEventType.SUBSCRIPTION_ENDING_SOON,
        event_id=(
            f"subscription:{subscription.uuid}:"
            f"{PaymentProviderEventType.SUBSCRIPTION_ENDING_SOON}"
        ),
        checkout_session=subscription.checkout_session,
        payload={
            "subscriptionUuid": str(subscription.uuid),
            "currentPeriodEnd": subscription.current_period_end.isoformat(),
            "windowDays": window_days,
            "notifiedAt": current_time.isoformat(),
        },
    )
    return True


def notify_payment_subscriptions_ending_soon(
    *,
    now=None,
    days: int = PAYMENT_SUBSCRIPTION_ENDING_SOON_DAYS,
    batch_size: int = 100,
) -> int:
    current_time = now or timezone.now()
    window_days = max(1, int(days))
    window_end = current_time + timedelta(days=window_days)
    subscription_ids = list(
        PaymentSubscription.objects.filter(
            status=PaymentSubscriptionStatus.ACTIVE,
            current_period_end__gt=current_time,
            current_period_end__lte=window_end,
        )
        .order_by("current_period_end", "id")
        .values_list("id", flat=True)[: max(1, batch_size)]
    )

    notified_count = 0
    for subscription_id in subscription_ids:
        subscription = PaymentSubscription.objects.select_related(
            "checkout_session",
            "user",
        ).get(pk=subscription_id)
        if notify_payment_subscription_ending_soon(
            subscription=subscription,
            now=current_time,
            window_days=window_days,
        ):
            notified_count += 1
    return notified_count


def can_cancel_payment_complaint(complaint: PaymentComplaint) -> bool:
    return complaint.status in PAYMENT_COMPLAINT_OPEN_STATUSES


def get_payment_complaint_checkout_url(complaint: PaymentComplaint) -> str:
    return get_payment_checkout_url(complaint.checkout_session)


def get_payment_complaint_admin_url(status: str = PaymentComplaintStatus.NEW) -> str:
    return f"/platnosci/reklamacje?status={status}"


def notify_payment_complaint_created(complaint: PaymentComplaint) -> None:
    create_user_notification(
        user=complaint.user,
        notification_type=UserNotificationType.PAYMENT_COMPLAINT,
        title="Przyjęliśmy zgłoszenie płatności",
        message=(
            "Support Drively otrzymał Twoje zgłoszenie płatnicze. "
            "Decyzja i ewentualny zwrot pojawią się przy tej płatności."
        ),
        status=UserNotificationStatus.INFO,
        priority=UserNotificationPriority.MEDIUM,
        action_url=get_payment_complaint_checkout_url(complaint),
        action_label="Otwórz płatność",
    )

    staff_users = get_user_model().objects.filter(is_active=True, is_staff=True).exclude(
        id=complaint.user_id,
    )
    for staff_user in staff_users:
        create_user_notification(
            user=staff_user,
            notification_type=UserNotificationType.PAYMENT_COMPLAINT,
            title="Nowe zgłoszenie płatnicze",
            message=(
                f"{complaint.user.email} utworzył zgłoszenie: {complaint.subject}. "
                "Sprawdź kolejkę reklamacji płatności."
            ),
            status=UserNotificationStatus.WARNING,
            priority=UserNotificationPriority.HIGH,
            action_url=get_payment_complaint_admin_url(PaymentComplaintStatus.NEW),
            action_label="Otwórz kolejkę",
        )


def notify_payment_complaint_status_updated(
    *,
    complaint: PaymentComplaint,
    actor,
) -> None:
    if (
        complaint.status == PaymentComplaintStatus.CANCELLED
        and actor.id == complaint.user_id
    ):
        return

    if complaint.status == PaymentComplaintStatus.IN_REVIEW:
        title = "Support weryfikuje zgłoszenie płatności"
        message = "Twoje zgłoszenie płatnicze jest sprawdzane przez support Drively."
        notification_status = UserNotificationStatus.INFO
        priority = UserNotificationPriority.MEDIUM
    elif complaint.status == PaymentComplaintStatus.RESOLVED:
        title = "Zgłoszenie płatności zostało rozwiązane"
        if complaint.refund_id is not None:
            message = (
                "Support zaakceptował reklamację i utworzył powiązany zwrot demo. "
                "Szczegóły znajdziesz przy płatności."
            )
        else:
            message = (
                "Support zakończył obsługę zgłoszenia płatniczego. "
                "Szczegóły decyzji znajdziesz przy płatności."
            )
        notification_status = UserNotificationStatus.SUCCESS
        priority = UserNotificationPriority.MEDIUM
    elif complaint.status == PaymentComplaintStatus.REJECTED:
        title = "Zgłoszenie płatności zostało odrzucone"
        message = "Support zapisał decyzję odmowną przy Twoim zgłoszeniu płatniczym."
        notification_status = UserNotificationStatus.WARNING
        priority = UserNotificationPriority.MEDIUM
    elif complaint.status == PaymentComplaintStatus.CANCELLED:
        title = "Zgłoszenie płatności zostało anulowane"
        message = (
            "Support anulował zgłoszenie płatnicze. "
            "Szczegóły znajdziesz przy płatności."
        )
        notification_status = UserNotificationStatus.INFO
        priority = UserNotificationPriority.LOW
    else:
        return

    create_user_notification(
        user=complaint.user,
        notification_type=UserNotificationType.PAYMENT_COMPLAINT,
        title=title,
        message=message,
        status=notification_status,
        priority=priority,
        action_url=get_payment_complaint_checkout_url(complaint),
        action_label="Otwórz płatność",
    )


def build_payment_complaint_event_id(
    *,
    complaint: PaymentComplaint,
    event_type: str,
) -> str:
    if event_type == PaymentProviderEventType.COMPLAINT_UPDATED:
        return f"complaint:{complaint.uuid}:{event_type}:{uuid.uuid4().hex[:12]}"
    return f"complaint:{complaint.uuid}:{event_type}"


def record_payment_complaint_event(
    *,
    complaint: PaymentComplaint,
    event_type: str,
    actor=None,
    note: str = "",
) -> PaymentProviderEvent:
    return record_provider_event(
        event_type=event_type,
        event_id=build_payment_complaint_event_id(
            complaint=complaint,
            event_type=event_type,
        ),
        checkout_session=complaint.checkout_session,
        provider=PaymentProvider.MANUAL,
        payload={
            "complaintUuid": str(complaint.uuid),
            "complaintType": complaint.complaint_type,
            "status": complaint.status,
            "requestedAmount": complaint.requested_amount,
            "currency": complaint.currency,
            "refundUuid": str(complaint.refund.uuid) if complaint.refund_id else "",
            "refundAmount": complaint.refund.amount if complaint.refund_id else None,
            "actorEmail": getattr(actor, "email", "") or "",
            "note": note,
        },
    )


def create_payment_complaint(
    *,
    user,
    checkout_session: PaymentCheckoutSession,
    complaint_type: str,
    subject: str,
    message: str,
    contact_email: str = "",
    requested_amount: int | None = None,
) -> PaymentComplaint:
    complaint = PaymentComplaint.objects.create(
        user=user,
        checkout_session=checkout_session,
        complaint_type=complaint_type,
        subject=subject.strip(),
        message=message.strip(),
        contact_email=contact_email.strip(),
        requested_amount=requested_amount,
        currency=checkout_session.currency,
    )
    record_payment_complaint_event(
        complaint=complaint,
        event_type=PaymentProviderEventType.COMPLAINT_CREATED,
        actor=user,
    )
    notify_payment_complaint_created(complaint)
    return complaint


@transaction.atomic
def update_payment_complaint_status(
    *,
    complaint: PaymentComplaint,
    status: str,
    actor,
    resolution_note: str = "",
    create_refund: bool = False,
    refund_amount: int | None = None,
) -> PaymentComplaint:
    now = timezone.now()
    complaint.status = status
    complaint.handled_by = actor
    complaint.handled_at = now
    complaint.resolution_note = resolution_note.strip()
    complaint.resolved_at = now if status in PAYMENT_COMPLAINT_FINAL_STATUSES else None

    if create_refund:
        if status != PaymentComplaintStatus.RESOLVED:
            raise PaymentCheckoutError("Zwrot można utworzyć tylko przy zaakceptowanej reklamacji.")
        if complaint.refund_id is not None:
            raise PaymentCheckoutError("To zgłoszenie ma już powiązany zwrot.")
        refund = create_demo_refund_for_session(
            session=complaint.checkout_session,
            amount=refund_amount,
            reason=complaint.resolution_note,
        )
        complaint.refund = refund

    complaint.save(
        update_fields=(
            "status",
            "refund",
            "handled_by",
            "handled_at",
            "resolved_at",
            "resolution_note",
            "updated_at",
        )
    )
    record_payment_complaint_event(
        complaint=complaint,
        event_type=PaymentProviderEventType.COMPLAINT_UPDATED,
        actor=actor,
        note=complaint.resolution_note,
    )
    notify_payment_complaint_status_updated(complaint=complaint, actor=actor)
    return complaint


def cancel_payment_complaint_for_user(
    *,
    complaint: PaymentComplaint,
    user,
) -> PaymentComplaint:
    if complaint.user_id != user.id or not can_cancel_payment_complaint(complaint):
        raise PaymentCheckoutError("Tego zgłoszenia nie można już anulować.")
    return update_payment_complaint_status(
        complaint=complaint,
        status=PaymentComplaintStatus.CANCELLED,
        actor=user,
        resolution_note="Zgłoszenie anulowane przez użytkownika.",
    )


def record_checkout_consents(
    *,
    session: PaymentCheckoutSession,
    accepted_consents,
    ip_address: str = "",
    user_agent: str = "",
) -> list[PaymentCheckoutConsent]:
    accepted = normalize_checkout_consent_types(accepted_consents)
    consent_records = []
    for consent_type in get_required_checkout_consent_types(session.product):
        if consent_type not in accepted:
            continue
        definition = get_checkout_consent_definition(consent_type)
        consent, _created = PaymentCheckoutConsent.objects.update_or_create(
            checkout_session=session,
            consent_type=consent_type,
            version=definition["version"],
            defaults={
                "label": definition["label"],
                "statement": definition["statement"],
                "ip_address": ip_address or None,
                "user_agent": user_agent[:255],
                "metadata": {
                    "productCode": session.product.code,
                    "priceCode": session.price.code if session.price_id else "",
                    "sourceType": session.source_type,
                    "sourceId": session.source_id,
                },
            },
        )
        consent_records.append(consent)
    return consent_records


def ensure_idempotent_checkout_matches_request(
    *,
    session: PaymentCheckoutSession,
    product: PaymentProduct,
    price: PaymentPrice | None,
    promotion_code: PaymentPromotionCode | None,
    amount: int,
    currency: str,
    source_type: str,
    source_id: str,
) -> None:
    price_id = price.id if price is not None else None
    promotion_code_id = promotion_code.id if promotion_code is not None else None
    if (
        session.product_id != product.id
        or session.price_id != price_id
        or session.promotion_code_id != promotion_code_id
        or session.amount != amount
        or session.currency != currency
        or session.source_type != source_type
        or session.source_id != source_id
    ):
        raise PaymentCheckoutError(
            "Klucz idempotencji został już użyty dla innej płatności."
        )


def normalize_payment_scenario(value) -> str:
    if value in (None, ""):
        return PaymentScenario.SUCCESS
    if value not in PaymentScenario.values:
        raise PaymentCheckoutError("Nieobsługiwany scenariusz płatności testowej.")
    return value


def calculate_platform_fee(amount: int, commission_rate: Decimal) -> int:
    fee = (Decimal(amount) * commission_rate / Decimal("100")).quantize(
        Decimal("1"),
        rounding=ROUND_HALF_UP,
    )
    return int(fee)


def calculate_proportional_amount(*, base_amount: int, amount: int, total_amount: int) -> int:
    if not base_amount or not amount or not total_amount:
        return 0
    proportional = (Decimal(base_amount) * Decimal(amount) / Decimal(total_amount)).quantize(
        Decimal("1"),
        rounding=ROUND_HALF_UP,
    )
    return int(proportional)


def calculate_percentage_discount(amount: int, discount_percent: Decimal) -> int:
    discount = (Decimal(amount) * discount_percent / Decimal("100")).quantize(
        Decimal("1"),
        rounding=ROUND_HALF_UP,
    )
    return int(discount)


def promotion_code_matches_checkout(
    *,
    promotion_code: PaymentPromotionCode,
    product: PaymentProduct,
    price: PaymentPrice | None,
    amount: int,
    currency: str,
    source_type: str,
    source_id: str,
    requires_purchase: bool,
    at=None,
) -> bool:
    current_time = at or timezone.now()
    if not promotion_code.is_active:
        return False
    if promotion_code.starts_at > current_time:
        return False
    if promotion_code.ends_at and promotion_code.ends_at <= current_time:
        return False
    if promotion_code.requires_purchase != requires_purchase:
        return False
    if promotion_code.currency != currency:
        return False
    if promotion_code.minimum_amount and amount < promotion_code.minimum_amount:
        return False
    if promotion_code.applies_to_product_type and (
        promotion_code.applies_to_product_type != product.product_type
    ):
        return False
    if promotion_code.applies_to_product_id and promotion_code.applies_to_product_id != product.id:
        return False
    if price is not None and promotion_code.applies_to_price_id and (
        promotion_code.applies_to_price_id != price.id
    ):
        return False
    if price is None and promotion_code.applies_to_price_id:
        return False
    if promotion_code.source_type and promotion_code.source_type != source_type:
        return False
    if promotion_code.source_id and promotion_code.source_id != source_id:
        return False
    return True


def get_promotion_code_or_none(raw_code: str) -> PaymentPromotionCode | None:
    normalized_code = normalize_promotion_code(raw_code)
    if not normalized_code:
        return None
    return PaymentPromotionCode.objects.filter(code=normalized_code).first()


def count_reserved_promotion_redemptions(
    *,
    promotion_code: PaymentPromotionCode,
    user=None,
    exclude_checkout_session: PaymentCheckoutSession | None = None,
) -> int:
    queryset = PaymentPromotionRedemption.objects.filter(
        promotion_code=promotion_code,
        status__in=(
            PaymentPromotionRedemptionStatus.APPLIED,
            PaymentPromotionRedemptionStatus.REDEEMED,
        ),
    )
    if user is not None:
        queryset = queryset.filter(user=user)
    if exclude_checkout_session is not None:
        queryset = queryset.exclude(checkout_session=exclude_checkout_session)
    return queryset.count()


def build_promotion_restrictions_payload(
    promotion_code: PaymentPromotionCode | None,
) -> dict:
    if promotion_code is None:
        return {
            "minimumAmount": 0,
            "startsAt": None,
            "endsAt": None,
            "maxRedemptions": None,
            "maxRedemptionsPerUser": 0,
            "appliesToProductType": "",
            "appliesToProductCode": "",
            "appliesToProductName": "",
            "appliesToPriceCode": "",
            "appliesToPriceLabel": "",
            "sourceType": "",
            "sourceId": "",
        }

    return {
        "minimumAmount": promotion_code.minimum_amount,
        "startsAt": promotion_code.starts_at.isoformat()
        if promotion_code.starts_at
        else None,
        "endsAt": promotion_code.ends_at.isoformat() if promotion_code.ends_at else None,
        "maxRedemptions": promotion_code.max_redemptions,
        "maxRedemptionsPerUser": promotion_code.max_redemptions_per_user,
        "appliesToProductType": promotion_code.applies_to_product_type,
        "appliesToProductCode": promotion_code.applies_to_product.code
        if promotion_code.applies_to_product_id
        else "",
        "appliesToProductName": promotion_code.applies_to_product.name
        if promotion_code.applies_to_product_id
        else "",
        "appliesToPriceCode": promotion_code.applies_to_price.code
        if promotion_code.applies_to_price_id
        else "",
        "appliesToPriceLabel": promotion_code.applies_to_price.label
        if promotion_code.applies_to_price_id
        else "",
        "sourceType": promotion_code.source_type,
        "sourceId": promotion_code.source_id,
    }


def validate_promotion_code_usage(
    *,
    promotion_code: PaymentPromotionCode,
    user,
    product: PaymentProduct,
    price: PaymentPrice | None,
    amount: int,
    currency: str,
    source_type: str,
    source_id: str,
    requires_purchase: bool,
    exclude_checkout_session: PaymentCheckoutSession | None = None,
) -> None:
    if not promotion_code_matches_checkout(
        promotion_code=promotion_code,
        product=product,
        price=price,
        amount=amount,
        currency=currency,
        source_type=source_type,
        source_id=source_id,
        requires_purchase=requires_purchase,
    ):
        raise PaymentCheckoutError("Kod promocyjny nie jest dostępny dla tej płatności.")

    if promotion_code.max_redemptions is not None:
        reserved_redemptions = count_reserved_promotion_redemptions(
            promotion_code=promotion_code,
            exclude_checkout_session=exclude_checkout_session,
        )
        if reserved_redemptions >= promotion_code.max_redemptions:
            raise PaymentCheckoutError("Limit wykorzystań kodu promocyjnego został wyczerpany.")

    if promotion_code.max_redemptions_per_user:
        user_redemptions = count_reserved_promotion_redemptions(
            promotion_code=promotion_code,
            user=user,
            exclude_checkout_session=exclude_checkout_session,
        )
        if user_redemptions >= promotion_code.max_redemptions_per_user:
            raise PaymentCheckoutError(
                "Kod promocyjny został już wykorzystany przez tego użytkownika."
            )


def calculate_promotion(
    *,
    raw_code: str,
    user,
    product: PaymentProduct,
    price: PaymentPrice | None,
    amount: int,
    currency: str,
    source_type: str = "",
    source_id: str = "",
    requires_purchase: bool = True,
    exclude_checkout_session: PaymentCheckoutSession | None = None,
) -> PromotionCalculation:
    promotion_code = get_promotion_code_or_none(raw_code)
    if promotion_code is None:
        if normalize_promotion_code(raw_code):
            raise PaymentCheckoutError("Kod promocyjny nie istnieje albo jest nieaktywny.")
        return PromotionCalculation(
            promotion_code=None,
            original_amount=amount,
            discount_amount=0,
            final_amount=amount,
        )

    validate_promotion_code_usage(
        promotion_code=promotion_code,
        user=user,
        product=product,
        price=price,
        amount=amount,
        currency=currency,
        source_type=source_type,
        source_id=source_id,
        requires_purchase=requires_purchase,
        exclude_checkout_session=exclude_checkout_session,
    )

    if promotion_code.discount_type == PaymentPromotionDiscountType.PERCENTAGE:
        discount_amount = calculate_percentage_discount(
            amount,
            promotion_code.discount_percent,
        )
    elif promotion_code.discount_type == PaymentPromotionDiscountType.FIXED_AMOUNT:
        discount_amount = promotion_code.discount_amount
    else:
        discount_amount = 0

    discount_amount = min(max(0, discount_amount), amount)
    return PromotionCalculation(
        promotion_code=promotion_code,
        original_amount=amount,
        discount_amount=discount_amount,
        final_amount=amount - discount_amount,
    )


def build_promotion_preview(
    *,
    user,
    raw_code: str,
    product: PaymentProduct,
    price: PaymentPrice | None,
    amount: int,
    currency: str,
    source_type: str = "",
    source_id: str = "",
    source_label: str = "",
    requires_purchase: bool = True,
) -> PromotionPreview:
    promotion = calculate_promotion(
        raw_code=raw_code,
        user=user,
        product=product,
        price=price,
        amount=amount,
        currency=currency,
        source_type=source_type,
        source_id=source_id,
        requires_purchase=requires_purchase,
    )
    if promotion.promotion_code is None:
        raise PaymentCheckoutError("Podaj kod promocyjny do sprawdzenia.")

    return PromotionPreview(
        promotion=promotion,
        product=product,
        price=price,
        currency=currency,
        source_type=source_type,
        source_id=source_id,
        source_label=source_label,
    )


def preview_promotion_code_for_price(
    *,
    user,
    raw_code: str,
    price_code: str,
) -> PromotionPreview:
    price = get_price_or_raise(price_code)
    return build_promotion_preview(
        user=user,
        raw_code=raw_code,
        product=price.product,
        price=price,
        amount=price.amount,
        currency=price.currency,
        source_label=price.label,
        requires_purchase=True,
    )


def preview_promotion_code_for_dynamic_checkout(
    *,
    user,
    raw_code: str,
    product_code: str,
    amount: int,
    currency: str,
    source_type: str,
    source_id: str,
    source_label: str,
) -> PromotionPreview:
    product = get_product_or_raise(product_code)
    return build_promotion_preview(
        user=user,
        raw_code=raw_code,
        product=product,
        price=None,
        amount=amount,
        currency=currency,
        source_type=source_type,
        source_id=source_id,
        source_label=source_label,
        requires_purchase=True,
    )


def preview_standalone_promotion_code(
    *,
    user,
    raw_code: str,
) -> PromotionPreview:
    promotion_code = get_promotion_code_or_none(raw_code)
    if promotion_code is None or promotion_code.requires_purchase:
        raise PaymentCheckoutError("Kod promocyjny nie jest dostępny jako samodzielny grant.")
    if not promotion_code.bonus_entitlement_code:
        raise PaymentCheckoutError("Kod promocyjny nie nadaje samodzielnego dostępu.")

    product = promotion_code.bonus_product or promotion_code.applies_to_product
    fallback_product = product or PaymentProduct.objects.filter(is_active=True).first()
    if fallback_product is None:
        raise PaymentCheckoutError("Katalog produktów płatniczych nie jest gotowy.")

    return build_promotion_preview(
        user=user,
        raw_code=raw_code,
        product=fallback_product,
        price=None,
        amount=0,
        currency=promotion_code.currency,
        requires_purchase=False,
    )


def resolve_commission_policy(
    *,
    product: PaymentProduct,
    source_type: str = "",
    source_id: str = "",
    at=None,
) -> PaymentCommissionPolicy | None:
    current_time = at or timezone.now()
    policies = (
        PaymentCommissionPolicy.objects.filter(is_active=True)
        .filter(models.Q(starts_at__lte=current_time))
        .filter(models.Q(ends_at__isnull=True) | models.Q(ends_at__gt=current_time))
        .filter(models.Q(product_type="") | models.Q(product_type=product.product_type))
        .filter(models.Q(source_type="") | models.Q(source_type=source_type))
        .filter(models.Q(source_id="") | models.Q(source_id=source_id))
    )

    def policy_score(policy: PaymentCommissionPolicy) -> tuple[int, int, int, int]:
        source_id_score = 1 if policy.source_id and policy.source_id == source_id else 0
        source_type_score = (
            1 if policy.source_type and policy.source_type == source_type else 0
        )
        product_score = 1 if policy.product_type == product.product_type else 0
        return (source_id_score, source_type_score, product_score, policy.priority)

    return max(policies, key=policy_score, default=None)


def calculate_commission(
    *,
    amount: int,
    product: PaymentProduct,
    commission_rate: Decimal | None = None,
    source_type: str = "",
    source_id: str = "",
) -> CommissionCalculation:
    policy = resolve_commission_policy(
        product=product,
        source_type=source_type,
        source_id=source_id,
    )
    rate = policy.rate if policy is not None else commission_rate or Decimal("0.00")
    fixed_fee_amount = policy.fixed_fee_amount if policy is not None else 0
    min_fee_amount = policy.min_fee_amount if policy is not None else 0
    max_fee_amount = policy.max_fee_amount if policy is not None else None

    platform_fee_amount = calculate_platform_fee(amount, rate) + fixed_fee_amount
    if min_fee_amount:
        platform_fee_amount = max(platform_fee_amount, min_fee_amount)
    if max_fee_amount is not None:
        platform_fee_amount = min(platform_fee_amount, max_fee_amount)
    platform_fee_amount = min(platform_fee_amount, amount)

    return CommissionCalculation(
        policy=policy,
        rate=rate,
        fixed_fee_amount=fixed_fee_amount,
        min_fee_amount=min_fee_amount,
        max_fee_amount=max_fee_amount,
        platform_fee_amount=platform_fee_amount,
        seller_amount=amount - platform_fee_amount,
    )


def resolve_provider_fee_policy(
    *,
    product: PaymentProduct,
    provider: str = PaymentProvider.DEMO,
    source_type: str = "",
    source_id: str = "",
    at=None,
) -> PaymentProviderFeePolicy | None:
    current_time = at or timezone.now()
    policies = (
        PaymentProviderFeePolicy.objects.filter(is_active=True)
        .filter(models.Q(starts_at__lte=current_time))
        .filter(models.Q(ends_at__isnull=True) | models.Q(ends_at__gt=current_time))
        .filter(models.Q(provider="") | models.Q(provider=provider))
        .filter(models.Q(product_type="") | models.Q(product_type=product.product_type))
        .filter(models.Q(source_type="") | models.Q(source_type=source_type))
        .filter(models.Q(source_id="") | models.Q(source_id=source_id))
    )

    def policy_score(policy: PaymentProviderFeePolicy) -> tuple[int, int, int, int, int]:
        source_id_score = 1 if policy.source_id and policy.source_id == source_id else 0
        source_type_score = (
            1 if policy.source_type and policy.source_type == source_type else 0
        )
        product_score = 1 if policy.product_type == product.product_type else 0
        provider_score = 1 if policy.provider == provider else 0
        return (
            source_id_score,
            source_type_score,
            product_score,
            provider_score,
            policy.priority,
        )

    return max(policies, key=policy_score, default=None)


def calculate_provider_fee(
    *,
    amount: int,
    product: PaymentProduct,
    provider: str = PaymentProvider.DEMO,
    source_type: str = "",
    source_id: str = "",
) -> ProviderFeeCalculation:
    policy = resolve_provider_fee_policy(
        product=product,
        provider=provider,
        source_type=source_type,
        source_id=source_id,
    )
    rate = policy.rate if policy is not None else Decimal("0.00")
    fixed_fee_amount = policy.fixed_fee_amount if policy is not None else 0
    min_fee_amount = policy.min_fee_amount if policy is not None else 0
    max_fee_amount = policy.max_fee_amount if policy is not None else None

    provider_fee_amount = calculate_platform_fee(amount, rate) + fixed_fee_amount
    if min_fee_amount:
        provider_fee_amount = max(provider_fee_amount, min_fee_amount)
    if max_fee_amount is not None:
        provider_fee_amount = min(provider_fee_amount, max_fee_amount)
    provider_fee_amount = min(provider_fee_amount, amount)

    return ProviderFeeCalculation(
        policy=policy,
        rate=rate,
        fixed_fee_amount=fixed_fee_amount,
        min_fee_amount=min_fee_amount,
        max_fee_amount=max_fee_amount,
        provider_fee_amount=provider_fee_amount,
    )


def ensure_platform_seller_account() -> PaymentSellerAccount:
    seller_account, _created = PaymentSellerAccount.objects.update_or_create(
        source_type="platform",
        source_id="drively",
        defaults={
            "account_type": PaymentSellerAccountType.PLATFORM,
            "display_name": "Drively",
            "status": PaymentSellerAccountStatus.ACTIVE,
            "provider": PaymentProvider.DEMO,
            "provider_account_id": "demo_platform_drively",
            "onboarding_status": PaymentSellerOnboardingStatus.ACTIVE,
            "settlement_model": PaymentSettlementModel.PLATFORM_DIRECT,
            "payouts_managed_by_provider": False,
            "currency": "PLN",
        },
    )
    return seller_account


def ensure_school_seller_account(school) -> PaymentSellerAccount:
    seller_account, _created = PaymentSellerAccount.objects.update_or_create(
        source_type="school",
        source_id=str(school.uuid),
        defaults={
            "account_type": PaymentSellerAccountType.SCHOOL,
            "display_name": school.name,
            "status": PaymentSellerAccountStatus.ACTIVE,
            "provider": PaymentProvider.DEMO,
            "provider_account_id": f"demo_school_{school.uuid}",
            "onboarding_status": PaymentSellerOnboardingStatus.ACTIVE,
            "settlement_model": PaymentSettlementModel.PROVIDER_SPLIT,
            "payouts_managed_by_provider": True,
            "currency": "PLN",
            "metadata": {
                "schoolUuid": str(school.uuid),
                "city": getattr(school, "city", ""),
                "settlementNote": "Środki szkoły są rozdzielane przez operatora płatności.",
            },
        },
    )
    return seller_account


def ensure_driver_zone_material_seller_account(post) -> PaymentSellerAccount:
    author_name = (post.author_name or "Autor materiałów").strip()
    source_id = slugify(author_name) or str(post.uuid)
    seller_account, _created = PaymentSellerAccount.objects.update_or_create(
        source_type="driver_zone_author",
        source_id=source_id,
        defaults={
            "account_type": PaymentSellerAccountType.AUTHOR,
            "display_name": author_name,
            "status": PaymentSellerAccountStatus.NEEDS_VERIFICATION,
            "provider": PaymentProvider.DEMO,
            "provider_account_id": f"demo_author_{source_id}",
            "onboarding_status": PaymentSellerOnboardingStatus.PENDING,
            "settlement_model": PaymentSettlementModel.PROVIDER_SPLIT,
            "payouts_managed_by_provider": True,
            "currency": "PLN",
            "metadata": {
                "authorName": author_name,
                "samplePostUuid": str(post.uuid),
                "settlementNote": "Środki autora są rozdzielane przez operatora płatności.",
            },
        },
    )
    return seller_account


def sync_commission_policies():
    for item in get_commission_policy_items():
        PaymentCommissionPolicy.objects.update_or_create(
            code=item["code"],
            defaults={
                "name": item["name"],
                "product_type": item.get("product_type", ""),
                "source_type": item.get("source_type", ""),
                "source_id": item.get("source_id", ""),
                "rate": item.get("rate", Decimal("0.00")),
                "fixed_fee_amount": item.get("fixed_fee_amount", 0),
                "min_fee_amount": item.get("min_fee_amount", 0),
                "max_fee_amount": item.get("max_fee_amount"),
                "currency": item.get("currency", "PLN"),
                "priority": item.get("priority", 100),
                "is_active": item.get("is_active", True),
                "metadata": item.get("metadata", {}),
            },
        )


def sync_provider_fee_policies():
    for item in get_provider_fee_policy_items():
        PaymentProviderFeePolicy.objects.update_or_create(
            code=item["code"],
            defaults={
                "name": item["name"],
                "provider": item.get("provider", PaymentProvider.DEMO),
                "product_type": item.get("product_type", ""),
                "source_type": item.get("source_type", ""),
                "source_id": item.get("source_id", ""),
                "rate": item.get("rate", Decimal("0.00")),
                "fixed_fee_amount": item.get("fixed_fee_amount", 0),
                "min_fee_amount": item.get("min_fee_amount", 0),
                "max_fee_amount": item.get("max_fee_amount"),
                "currency": item.get("currency", "PLN"),
                "priority": item.get("priority", 100),
                "is_active": item.get("is_active", True),
                "metadata": item.get("metadata", {}),
            },
        )


def sync_payment_catalog():
    sync_commission_policies()
    sync_provider_fee_policies()
    for item in get_catalog_items():
        product, _created = PaymentProduct.objects.update_or_create(
            code=item["code"],
            defaults={
                "name": item["name"],
                "description": item["description"],
                "product_type": item["product_type"],
                "access_mode": item["access_mode"],
                "is_active": True,
                "metadata": item.get("metadata", {}),
            },
        )
        for price_data in item["prices"]:
            PaymentPrice.objects.update_or_create(
                code=price_data["code"],
                defaults={
                    "product": product,
                    "label": price_data["label"],
                    "amount": price_data["amount"],
                    "currency": price_data.get("currency", "PLN"),
                    "billing_period": price_data["billing_period"],
                    "duration_days": price_data.get("duration_days"),
                    "platform_commission_rate": price_data["platform_commission_rate"],
                    "is_active": price_data.get("is_active", True),
                    "sort_order": price_data.get("sort_order", 0),
                    "metadata": price_data.get("metadata", {}),
                },
            )


def get_product_or_raise(code: str) -> PaymentProduct:
    try:
        return PaymentProduct.objects.get(code=code, is_active=True)
    except PaymentProduct.DoesNotExist as exc:
        raise PaymentCheckoutError("Produkt płatniczy nie jest dostępny.") from exc


def get_price_or_raise(code: str) -> PaymentPrice:
    try:
        return PaymentPrice.objects.select_related("product").get(
            code=code,
            is_active=True,
            product__is_active=True,
        )
    except PaymentPrice.DoesNotExist as exc:
        raise PaymentCheckoutError("Cena płatnicza nie jest dostępna.") from exc


def create_checkout_session_for_price(
    *,
    user,
    price_code: str,
    scenario=PaymentScenario.SUCCESS,
    source_type: str = "",
    source_id: str = "",
    source_label: str = "",
    seller_account: PaymentSellerAccount | None = None,
    metadata: dict | None = None,
    idempotency_key: str = "",
    promotion_code: str = "",
    accepted_consents=None,
    consent_ip_address: str = "",
    consent_user_agent: str = "",
    require_consents: bool = False,
) -> CheckoutResult:
    price = get_price_or_raise(price_code)
    return create_checkout_session(
        user=user,
        product=price.product,
        price=price,
        amount=price.amount,
        currency=price.currency,
        commission_rate=price.platform_commission_rate,
        scenario=scenario,
        source_type=source_type,
        source_id=source_id,
        source_label=source_label or price.label,
        seller_account=seller_account,
        metadata=metadata,
        idempotency_key=idempotency_key,
        promotion_code=promotion_code,
        accepted_consents=accepted_consents,
        consent_ip_address=consent_ip_address,
        consent_user_agent=consent_user_agent,
        require_consents=require_consents,
    )


def create_dynamic_checkout_session(
    *,
    user,
    product_code: str,
    amount: int,
    commission_rate: Decimal,
    scenario=PaymentScenario.SUCCESS,
    source_type: str,
    source_id: str,
    source_label: str,
    seller_account: PaymentSellerAccount | None = None,
    metadata: dict | None = None,
    idempotency_key: str = "",
    promotion_code: str = "",
    accepted_consents=None,
    consent_ip_address: str = "",
    consent_user_agent: str = "",
    require_consents: bool = False,
) -> CheckoutResult:
    product = get_product_or_raise(product_code)
    return create_checkout_session(
        user=user,
        product=product,
        price=None,
        amount=amount,
        currency="PLN",
        commission_rate=commission_rate,
        scenario=scenario,
        source_type=source_type,
        source_id=source_id,
        source_label=source_label,
        seller_account=seller_account,
        metadata=metadata,
        idempotency_key=idempotency_key,
        promotion_code=promotion_code,
        accepted_consents=accepted_consents,
        consent_ip_address=consent_ip_address,
        consent_user_agent=consent_user_agent,
        require_consents=require_consents,
    )


@transaction.atomic
def create_checkout_session(
    *,
    user,
    product: PaymentProduct,
    price: PaymentPrice | None,
    amount: int,
    currency: str,
    commission_rate: Decimal,
    scenario=PaymentScenario.SUCCESS,
    source_type: str = "",
    source_id: str = "",
    source_label: str = "",
    seller_account: PaymentSellerAccount | None = None,
    metadata: dict | None = None,
    idempotency_key: str = "",
    promotion_code: str = "",
    accepted_consents=None,
    consent_ip_address: str = "",
    consent_user_agent: str = "",
    require_consents: bool = False,
) -> CheckoutResult:
    scenario = normalize_payment_scenario(scenario)
    idempotency_key = normalize_idempotency_key(idempotency_key)
    existing_session = None
    if idempotency_key:
        existing_session = (
            PaymentCheckoutSession.objects.select_related(
                "product",
                "price",
                "seller_account",
            )
            .prefetch_related("transactions")
            .filter(user=user, idempotency_key=idempotency_key)
            .first()
        )

    promotion = calculate_promotion(
        raw_code=promotion_code,
        user=user,
        product=product,
        price=price,
        amount=amount,
        currency=currency,
        source_type=source_type,
        source_id=source_id,
        requires_purchase=True,
        exclude_checkout_session=existing_session,
    )
    amount = promotion.final_amount
    if existing_session is not None:
        ensure_idempotent_checkout_matches_request(
            session=existing_session,
            product=product,
            price=price,
            promotion_code=promotion.promotion_code,
            amount=amount,
            currency=currency,
            source_type=source_type,
            source_id=source_id,
        )
        return CheckoutResult(session=existing_session)

    normalized_consents = normalize_checkout_consent_types(accepted_consents)
    if require_consents:
        normalized_consents = validate_checkout_consents(
            product=product,
            accepted_consents=normalized_consents,
        )

    commission = calculate_commission(
        amount=amount,
        product=product,
        commission_rate=commission_rate,
        source_type=source_type,
        source_id=source_id,
    )
    provider_fee = calculate_provider_fee(
        amount=amount,
        product=product,
        provider=PaymentProvider.DEMO,
        source_type=source_type,
        source_id=source_id,
    )
    provider_status = get_demo_provider_status_for_scenario(scenario)

    session = PaymentCheckoutSession.objects.create(
        user=user,
        product=product,
        price=price,
        provider=PaymentProvider.DEMO,
        provider_reference=build_provider_reference(),
        idempotency_key=idempotency_key,
        scenario=scenario,
        status=provider_status["checkout_status"],
        amount=amount,
        currency=currency,
        platform_fee_amount=commission.platform_fee_amount,
        provider_fee_amount=provider_fee.provider_fee_amount,
        seller_amount=commission.seller_amount,
        seller_account=seller_account,
        commission_policy=commission.policy,
        commission_policy_snapshot=commission.snapshot,
        provider_fee_policy=provider_fee.policy,
        provider_fee_policy_snapshot=provider_fee.snapshot,
        promotion_code=promotion.promotion_code,
        promotion_code_snapshot=promotion.snapshot,
        promotion_discount_amount=promotion.discount_amount,
        platform_commission_rate=commission.rate,
        source_type=source_type,
        source_id=source_id,
        source_label=source_label,
        failure_reason=provider_status["failure_reason"],
        completed_at=provider_status["completed_at"],
        expires_at=timezone.now() + timedelta(minutes=30),
        metadata={
            **(metadata or {}),
            "originalAmount": promotion.original_amount,
            "promotionDiscountAmount": promotion.discount_amount,
            "promotionCode": promotion.promotion_code.code if promotion.promotion_code else "",
        },
    )
    record_provider_event(
        event_type=PaymentProviderEventType.CHECKOUT_CREATED,
        event_id=build_provider_event_id(
            provider_reference=session.provider_reference,
            event_type=PaymentProviderEventType.CHECKOUT_CREATED,
        ),
        checkout_session=session,
        payload={
            "status": session.status,
            "scenario": session.scenario,
            "amount": session.amount,
            "currency": session.currency,
            "idempotencyKey": session.idempotency_key,
            "acceptedConsents": sorted(normalized_consents),
            "commissionPolicyCode": session.commission_policy.code
            if session.commission_policy_id
            else "",
            "providerFeePolicyCode": session.provider_fee_policy.code
            if session.provider_fee_policy_id
            else "",
            "providerFeeAmount": session.provider_fee_amount,
            "promotionCode": session.promotion_code.code if session.promotion_code_id else "",
            "promotionDiscountAmount": session.promotion_discount_amount,
        },
    )
    record_checkout_consents(
        session=session,
        accepted_consents=normalized_consents,
        ip_address=consent_ip_address,
        user_agent=consent_user_agent,
    )
    create_promotion_redemption_for_session(session=session, promotion=promotion)
    ensure_order_for_session(session)
    create_transaction_for_session(session, provider_status=provider_status)

    if session.status == CheckoutSessionStatus.SUCCEEDED:
        grant_entitlements_for_session(session)
        issue_demo_billing_document_for_session(session=session)
    elif is_terminal_checkout_status(session.status):
        cancel_promotion_redemptions_for_session(
            session=session,
            reason=session.failure_reason or session.status,
        )
    notify_checkout_terminal_status(session)

    return CheckoutResult(session=session)


def create_promotion_redemption_for_session(
    *,
    session: PaymentCheckoutSession,
    promotion: PromotionCalculation,
) -> PaymentPromotionRedemption | None:
    if promotion.promotion_code is None:
        return None

    redemption, _created = PaymentPromotionRedemption.objects.update_or_create(
        promotion_code=promotion.promotion_code,
        checkout_session=session,
        defaults={
            "user": session.user,
            "status": PaymentPromotionRedemptionStatus.APPLIED,
            "original_amount": promotion.original_amount,
            "discount_amount": promotion.discount_amount,
            "final_amount": promotion.final_amount,
            "currency": session.currency,
            "source_type": session.source_type,
            "source_id": session.source_id,
            "metadata": {
                "checkoutSessionUuid": str(session.uuid),
                "providerReference": session.provider_reference,
                "priceCode": session.price.code if session.price_id else "",
                "productCode": session.product.code,
                "promotionSnapshot": promotion.snapshot,
            },
        },
    )
    return redemption


def mark_promotion_redemption_redeemed(
    *,
    redemption: PaymentPromotionRedemption,
    bonus_entitlement: PaymentEntitlement | None = None,
) -> None:
    if redemption.status == PaymentPromotionRedemptionStatus.REDEEMED:
        return

    now = timezone.now()
    redemption.status = PaymentPromotionRedemptionStatus.REDEEMED
    redemption.redeemed_at = now
    if bonus_entitlement is not None:
        redemption.bonus_entitlement = bonus_entitlement
    redemption.save(
        update_fields=(
            "status",
            "redeemed_at",
            "bonus_entitlement",
            "updated_at",
        )
    )
    PaymentPromotionCode.objects.filter(pk=redemption.promotion_code_id).update(
        redeemed_count=models.F("redeemed_count") + 1,
        updated_at=now,
    )


def grant_promotion_bonus_for_redemption(
    *,
    redemption: PaymentPromotionRedemption,
    session: PaymentCheckoutSession,
) -> PaymentEntitlement | None:
    promotion = redemption.promotion_code
    if not promotion.bonus_entitlement_code:
        mark_promotion_redemption_redeemed(redemption=redemption)
        record_provider_event(
            provider=PaymentProvider.MANUAL,
            event_type=PaymentProviderEventType.PROMOTION_REDEEMED,
            event_id=f"PROMO:{promotion.code}:{redemption.uuid}:REDEEMED",
            checkout_session=session,
            payload={
                "promotionCode": promotion.code,
                "redemptionUuid": str(redemption.uuid),
                "checkoutSessionUuid": str(session.uuid),
                "discountAmount": redemption.discount_amount,
                "bonusEntitlementUuid": None,
                "bonusEntitlementCode": "",
            },
        )
        return None

    starts_at = session.completed_at or timezone.now()
    expires_at = (
        starts_at + timedelta(days=promotion.bonus_duration_days)
        if promotion.bonus_duration_days
        else None
    )
    entitlement = grant_manual_entitlement(
        user=session.user,
        code=promotion.bonus_entitlement_code,
        label=promotion.bonus_entitlement_label or promotion.name,
        product=promotion.bonus_product,
        starts_at=starts_at,
        expires_at=expires_at,
        reason=f"Bonus z kodu promocyjnego {promotion.code}",
        reference=promotion.code,
        metadata={
            "promotionCode": promotion.code,
            "checkoutSessionUuid": str(session.uuid),
            "promotionRedemptionUuid": str(redemption.uuid),
        },
        grant_source=PaymentEntitlementGrantSource.PROMOTION,
    )
    mark_promotion_redemption_redeemed(
        redemption=redemption,
        bonus_entitlement=entitlement,
    )
    record_provider_event(
        provider=PaymentProvider.MANUAL,
        event_type=PaymentProviderEventType.PROMOTION_REDEEMED,
        event_id=f"PROMO:{promotion.code}:{redemption.uuid}:REDEEMED",
        checkout_session=session,
        payload={
            "promotionCode": promotion.code,
            "redemptionUuid": str(redemption.uuid),
            "checkoutSessionUuid": str(session.uuid),
            "discountAmount": redemption.discount_amount,
            "bonusEntitlementUuid": str(entitlement.uuid),
            "bonusEntitlementCode": entitlement.code,
        },
    )
    return entitlement


def redeem_promotions_for_session(session: PaymentCheckoutSession) -> list[PaymentEntitlement]:
    bonus_entitlements = []
    redemptions = session.promotion_redemptions.select_related(
        "promotion_code",
        "promotion_code__bonus_product",
    ).filter(status=PaymentPromotionRedemptionStatus.APPLIED)
    for redemption in redemptions:
        bonus_entitlement = grant_promotion_bonus_for_redemption(
            redemption=redemption,
            session=session,
        )
        if bonus_entitlement is not None:
            bonus_entitlements.append(bonus_entitlement)
    return bonus_entitlements


def cancel_promotion_redemptions_for_session(
    *,
    session: PaymentCheckoutSession,
    reason: str = "",
) -> None:
    now = timezone.now()
    for redemption in session.promotion_redemptions.filter(
        status=PaymentPromotionRedemptionStatus.APPLIED,
    ):
        metadata = dict(redemption.metadata or {})
        metadata["cancelledAt"] = now.isoformat()
        metadata["cancelledReason"] = reason
        redemption.status = PaymentPromotionRedemptionStatus.CANCELLED
        redemption.metadata = metadata
        redemption.save(update_fields=("status", "metadata", "updated_at"))


def get_order_status_for_checkout_status(status: str) -> str:
    if status == CheckoutSessionStatus.SUCCEEDED:
        return PaymentOrderStatus.PAID
    if status == CheckoutSessionStatus.FAILED:
        return PaymentOrderStatus.FAILED
    if status == CheckoutSessionStatus.CANCELLED:
        return PaymentOrderStatus.CANCELLED
    if status == CheckoutSessionStatus.EXPIRED:
        return PaymentOrderStatus.EXPIRED
    return PaymentOrderStatus.PENDING_PAYMENT


def get_order_closed_at_for_session(
    *,
    session: PaymentCheckoutSession,
    status: str,
):
    if status not in (
        PaymentOrderStatus.PAID,
        PaymentOrderStatus.FAILED,
        PaymentOrderStatus.CANCELLED,
        PaymentOrderStatus.EXPIRED,
    ):
        return None
    return session.completed_at or timezone.now()


def ensure_order_for_session(session: PaymentCheckoutSession) -> PaymentOrder:
    status = get_order_status_for_checkout_status(session.status)
    order, created = PaymentOrder.objects.update_or_create(
        checkout_session=session,
        defaults={
            "user": session.user,
            "status": status,
            "amount": session.amount,
            "currency": session.currency,
            "platform_fee_amount": session.platform_fee_amount,
            "provider_fee_amount": session.provider_fee_amount,
            "seller_amount": session.seller_amount,
            "source_type": session.source_type,
            "source_id": session.source_id,
            "source_label": session.source_label,
            "paid_at": session.completed_at
            if status == PaymentOrderStatus.PAID
            else None,
            "closed_at": get_order_closed_at_for_session(
                session=session,
                status=status,
            ),
            "expires_at": session.expires_at,
            "metadata": {
                "checkoutSessionUuid": str(session.uuid),
                "providerReference": session.provider_reference,
                "sellerAccountUuid": str(session.seller_account.uuid)
                if session.seller_account_id
                else None,
            },
        },
    )
    ensure_primary_order_line_for_session(order=order, session=session)

    if created:
        record_provider_event(
            event_type=PaymentProviderEventType.ORDER_CREATED,
            event_id=build_provider_event_id(
                provider_reference=session.provider_reference,
                event_type=PaymentProviderEventType.ORDER_CREATED,
            ),
            checkout_session=session,
            payload={
                "orderUuid": str(order.uuid),
                "status": order.status,
                "amount": order.amount,
                "currency": order.currency,
            },
        )

    return order


def ensure_primary_order_line_for_session(
    *,
    order: PaymentOrder,
    session: PaymentCheckoutSession,
) -> PaymentOrderLine:
    line_label = session.source_label or (
        session.price.label if session.price_id else session.product.name
    )
    line, _created = PaymentOrderLine.objects.update_or_create(
        order=order,
        line_key="primary",
        defaults={
            "product": session.product,
            "price": session.price,
            "label": line_label,
            "quantity": 1,
            "unit_amount": session.amount,
            "total_amount": session.amount,
            "currency": session.currency,
            "source_type": session.source_type,
            "source_id": session.source_id,
            "metadata": {
                "priceCode": session.price.code if session.price_id else "",
                "productCode": session.product.code,
                "sourceLabel": session.source_label,
            },
        },
    )
    return line


def get_demo_webhook_secret() -> str:
    configured_secret = getattr(settings, "PAYMENTS_DEMO_WEBHOOK_SECRET", "")
    if configured_secret:
        return str(configured_secret)
    if getattr(settings, "DEBUG", False):
        return "demo-webhook-secret"
    return ""


def verify_demo_webhook_signature(signature: str) -> bool:
    secret = get_demo_webhook_secret()
    return bool(secret) and signature == secret


def get_demo_webhook_status_for_event_type(event_type: str) -> dict:
    now = timezone.now()
    if event_type == PaymentProviderEventType.CHECKOUT_SUCCEEDED:
        return {
            "checkout_status": CheckoutSessionStatus.SUCCEEDED,
            "transaction_status": PaymentTransactionStatus.SUCCEEDED,
            "failure_reason": "",
            "completed_at": now,
            "processed_at": now,
        }
    if event_type == PaymentProviderEventType.CHECKOUT_FAILED:
        return {
            "checkout_status": CheckoutSessionStatus.FAILED,
            "transaction_status": PaymentTransactionStatus.FAILED,
            "failure_reason": "Operator odrzucił płatność po utworzeniu checkoutu.",
            "completed_at": None,
            "processed_at": now,
        }
    if event_type == PaymentProviderEventType.CHECKOUT_CANCELLED:
        return {
            "checkout_status": CheckoutSessionStatus.CANCELLED,
            "transaction_status": PaymentTransactionStatus.CANCELLED,
            "failure_reason": "Checkout został anulowany po stronie operatora.",
            "completed_at": None,
            "processed_at": now,
        }
    if event_type == PaymentProviderEventType.CHECKOUT_EXPIRED:
        return {
            "checkout_status": CheckoutSessionStatus.EXPIRED,
            "transaction_status": PaymentTransactionStatus.EXPIRED,
            "failure_reason": "Checkout wygasł po stronie operatora.",
            "completed_at": None,
            "processed_at": now,
        }
    raise PaymentCheckoutError("Nieobsługiwany typ zdarzenia demo operatora.")


def get_latest_transaction_for_session(
    session: PaymentCheckoutSession,
) -> PaymentTransaction | None:
    return session.transactions.order_by("-created_at").first()


def update_latest_transaction_for_webhook(
    *,
    session: PaymentCheckoutSession,
    provider_status: dict,
) -> PaymentTransaction:
    payment_transaction = get_latest_transaction_for_session(session)
    if payment_transaction is None:
        payment_transaction = PaymentTransaction.objects.create(
            checkout_session=session,
            provider=session.provider,
            provider_reference=f"{session.provider_reference}-TXN-1",
            status=provider_status["transaction_status"],
            amount=session.amount,
            provider_fee_amount=session.provider_fee_amount,
            currency=session.currency,
            failure_reason=provider_status["failure_reason"],
            processed_at=provider_status["processed_at"],
            metadata={
                "source": "demo_webhook",
                "sourceType": session.source_type,
                "sourceId": session.source_id,
            },
        )
        return payment_transaction

    metadata = dict(payment_transaction.metadata or {})
    metadata["lastWebhookStatus"] = provider_status["transaction_status"]
    payment_transaction.status = provider_status["transaction_status"]
    payment_transaction.failure_reason = provider_status["failure_reason"]
    payment_transaction.processed_at = provider_status["processed_at"]
    payment_transaction.metadata = metadata
    payment_transaction.save(
        update_fields=(
            "status",
            "failure_reason",
            "processed_at",
            "metadata",
            "updated_at",
        )
    )
    return payment_transaction


def is_terminal_checkout_status(status: str) -> bool:
    return status in (
        CheckoutSessionStatus.SUCCEEDED,
        CheckoutSessionStatus.FAILED,
        CheckoutSessionStatus.CANCELLED,
        CheckoutSessionStatus.EXPIRED,
    )


def is_expirable_checkout_status(status: str) -> bool:
    return status in (
        CheckoutSessionStatus.PENDING,
        CheckoutSessionStatus.REQUIRES_ACTION,
    )


def update_latest_transaction_for_expired_checkout(
    *,
    session: PaymentCheckoutSession,
    expired_at,
) -> PaymentTransaction:
    payment_transaction = get_latest_transaction_for_session(session)
    if payment_transaction is None:
        return PaymentTransaction.objects.create(
            checkout_session=session,
            provider=session.provider,
            provider_reference=f"{session.provider_reference}-TXN-1",
            status=PaymentTransactionStatus.EXPIRED,
            amount=session.amount,
            provider_fee_amount=session.provider_fee_amount,
            currency=session.currency,
            failure_reason=session.failure_reason,
            processed_at=expired_at,
            metadata={
                "source": "checkout_expiration",
                "sourceType": session.source_type,
                "sourceId": session.source_id,
            },
        )

    metadata = dict(payment_transaction.metadata or {})
    metadata["expiredBy"] = "checkout_expiration"
    metadata["expiredAt"] = expired_at.isoformat()
    payment_transaction.status = PaymentTransactionStatus.EXPIRED
    payment_transaction.failure_reason = session.failure_reason
    payment_transaction.processed_at = expired_at
    payment_transaction.metadata = metadata
    payment_transaction.save(
        update_fields=(
            "status",
            "failure_reason",
            "processed_at",
            "metadata",
            "updated_at",
        )
    )
    return payment_transaction


@transaction.atomic
def expire_checkout_session(
    *,
    session: PaymentCheckoutSession,
    expired_at=None,
    reason: str = "",
) -> PaymentCheckoutSession:
    expired_at = expired_at or timezone.now()
    session = (
        PaymentCheckoutSession.objects.select_for_update(of=("self",))
        .select_related("product", "price", "seller_account")
        .get(pk=session.pk)
    )

    if is_terminal_checkout_status(session.status):
        return session
    if not is_expirable_checkout_status(session.status):
        return session
    if session.expires_at and session.expires_at > expired_at:
        return session

    failure_reason = (
        reason.strip()[:255]
        or "Sesja checkoutu wygasła przed potwierdzeniem płatności."
    )
    metadata = dict(session.metadata or {})
    metadata["expiredBy"] = "checkout_expiration"
    metadata["expiredAt"] = expired_at.isoformat()
    previous_status = session.status

    session.status = CheckoutSessionStatus.EXPIRED
    session.failure_reason = failure_reason
    session.metadata = metadata
    session.save(
        update_fields=(
            "status",
            "failure_reason",
            "metadata",
            "updated_at",
        )
    )

    payment_transaction = update_latest_transaction_for_expired_checkout(
        session=session,
        expired_at=expired_at,
    )
    order = ensure_order_for_session(session)
    cancel_promotion_redemptions_for_session(
        session=session,
        reason=session.failure_reason,
    )
    record_provider_event(
        event_type=PaymentProviderEventType.CHECKOUT_EXPIRED,
        event_id=f"{session.provider_reference}:CHECKOUT_EXPIRED:auto-expire",
        checkout_session=session,
        payment_transaction=payment_transaction,
        payload={
            "previousStatus": previous_status,
            "status": session.status,
            "orderStatus": order.status,
            "expiredAt": expired_at.isoformat(),
            "expiresAt": session.expires_at.isoformat() if session.expires_at else None,
            "reason": session.failure_reason,
        },
    )
    notify_checkout_terminal_status(session)
    return session


def expire_stale_checkout_sessions(*, now=None, batch_size: int = 100) -> int:
    current_time = now or timezone.now()
    session_ids = list(
        PaymentCheckoutSession.objects.filter(
            status__in=(
                CheckoutSessionStatus.PENDING,
                CheckoutSessionStatus.REQUIRES_ACTION,
            ),
            expires_at__isnull=False,
            expires_at__lte=current_time,
        )
        .order_by("expires_at", "id")
        .values_list("id", flat=True)[:batch_size]
    )

    expired_count = 0
    for session_id in session_ids:
        session = PaymentCheckoutSession.objects.get(pk=session_id)
        previous_status = session.status
        expire_checkout_session(session=session, expired_at=current_time)
        session.refresh_from_db()
        if previous_status != session.status and session.status == CheckoutSessionStatus.EXPIRED:
            expired_count += 1
    return expired_count


@transaction.atomic
def process_demo_checkout_webhook_event(
    *,
    event_id: str,
    event_type: str,
    provider_reference: str,
    payload: dict | None = None,
) -> PaymentProviderEvent:
    normalized_event_id = str(event_id or "").strip()[:160]
    normalized_provider_reference = str(provider_reference or "").strip()
    if not normalized_event_id:
        raise PaymentCheckoutError("Brakuje identyfikatora zdarzenia operatora.")
    if not normalized_provider_reference:
        raise PaymentCheckoutError("Brakuje identyfikatora checkoutu operatora.")

    existing_event = PaymentProviderEvent.objects.filter(
        provider=PaymentProvider.DEMO,
        event_id=normalized_event_id,
    ).first()
    if existing_event and existing_event.status == PaymentProviderEventStatus.PROCESSED:
        return existing_event

    try:
        session = PaymentCheckoutSession.objects.select_related(
            "product",
            "price",
            "seller_account",
        ).get(
            provider=PaymentProvider.DEMO,
            provider_reference=normalized_provider_reference,
        )
    except PaymentCheckoutSession.DoesNotExist as exc:
        raise PaymentCheckoutError("Checkout operatora nie istnieje.") from exc

    provider_status = get_demo_webhook_status_for_event_type(event_type)
    event_payload = {
        "providerReference": normalized_provider_reference,
        "targetCheckoutStatus": provider_status["checkout_status"],
        **(payload or {}),
    }
    event, _created = PaymentProviderEvent.objects.update_or_create(
        provider=PaymentProvider.DEMO,
        event_id=normalized_event_id,
        defaults={
            "event_type": event_type,
            "status": PaymentProviderEventStatus.PENDING,
            "checkout_session": session,
            "transaction": None,
            "refund": None,
            "processed_at": None,
            "payload": event_payload,
            "error": "",
        },
    )

    if is_terminal_checkout_status(session.status):
        if session.status == provider_status["checkout_status"]:
            event.status = PaymentProviderEventStatus.PROCESSED
            event.processed_at = timezone.now()
            event.error = ""
        else:
            event.status = PaymentProviderEventStatus.SKIPPED
            event.error = "Checkout ma już inny terminalny status."
        event.save(update_fields=("status", "processed_at", "error", "updated_at"))
        return event

    session.status = provider_status["checkout_status"]
    session.failure_reason = provider_status["failure_reason"]
    session.completed_at = provider_status["completed_at"]
    session.save(
        update_fields=(
            "status",
            "failure_reason",
            "completed_at",
            "updated_at",
        )
    )
    payment_transaction = update_latest_transaction_for_webhook(
        session=session,
        provider_status=provider_status,
    )
    ensure_order_for_session(session)

    if session.status == CheckoutSessionStatus.SUCCEEDED:
        grant_entitlements_for_session(session)
        issue_demo_billing_document_for_session(session=session)
    elif is_terminal_checkout_status(session.status):
        cancel_promotion_redemptions_for_session(
            session=session,
            reason=session.failure_reason or session.status,
        )
    notify_checkout_terminal_status(session)

    event.transaction = payment_transaction
    event.status = PaymentProviderEventStatus.PROCESSED
    event.processed_at = timezone.now()
    event.error = ""
    event.save(
        update_fields=(
            "transaction",
            "status",
            "processed_at",
            "error",
            "updated_at",
        )
    )
    return event


def get_manual_checkout_failure_reason(*, target_status: str, reason: str) -> str:
    if target_status == CheckoutSessionStatus.SUCCEEDED:
        return ""
    return reason.strip()[:255]


def update_latest_transaction_for_manual_checkout_resolution(
    *,
    session: PaymentCheckoutSession,
    target_status: str,
    reason: str,
    actor,
    processed_at,
) -> PaymentTransaction:
    payment_transaction = get_latest_transaction_for_session(session)
    transaction_status = MANUAL_CHECKOUT_TRANSACTION_STATUSES[target_status]
    failure_reason = get_manual_checkout_failure_reason(
        target_status=target_status,
        reason=reason,
    )
    metadata = {
        "source": "manual_admin_resolution",
        "targetCheckoutStatus": target_status,
        "resolvedById": actor.id,
        "resolvedByEmail": actor.email,
        "resolvedAt": processed_at.isoformat(),
        "reason": reason.strip(),
    }

    if payment_transaction is None:
        return PaymentTransaction.objects.create(
            checkout_session=session,
            provider=PaymentProvider.MANUAL,
            provider_reference=f"MANUAL-{session.uuid}-TXN",
            status=transaction_status,
            amount=session.amount,
            provider_fee_amount=session.provider_fee_amount,
            currency=session.currency,
            failure_reason=failure_reason,
            processed_at=processed_at,
            metadata=metadata,
        )

    metadata = {**dict(payment_transaction.metadata or {}), **metadata}
    payment_transaction.status = transaction_status
    payment_transaction.failure_reason = failure_reason
    payment_transaction.processed_at = processed_at
    payment_transaction.metadata = metadata
    payment_transaction.save(
        update_fields=(
            "status",
            "failure_reason",
            "processed_at",
            "metadata",
            "updated_at",
        )
    )
    return payment_transaction


@transaction.atomic
def manually_resolve_checkout_session(
    *,
    session: PaymentCheckoutSession,
    target_status: str,
    reason: str,
    actor,
) -> PaymentCheckoutSession:
    normalized_reason = reason.strip()
    if target_status not in MANUAL_CHECKOUT_STATUS_EVENT_TYPES:
        raise PaymentCheckoutError("Nieobsługiwany docelowy status checkoutu.")
    if len(normalized_reason) < 5:
        raise PaymentCheckoutError("Podaj powód ręcznej zmiany statusu płatności.")

    session = (
        PaymentCheckoutSession.objects.select_for_update(of=("self",))
        .select_related("product", "price", "seller_account")
        .get(pk=session.pk)
    )
    if is_terminal_checkout_status(session.status):
        raise PaymentCheckoutError("Checkout ma już status końcowy.")

    resolved_at = timezone.now()
    previous_status = session.status
    metadata = dict(session.metadata or {})
    metadata["manualResolution"] = {
        "previousStatus": previous_status,
        "targetStatus": target_status,
        "reason": normalized_reason,
        "resolvedAt": resolved_at.isoformat(),
        "resolvedById": actor.id,
        "resolvedByEmail": actor.email,
    }

    session.status = target_status
    session.failure_reason = get_manual_checkout_failure_reason(
        target_status=target_status,
        reason=normalized_reason,
    )
    session.completed_at = resolved_at if target_status == CheckoutSessionStatus.SUCCEEDED else None
    session.metadata = metadata
    session.save(
        update_fields=(
            "status",
            "failure_reason",
            "completed_at",
            "metadata",
            "updated_at",
        )
    )

    payment_transaction = update_latest_transaction_for_manual_checkout_resolution(
        session=session,
        target_status=target_status,
        reason=normalized_reason,
        actor=actor,
        processed_at=resolved_at,
    )
    order = ensure_order_for_session(session)

    if target_status == CheckoutSessionStatus.SUCCEEDED:
        grant_entitlements_for_session(session)
        issue_demo_billing_document_for_session(session=session)
    else:
        cancel_promotion_redemptions_for_session(
            session=session,
            reason=session.failure_reason or normalized_reason,
        )

    record_provider_event(
        provider=PaymentProvider.MANUAL,
        event_type=MANUAL_CHECKOUT_STATUS_EVENT_TYPES[target_status],
        event_id=(
            f"MANUAL:{session.uuid}:{MANUAL_CHECKOUT_STATUS_EVENT_TYPES[target_status]}:"
            f"{uuid.uuid4().hex[:12]}"
        ),
        checkout_session=session,
        payment_transaction=payment_transaction,
        payload={
            "previousStatus": previous_status,
            "status": session.status,
            "orderStatus": order.status,
            "reason": normalized_reason,
            "resolvedAt": resolved_at.isoformat(),
            "resolvedById": actor.id,
            "resolvedByEmail": actor.email,
        },
    )
    notify_checkout_terminal_status(session)
    return session


def get_demo_provider_status_for_scenario(scenario: str) -> dict:
    now = timezone.now()
    if scenario == PaymentScenario.FAILURE:
        return {
            "checkout_status": CheckoutSessionStatus.FAILED,
            "transaction_status": PaymentTransactionStatus.FAILED,
            "failure_reason": "Płatność testowa została odrzucona.",
            "completed_at": None,
            "processed_at": now,
        }
    if scenario == PaymentScenario.PENDING:
        return {
            "checkout_status": CheckoutSessionStatus.PENDING,
            "transaction_status": PaymentTransactionStatus.CREATED,
            "failure_reason": "",
            "completed_at": None,
            "processed_at": None,
        }
    if scenario == PaymentScenario.REQUIRES_ACTION:
        return {
            "checkout_status": CheckoutSessionStatus.REQUIRES_ACTION,
            "transaction_status": PaymentTransactionStatus.REQUIRES_ACTION,
            "failure_reason": "Operator wymaga dodatkowego potwierdzenia płatności.",
            "completed_at": None,
            "processed_at": None,
        }
    if scenario == PaymentScenario.CANCELLED:
        return {
            "checkout_status": CheckoutSessionStatus.CANCELLED,
            "transaction_status": PaymentTransactionStatus.CANCELLED,
            "failure_reason": "Checkout został anulowany przed opłaceniem.",
            "completed_at": None,
            "processed_at": now,
        }
    if scenario == PaymentScenario.EXPIRED:
        return {
            "checkout_status": CheckoutSessionStatus.EXPIRED,
            "transaction_status": PaymentTransactionStatus.EXPIRED,
            "failure_reason": "Sesja checkoutu wygasła przed opłaceniem.",
            "completed_at": None,
            "processed_at": now,
        }

    return {
        "checkout_status": CheckoutSessionStatus.SUCCEEDED,
        "transaction_status": PaymentTransactionStatus.SUCCEEDED,
        "failure_reason": "",
        "completed_at": now,
        "processed_at": now,
    }


def create_transaction_for_session(
    session: PaymentCheckoutSession,
    *,
    provider_status: dict,
) -> PaymentTransaction:
    payment_transaction = PaymentTransaction.objects.create(
        checkout_session=session,
        provider=session.provider,
        provider_reference=f"{session.provider_reference}-TXN-1",
        status=provider_status["transaction_status"],
        amount=session.amount,
        provider_fee_amount=session.provider_fee_amount,
        currency=session.currency,
        failure_reason=provider_status["failure_reason"],
        processed_at=provider_status["processed_at"],
        metadata={
            "scenario": session.scenario,
            "sourceType": session.source_type,
            "sourceId": session.source_id,
        },
    )
    record_provider_event(
        event_type=PaymentProviderEventType.TRANSACTION_CREATED,
        event_id=build_provider_event_id(
            provider_reference=payment_transaction.provider_reference,
            event_type=PaymentProviderEventType.TRANSACTION_CREATED,
        ),
        checkout_session=session,
        payment_transaction=payment_transaction,
        payload={
            "status": payment_transaction.status,
            "amount": payment_transaction.amount,
            "providerFeeAmount": payment_transaction.provider_fee_amount,
            "currency": payment_transaction.currency,
            "failureReason": payment_transaction.failure_reason,
        },
    )
    return payment_transaction


def grant_entitlements_for_session(session: PaymentCheckoutSession) -> list[PaymentEntitlement]:
    if session.access_granted:
        return [
            *list(session.entitlements.all()),
            *redeem_promotions_for_session(session),
        ]

    product = session.product
    entitlements = []
    now = timezone.now()
    duration_days = session.price.duration_days if session.price_id else None
    expires_at = now + timedelta(days=duration_days) if duration_days else None

    if product.product_type == PaymentProductType.THEORY_ACCESS:
        entitlements.append(
            create_entitlement(
                session=session,
                code=THEORY_ACCESS_ENTITLEMENT,
                label="Pełny dostęp do nauki teorii",
                expires_at=expires_at,
            )
        )
    elif product.product_type == PaymentProductType.PREMIUM_ACCESS:
        entitlements.append(
            create_entitlement(
                session=session,
                code=PREMIUM_ACCESS_ENTITLEMENT,
                label="Drively Premium",
                expires_at=expires_at,
            )
        )
        entitlements.append(
            create_entitlement(
                session=session,
                code=THEORY_ACCESS_ENTITLEMENT,
                label="Pełny dostęp do nauki teorii",
                expires_at=expires_at,
            )
        )
    elif product.product_type == PaymentProductType.DRIVER_ZONE_MATERIAL:
        entitlements.append(
            create_entitlement(
                session=session,
                code=get_driver_zone_material_entitlement_code(session.source_id),
                label=session.source_label or "Materiał edukacyjny premium",
                expires_at=None,
            )
        )
    elif product.product_type == PaymentProductType.COURSE_ENROLLMENT and session.source_id:
        entitlements.append(
            create_entitlement(
                session=session,
                code=f"course.enrollment.{session.source_id}",
                label=session.source_label or "Zapis na kurs prawa jazdy",
                expires_at=None,
            )
        )

    if entitlements:
        session.access_granted = True
        session.save(update_fields=("access_granted", "updated_at"))

    create_subscription_for_session(session=session, expires_at=expires_at)
    entitlements.extend(redeem_promotions_for_session(session))

    return entitlements


def create_subscription_for_session(
    *,
    session: PaymentCheckoutSession,
    expires_at,
) -> PaymentSubscription | None:
    if session.product.access_mode != PaymentAccessMode.SUBSCRIPTION:
        return None
    if not session.price_id or not expires_at:
        return None

    subscription, created = PaymentSubscription.objects.update_or_create(
        checkout_session=session,
        defaults={
            "user": session.user,
            "product": session.product,
            "price": session.price,
            "status": PaymentSubscriptionStatus.ACTIVE,
            "current_period_start": session.completed_at or timezone.now(),
            "current_period_end": expires_at,
            "cancel_at_period_end": False,
            "cancelled_at": None,
            "cancellation_reason": "",
            "metadata": {
                "provider": session.provider,
                "providerReference": session.provider_reference,
                "sourceType": session.source_type,
                "sourceId": session.source_id,
            },
        },
    )
    if created:
        record_provider_event(
            event_type=PaymentProviderEventType.SUBSCRIPTION_CREATED,
            event_id=build_provider_event_id(
                provider_reference=session.provider_reference,
                event_type=PaymentProviderEventType.SUBSCRIPTION_CREATED,
            ),
            checkout_session=session,
            payload={
                "subscriptionUuid": str(subscription.uuid),
                "priceCode": session.price.code if session.price_id else "",
                "currentPeriodEnd": subscription.current_period_end.isoformat(),
            },
        )
    return subscription


def cancel_subscription_at_period_end(
    *,
    user,
    subscription_uuid,
    reason: str = "",
) -> PaymentSubscription:
    try:
        subscription = PaymentSubscription.objects.select_related(
            "product",
            "price",
            "checkout_session",
        ).get(uuid=subscription_uuid, user=user)
    except PaymentSubscription.DoesNotExist as exc:
        raise PaymentCheckoutError("Subskrypcja nie jest dostępna.") from exc

    if subscription.cancel_at_period_end:
        return subscription

    now = timezone.now()
    subscription.cancel_at_period_end = True
    subscription.cancelled_at = now
    subscription.cancellation_reason = reason.strip()[:255]
    metadata = dict(subscription.metadata or {})
    metadata["cancellationPolicy"] = "access_until_period_end_no_refund"
    metadata["accessRetainedUntil"] = subscription.current_period_end.isoformat()
    metadata["refundCreated"] = False
    subscription.metadata = metadata
    subscription.save(
        update_fields=(
            "cancel_at_period_end",
            "cancelled_at",
            "cancellation_reason",
            "metadata",
            "updated_at",
        )
    )
    record_provider_event(
        event_type=PaymentProviderEventType.SUBSCRIPTION_CANCELLED,
        event_id=build_provider_event_id(
            provider_reference=subscription.checkout_session.provider_reference,
            event_type=PaymentProviderEventType.SUBSCRIPTION_CANCELLED,
        ),
        checkout_session=subscription.checkout_session,
        payload={
            "subscriptionUuid": str(subscription.uuid),
            "cancelAtPeriodEnd": True,
            "cancelledAt": now.isoformat(),
            "currentPeriodEnd": subscription.current_period_end.isoformat(),
            "refundCreated": False,
            "reason": subscription.cancellation_reason,
        },
    )
    return subscription




def expire_subscription_period(
    *,
    subscription: PaymentSubscription,
    expired_at=None,
) -> bool:
    current_time = expired_at or timezone.now()
    if subscription.status != PaymentSubscriptionStatus.ACTIVE:
        return False
    if subscription.current_period_end > current_time:
        return False

    with transaction.atomic():
        subscription = (
            PaymentSubscription.objects.select_for_update(of=("self",))
            .select_related("checkout_session", "product", "price")
            .get(pk=subscription.pk)
        )
        if subscription.status != PaymentSubscriptionStatus.ACTIVE:
            return False
        if subscription.current_period_end > current_time:
            return False

        metadata = dict(subscription.metadata or {})
        metadata["expiredAt"] = current_time.isoformat()
        metadata["expirationReason"] = "period_end"
        subscription.status = PaymentSubscriptionStatus.EXPIRED
        subscription.metadata = metadata
        subscription.save(update_fields=("status", "metadata", "updated_at"))

        entitlements = subscription.checkout_session.entitlements.filter(
            status=PaymentEntitlementStatus.ACTIVE,
            expires_at__lte=current_time,
        )
        for entitlement in entitlements:
            entitlement_metadata = dict(entitlement.metadata or {})
            entitlement_metadata["expiredBy"] = "payment_subscription_period_end"
            entitlement_metadata["expiredAt"] = current_time.isoformat()
            entitlement.status = PaymentEntitlementStatus.EXPIRED
            entitlement.metadata = entitlement_metadata
            entitlement.save(update_fields=("status", "metadata", "updated_at"))

        if not subscription.checkout_session.entitlements.filter(
            status=PaymentEntitlementStatus.ACTIVE,
        ).exists():
            subscription.checkout_session.access_granted = False
            subscription.checkout_session.save(
                update_fields=("access_granted", "updated_at")
            )

        record_provider_event(
            event_type=PaymentProviderEventType.SUBSCRIPTION_EXPIRED,
            event_id=build_provider_event_id(
                provider_reference=subscription.checkout_session.provider_reference,
                event_type=PaymentProviderEventType.SUBSCRIPTION_EXPIRED,
            ),
            checkout_session=subscription.checkout_session,
            payload={
                "subscriptionUuid": str(subscription.uuid),
                "currentPeriodEnd": subscription.current_period_end.isoformat(),
                "expiredAt": current_time.isoformat(),
                "cancelAtPeriodEnd": subscription.cancel_at_period_end,
            },
        )
        notify_payment_subscription_expired(subscription)
        return True


def expire_payment_subscriptions(*, now=None, batch_size: int = 100) -> int:
    current_time = now or timezone.now()
    subscription_ids = list(
        PaymentSubscription.objects.filter(
            status=PaymentSubscriptionStatus.ACTIVE,
            current_period_end__lte=current_time,
        )
        .order_by("current_period_end", "id")
        .values_list("id", flat=True)[: max(1, batch_size)]
    )

    expired_count = 0
    for subscription_id in subscription_ids:
        subscription = PaymentSubscription.objects.get(pk=subscription_id)
        if expire_subscription_period(
            subscription=subscription,
            expired_at=current_time,
        ):
            expired_count += 1
    return expired_count


def create_entitlement(
    *,
    session: PaymentCheckoutSession,
    code: str,
    label: str,
    expires_at,
) -> PaymentEntitlement:
    entitlement, created = PaymentEntitlement.objects.update_or_create(
        user=session.user,
        code=code,
        checkout_session=session,
        defaults={
            "product": session.product,
            "label": label,
            "status": PaymentEntitlementStatus.ACTIVE,
            "starts_at": session.completed_at or timezone.now(),
            "expires_at": expires_at,
            "grant_source": PaymentEntitlementGrantSource.CHECKOUT,
            "granted_by": None,
            "grant_reason": "",
            "grant_reference": session.provider_reference,
            "metadata": {"sourceType": session.source_type, "sourceId": session.source_id},
        },
    )
    if created:
        record_provider_event(
            event_type=PaymentProviderEventType.ENTITLEMENT_GRANTED,
            event_id=(
                f"{session.provider_reference}:"
                f"{PaymentProviderEventType.ENTITLEMENT_GRANTED}:{code}"
            ),
            checkout_session=session,
            payload={
                "entitlementUuid": str(entitlement.uuid),
                "code": code,
                "expiresAt": (
                    entitlement.expires_at.isoformat()
                    if entitlement.expires_at
                    else None
                ),
            },
        )
    return entitlement


def grant_manual_entitlement(
    *,
    user,
    code: str,
    label: str,
    product: PaymentProduct | None = None,
    starts_at=None,
    expires_at=None,
    granted_by=None,
    reason: str = "",
    reference: str = "",
    metadata: dict | None = None,
    grant_source: str = PaymentEntitlementGrantSource.MANUAL,
) -> PaymentEntitlement:
    current_time = timezone.now()
    starts_at = starts_at or current_time
    if expires_at is not None and expires_at <= starts_at:
        raise PaymentCheckoutError(
            "Data wygaśnięcia dostępu musi być późniejsza niż początek dostępu."
        )

    entitlement = PaymentEntitlement.objects.create(
        user=user,
        product=product,
        checkout_session=None,
        code=code,
        label=label,
        status=PaymentEntitlementStatus.ACTIVE,
        grant_source=grant_source,
        granted_by=granted_by,
        grant_reason=reason.strip()[:255],
        grant_reference=reference.strip()[:120],
        starts_at=starts_at,
        expires_at=expires_at,
        metadata={
            "manualGrant": True,
            "source": grant_source,
            **(metadata or {}),
        },
    )
    event_reference = entitlement.grant_reference or str(entitlement.uuid)
    record_provider_event(
        provider=PaymentProvider.MANUAL,
        event_type=PaymentProviderEventType.ENTITLEMENT_GRANTED,
        event_id=(
            f"MANUAL:{event_reference}:{entitlement.uuid}:"
            f"{PaymentProviderEventType.ENTITLEMENT_GRANTED}"
        ),
        payload={
            "entitlementUuid": str(entitlement.uuid),
            "userId": entitlement.user_id,
            "code": entitlement.code,
            "label": entitlement.label,
            "grantSource": entitlement.grant_source,
            "grantReason": entitlement.grant_reason,
            "grantReference": entitlement.grant_reference,
            "grantedById": entitlement.granted_by_id,
            "startsAt": entitlement.starts_at.isoformat(),
            "expiresAt": entitlement.expires_at.isoformat()
            if entitlement.expires_at
            else None,
        },
    )
    return entitlement


def get_succeeded_refunds_for_session(session: PaymentCheckoutSession):
    return session.refunds.filter(status=PaymentRefundStatus.SUCCEEDED)


def get_refunded_amount_for_session(session: PaymentCheckoutSession) -> int:
    return (
        PaymentRefund.objects.filter(
            checkout_session=session,
            status=PaymentRefundStatus.SUCCEEDED,
        ).aggregate(amount=models.Sum("amount"))["amount"]
        or 0
    )


def get_refundable_amount_for_session(session: PaymentCheckoutSession) -> int:
    return max(0, session.amount - get_refunded_amount_for_session(session))


def build_refund_provider_reference(session: PaymentCheckoutSession) -> str:
    refund_index = session.refunds.count() + 1
    return f"{session.provider_reference}-REFUND-{refund_index}"


def get_order_status_for_refund(*, session: PaymentCheckoutSession) -> str:
    refunded_amount = get_refunded_amount_for_session(session)
    if refunded_amount >= session.amount:
        return PaymentOrderStatus.REFUNDED
    if refunded_amount > 0:
        return PaymentOrderStatus.PARTIALLY_REFUNDED
    return get_order_status_for_checkout_status(session.status)


def update_order_status_after_refund(session: PaymentCheckoutSession) -> None:
    try:
        order = session.order
    except PaymentOrder.DoesNotExist:
        return

    order.status = get_order_status_for_refund(session=session)
    if order.status in (
        PaymentOrderStatus.REFUNDED,
        PaymentOrderStatus.PARTIALLY_REFUNDED,
    ):
        order.closed_at = timezone.now()
    order.save(update_fields=("status", "closed_at", "updated_at"))


def revoke_access_after_full_refund(session: PaymentCheckoutSession) -> None:
    if get_refunded_amount_for_session(session) < session.amount:
        return

    now = timezone.now()
    entitlements = session.entitlements.filter(status=PaymentEntitlementStatus.ACTIVE)
    for entitlement in entitlements:
        metadata = dict(entitlement.metadata or {})
        metadata["revokedBy"] = "payment_refund"
        metadata["revokedAt"] = now.isoformat()
        entitlement.status = PaymentEntitlementStatus.REVOKED
        entitlement.metadata = metadata
        entitlement.save(update_fields=("status", "metadata", "updated_at"))

    try:
        subscription = session.subscription
    except PaymentSubscription.DoesNotExist:
        subscription = None
    if subscription and subscription.status == PaymentSubscriptionStatus.ACTIVE:
        metadata = dict(subscription.metadata or {})
        metadata["cancelledBy"] = "payment_refund"
        metadata["cancelledAt"] = now.isoformat()
        subscription.status = PaymentSubscriptionStatus.CANCELLED
        subscription.cancel_at_period_end = False
        subscription.cancelled_at = now
        subscription.cancellation_reason = "Pełny zwrot płatności."
        subscription.metadata = metadata
        subscription.save(
            update_fields=(
                "status",
                "cancel_at_period_end",
                "cancelled_at",
                "cancellation_reason",
                "metadata",
                "updated_at",
            )
        )

    if session.access_granted:
        session.access_granted = False
        session.save(update_fields=("access_granted", "updated_at"))


@transaction.atomic
def create_demo_refund_for_session(
    *,
    session: PaymentCheckoutSession,
    amount: int | None = None,
    reason: str = "",
) -> PaymentRefund:
    if session.status != CheckoutSessionStatus.SUCCEEDED:
        raise PaymentCheckoutError("Zwrot można utworzyć tylko dla opłaconego checkoutu.")

    refundable_amount = get_refundable_amount_for_session(session)
    refund_amount = refundable_amount if amount is None else int(amount)
    if refund_amount <= 0:
        raise PaymentCheckoutError("Kwota zwrotu musi być większa od zera.")
    if refund_amount > refundable_amount:
        raise PaymentCheckoutError("Kwota zwrotu przekracza dostępną kwotę płatności.")

    transaction_obj = session.transactions.filter(
        status=PaymentTransactionStatus.SUCCEEDED,
    ).first()
    refunded_platform_fee_amount = calculate_proportional_amount(
        base_amount=session.platform_fee_amount,
        amount=refund_amount,
        total_amount=session.amount,
    )
    refunded_provider_fee_amount = calculate_proportional_amount(
        base_amount=session.provider_fee_amount,
        amount=refund_amount,
        total_amount=session.amount,
    )
    refunded_seller_amount = refund_amount - refunded_platform_fee_amount
    refund = PaymentRefund.objects.create(
        checkout_session=session,
        order=getattr(session, "order", None),
        transaction=transaction_obj,
        seller_account=session.seller_account,
        provider=session.provider,
        provider_reference=build_refund_provider_reference(session),
        status=PaymentRefundStatus.SUCCEEDED,
        amount=refund_amount,
        platform_fee_amount=refunded_platform_fee_amount,
        provider_fee_amount=refunded_provider_fee_amount,
        seller_amount=refunded_seller_amount,
        currency=session.currency,
        reason=reason.strip()[:255],
        processed_at=timezone.now(),
        metadata={
            "checkoutSessionUuid": str(session.uuid),
            "providerReference": session.provider_reference,
            "fullRefund": refund_amount == session.amount,
        },
    )
    record_provider_event(
        event_type=PaymentProviderEventType.REFUND_CREATED,
        event_id=build_provider_event_id(
            provider_reference=refund.provider_reference,
            event_type=PaymentProviderEventType.REFUND_CREATED,
        ),
        checkout_session=session,
        payment_transaction=transaction_obj,
        refund=refund,
        payload={
            "refundUuid": str(refund.uuid),
            "status": refund.status,
            "amount": refund.amount,
            "currency": refund.currency,
            "reason": refund.reason,
        },
    )
    record_provider_event(
        event_type=PaymentProviderEventType.REFUND_SUCCEEDED,
        event_id=build_provider_event_id(
            provider_reference=refund.provider_reference,
            event_type=PaymentProviderEventType.REFUND_SUCCEEDED,
        ),
        checkout_session=session,
        payment_transaction=transaction_obj,
        refund=refund,
        payload={
            "refundUuid": str(refund.uuid),
            "platformFeeAmount": refund.platform_fee_amount,
            "providerFeeAmount": refund.provider_fee_amount,
            "sellerAmount": refund.seller_amount,
        },
    )
    update_order_status_after_refund(session)
    revoke_access_after_full_refund(session)
    notify_payment_refund_succeeded(refund)
    return refund

@transaction.atomic
def redeem_standalone_promotion_code(
    *,
    user,
    raw_code: str,
) -> PaymentPromotionRedemption:
    promotion = get_promotion_code_or_none(raw_code)
    if promotion is None or promotion.requires_purchase:
        raise PaymentCheckoutError("Kod promocyjny nie jest dostępny jako samodzielny grant.")
    if not promotion.bonus_entitlement_code:
        raise PaymentCheckoutError("Kod promocyjny nie nadaje samodzielnego dostępu.")

    product = promotion.bonus_product or promotion.applies_to_product
    validate_promotion_code_usage(
        promotion_code=promotion,
        user=user,
        product=product or PaymentProduct.objects.filter(is_active=True).first(),
        price=None,
        amount=0,
        currency=promotion.currency,
        source_type="",
        source_id="",
        requires_purchase=False,
    )

    now = timezone.now()
    expires_at = (
        now + timedelta(days=promotion.bonus_duration_days)
        if promotion.bonus_duration_days
        else None
    )
    redemption = PaymentPromotionRedemption.objects.create(
        promotion_code=promotion,
        user=user,
        status=PaymentPromotionRedemptionStatus.APPLIED,
        original_amount=0,
        discount_amount=0,
        final_amount=0,
        currency=promotion.currency,
        metadata={"standaloneGrant": True, "promotionCode": promotion.code},
    )
    entitlement = grant_manual_entitlement(
        user=user,
        code=promotion.bonus_entitlement_code,
        label=promotion.bonus_entitlement_label or promotion.name,
        product=promotion.bonus_product,
        starts_at=now,
        expires_at=expires_at,
        reason=f"Samodzielny kod promocyjny {promotion.code}",
        reference=promotion.code,
        metadata={
            "promotionCode": promotion.code,
            "promotionRedemptionUuid": str(redemption.uuid),
            "standaloneGrant": True,
        },
        grant_source=PaymentEntitlementGrantSource.PROMOTION,
    )
    mark_promotion_redemption_redeemed(
        redemption=redemption,
        bonus_entitlement=entitlement,
    )
    record_provider_event(
        provider=PaymentProvider.MANUAL,
        event_type=PaymentProviderEventType.PROMOTION_REDEEMED,
        event_id=f"PROMO:{promotion.code}:{redemption.uuid}:STANDALONE",
        payload={
            "promotionCode": promotion.code,
            "redemptionUuid": str(redemption.uuid),
            "bonusEntitlementUuid": str(entitlement.uuid),
            "bonusEntitlementCode": entitlement.code,
            "standaloneGrant": True,
        },
    )
    return redemption


def get_driver_zone_material_entitlement_code(source_id: str) -> str:
    return f"driver_zone.material.{source_id}"


def get_active_entitlement_codes(user) -> set[str]:
    now = timezone.now()
    return set(
        PaymentEntitlement.objects.filter(
            user=user,
            status=PaymentEntitlementStatus.ACTIVE,
        )
        .filter(models_active_entitlement_filter(now))
        .values_list("code", flat=True)
    )


def models_active_entitlement_filter(now):
    return models.Q(expires_at__isnull=True) | models.Q(expires_at__gt=now)


def user_has_active_entitlement(user, *codes: str) -> bool:
    if not codes:
        return False

    now = timezone.now()
    return PaymentEntitlement.objects.filter(
        user=user,
        code__in=codes,
        status=PaymentEntitlementStatus.ACTIVE,
    ).filter(models_active_entitlement_filter(now)).exists()


def user_has_theory_access(user) -> bool:
    return user_has_active_entitlement(
        user,
        THEORY_ACCESS_ENTITLEMENT,
        PREMIUM_ACCESS_ENTITLEMENT,
    )


def user_has_driver_zone_material_access(
    user,
    source_id: str,
    *,
    premium_included: bool,
) -> bool:
    entitlement_codes = [get_driver_zone_material_entitlement_code(source_id)]
    if premium_included:
        entitlement_codes.append(PREMIUM_ACCESS_ENTITLEMENT)

    return user_has_active_entitlement(user, *entitlement_codes)


def get_theory_free_exam_attempts_remaining(user, *, today=None) -> int:
    if user_has_theory_access(user):
        return 999

    from apps.theory.models import ExamSession

    current_day = today or timezone.localdate()
    used_attempts = ExamSession.objects.filter(
        user=user,
        started_at__date=current_day,
    ).count()
    return max(0, 1 - used_attempts)


def get_theory_access_status(user) -> dict:
    has_access = user_has_theory_access(user)
    remaining = get_theory_free_exam_attempts_remaining(user)
    return {
        "hasTheoryAccess": has_access,
        "hasPremiumAccess": user_has_active_entitlement(user, PREMIUM_ACCESS_ENTITLEMENT),
        "freeExamAttemptsPerDay": 1,
        "freeExamAttemptsRemainingToday": remaining if not has_access else 999,
        "canCreateExamSession": has_access or remaining > 0,
    }


def create_course_enrollment_checkout(
    *,
    user,
    course_offer,
    amount: int,
    scenario=PaymentScenario.SUCCESS,
    idempotency_key: str = "",
    promotion_code: str = "",
) -> CheckoutResult:
    return create_dynamic_checkout_session(
        user=user,
        product_code=COURSE_ENROLLMENT_PRODUCT_CODE,
        amount=amount,
        commission_rate=COURSE_ENROLLMENT_COMMISSION_RATE,
        scenario=scenario,
        source_type="course_enrollment",
        source_id=str(course_offer.uuid),
        source_label=course_offer.display_name,
        seller_account=ensure_school_seller_account(course_offer.school),
        metadata={
            "schoolUuid": str(course_offer.school.uuid),
            "courseOfferUuid": str(course_offer.uuid),
            "commissionPolicyHint": "course-enrollment-default",
        },
        idempotency_key=idempotency_key,
        promotion_code=promotion_code,
    )


def create_driver_zone_material_checkout(
    *,
    user,
    post,
    scenario=PaymentScenario.SUCCESS,
    idempotency_key: str = "",
    promotion_code: str = "",
    accepted_consents=None,
    consent_ip_address: str = "",
    consent_user_agent: str = "",
    require_consents: bool = False,
) -> CheckoutResult:
    if not post.price_amount:
        raise PaymentCheckoutError("Materiał nie ma ceny płatności przez Drively.")

    return create_dynamic_checkout_session(
        user=user,
        product_code=DRIVER_ZONE_MATERIAL_PRODUCT_CODE,
        amount=int(post.price_amount),
        commission_rate=DRIVER_ZONE_MATERIAL_COMMISSION_RATE,
        scenario=scenario,
        source_type="driver_zone_material",
        source_id=str(post.uuid),
        source_label=post.title,
        seller_account=ensure_driver_zone_material_seller_account(post),
        metadata={"postUuid": str(post.uuid), "authorName": post.author_name},
        idempotency_key=idempotency_key,
        promotion_code=promotion_code,
        accepted_consents=accepted_consents,
        consent_ip_address=consent_ip_address,
        consent_user_agent=consent_user_agent,
        require_consents=require_consents,
    )


def get_succeeded_checkout_sessions_for_seller(seller_account):
    return PaymentCheckoutSession.objects.filter(
        seller_account=seller_account,
        status=CheckoutSessionStatus.SUCCEEDED,
    )


def get_seller_checkout_totals(seller_account) -> dict:
    checkout_totals = get_succeeded_checkout_sessions_for_seller(seller_account).aggregate(
        gross_amount=models.Sum("amount"),
        platform_fee_amount=models.Sum("platform_fee_amount"),
        provider_fee_amount=models.Sum("provider_fee_amount"),
        seller_amount=models.Sum("seller_amount"),
    )
    refund_totals = PaymentRefund.objects.filter(
        seller_account=seller_account,
        status=PaymentRefundStatus.SUCCEEDED,
    ).aggregate(
        gross_amount=models.Sum("amount"),
        platform_fee_amount=models.Sum("platform_fee_amount"),
        provider_fee_amount=models.Sum("provider_fee_amount"),
        seller_amount=models.Sum("seller_amount"),
    )
    return {
        "gross_amount": (
            (checkout_totals["gross_amount"] or 0)
            - (refund_totals["gross_amount"] or 0)
        ),
        "platform_fee_amount": (
            (checkout_totals["platform_fee_amount"] or 0)
            - (refund_totals["platform_fee_amount"] or 0)
        ),
        "provider_fee_amount": (
            (checkout_totals["provider_fee_amount"] or 0)
            - (refund_totals["provider_fee_amount"] or 0)
        ),
        "seller_amount": (
            (checkout_totals["seller_amount"] or 0)
            - (refund_totals["seller_amount"] or 0)
        ),
    }


def get_seller_payout_amount(seller_account, *statuses: str) -> int:
    return (
        PaymentPayout.objects.filter(
            seller_account=seller_account,
            status__in=statuses,
        ).aggregate(payout_amount=models.Sum("payout_amount"))["payout_amount"]
        or 0
    )


def build_empty_seller_settlement_summary() -> dict:
    return {
        "sellerAccountUuid": None,
        "sellerName": "",
        "sellerStatus": "",
        "provider": "",
        "providerAccountId": "",
        "onboardingStatus": "",
        "settlementModel": "",
        "payoutsManagedByProvider": True,
        "currency": "PLN",
        "grossAmount": 0,
        "platformFeeAmount": 0,
        "providerFeeAmount": 0,
        "sellerAmount": 0,
        "providerNetAmount": 0,
        "providerPaidAmount": 0,
        "providerScheduledAmount": 0,
        "providerPendingAmount": 0,
        "lastProviderPayout": None,
    }


def build_seller_settlement_summary(seller_account) -> dict:
    if seller_account is None:
        return build_empty_seller_settlement_summary()

    checkout_totals = get_seller_checkout_totals(seller_account)
    provider_paid_amount = get_seller_payout_amount(
        seller_account,
        PaymentPayoutStatus.PAID,
    )
    provider_scheduled_amount = get_seller_payout_amount(
        seller_account,
        PaymentPayoutStatus.PENDING,
    )
    seller_amount = checkout_totals["seller_amount"] or 0
    provider_fee_amount = checkout_totals["provider_fee_amount"] or 0
    provider_net_amount = max(0, seller_amount - provider_fee_amount)
    last_payout = (
        PaymentPayout.objects.filter(seller_account=seller_account)
        .order_by("-paid_at", "-created_at")
        .first()
    )

    return {
        "sellerAccountUuid": seller_account.uuid,
        "sellerName": seller_account.display_name,
        "sellerStatus": seller_account.status,
        "provider": seller_account.provider,
        "providerAccountId": seller_account.provider_account_id,
        "onboardingStatus": seller_account.onboarding_status,
        "settlementModel": seller_account.settlement_model,
        "payoutsManagedByProvider": seller_account.payouts_managed_by_provider,
        "currency": seller_account.currency,
        "grossAmount": checkout_totals["gross_amount"] or 0,
        "platformFeeAmount": checkout_totals["platform_fee_amount"] or 0,
        "providerFeeAmount": provider_fee_amount,
        "sellerAmount": seller_amount,
        "providerNetAmount": provider_net_amount,
        "providerPaidAmount": provider_paid_amount,
        "providerScheduledAmount": provider_scheduled_amount,
        "providerPendingAmount": max(
            0,
            provider_net_amount - provider_paid_amount - provider_scheduled_amount,
        ),
        "lastProviderPayout": serialize_payout_for_summary(last_payout),
    }


def serialize_payout_for_summary(payout) -> dict | None:
    if payout is None:
        return None
    return {
        "uuid": payout.uuid,
        "status": payout.status,
        "periodStart": payout.period_start,
        "periodEnd": payout.period_end,
        "grossAmount": payout.gross_amount,
        "platformFeeAmount": payout.platform_fee_amount,
        "providerFeeAmount": payout.provider_fee_amount,
        "sellerAmount": payout.seller_amount,
        "payoutAmount": payout.payout_amount,
        "currency": payout.currency,
        "payoutReference": payout.payout_reference,
        "scheduledAt": payout.scheduled_at,
        "paidAt": payout.paid_at,
        "notes": payout.notes,
    }


def serialize_checkout_session_for_settlement(session: PaymentCheckoutSession) -> dict:
    return {
        "uuid": session.uuid,
        "providerReference": session.provider_reference,
        "productName": session.product.name,
        "sourceType": session.source_type,
        "sourceLabel": session.source_label,
        "amount": session.amount,
        "platformFeeAmount": session.platform_fee_amount,
        "providerFeeAmount": session.provider_fee_amount,
        "sellerAmount": session.seller_amount,
        "providerNetAmount": max(0, session.seller_amount - session.provider_fee_amount),
        "refundedAmount": get_refunded_amount_for_session(session),
        "currency": session.currency,
        "completedAt": session.completed_at,
    }


def build_seller_settlement_details(
    seller_account,
    *,
    transactions_limit=20,
    payouts_limit=20,
) -> dict:
    if seller_account is None:
        return {
            "summary": build_empty_seller_settlement_summary(),
            "providerPayouts": [],
            "providerPayoutsTotalCount": 0,
            "transactions": [],
            "transactionsTotalCount": 0,
        }

    payouts = PaymentPayout.objects.filter(seller_account=seller_account).order_by(
        "-period_end",
        "-created_at",
    )
    transactions = (
        get_succeeded_checkout_sessions_for_seller(seller_account)
        .select_related("product")
        .order_by("-completed_at", "-created_at")
    )

    return {
        "summary": build_seller_settlement_summary(seller_account),
        "providerPayouts": [
            serialize_payout_for_summary(payout) for payout in payouts[:payouts_limit]
        ],
        "providerPayoutsTotalCount": payouts.count(),
        "transactions": [
            serialize_checkout_session_for_settlement(session)
            for session in transactions[:transactions_limit]
        ],
        "transactionsTotalCount": transactions.count(),
    }
