import json
import time

from django.contrib.auth import get_user_model
from django.contrib.auth.models import Permission
from rest_framework.test import APIClient

from apps.payments.choices import PaymentCheckoutConsentType
from apps.payments.demo_provider import build_demo_webhook_signature


def grant_payment_admin(user):
    """Give a staff user the permission the IsPaymentAdmin gate now requires.

    In production the migration grants it to existing staff through the Finanse
    group; tests build fresh users, so they opt in explicitly.
    """
    user.user_permissions.add(Permission.objects.get(codename="manage_payment_admin"))
    return user


def create_payment_admin_user(email="payment-admin@example.com"):
    return grant_payment_admin(
        get_user_model().objects.create_user(
            email=email,
            password="StrongPass123!",
            is_staff=True,
        )
    )


DEMO_WEBHOOK_URL = "/api/v1/payments/provider-events/demo/"

SUBSCRIPTION_CHECKOUT_CONSENTS = [
    PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
    PaymentCheckoutConsentType.REFUND_POLICY,
    PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
    PaymentCheckoutConsentType.SUBSCRIPTION_RENEWAL,
]

MATERIAL_CHECKOUT_CONSENTS = [
    PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
    PaymentCheckoutConsentType.REFUND_POLICY,
    PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
]


def authenticated_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def post_demo_webhook(payload, *, timestamp=None, body=None, signature=None):
    """Send a demo webhook the way a provider does: signed over the exact bytes.

    The body is serialised here rather than by the test client, because the
    signature covers the bytes on the wire - re-serialising the payload to sign
    it would sign our own formatting and pass whatever it produced.
    """

    sent_body = json.dumps(payload).encode() if body is None else body
    header = signature
    if header is None:
        header = build_demo_webhook_signature(
            body=sent_body,
            timestamp=int(time.time()) if timestamp is None else timestamp,
        )
    return APIClient().post(
        DEMO_WEBHOOK_URL,
        data=sent_body,
        content_type="application/json",
        HTTP_X_DRIVELY_DEMO_SIGNATURE=header,
    )


def subscription_checkout_payload(price_code: str, **overrides):
    return {
        "priceCode": price_code,
        "acceptedConsents": SUBSCRIPTION_CHECKOUT_CONSENTS,
        **overrides,
    }


def material_checkout_payload(source_uuid, **overrides):
    return {
        "sourceType": "driver_zone_material",
        "sourceUuid": str(source_uuid),
        "acceptedConsents": MATERIAL_CHECKOUT_CONSENTS,
        **overrides,
    }


SCHOOL_SERVICE_CHECKOUT_CONSENTS = [
    PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
    PaymentCheckoutConsentType.REFUND_POLICY,
]


def school_service_checkout_payload(source_uuid, **overrides):
    return {
        "sourceType": "school_service",
        "sourceUuid": str(source_uuid),
        "acceptedConsents": SCHOOL_SERVICE_CHECKOUT_CONSENTS,
        **overrides,
    }


def school_service_bundle_checkout_payload(items, **overrides):
    return {
        "sourceType": "school_service",
        "schoolServiceItems": [
            {
                "serviceUuid": str(item["service_uuid"]),
                "quantity": item.get("quantity", 1),
            }
            for item in items
        ],
        "acceptedConsents": SCHOOL_SERVICE_CHECKOUT_CONSENTS,
        **overrides,
    }
