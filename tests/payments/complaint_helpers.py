from rest_framework.test import APIClient

from apps.payments.choices import PaymentCheckoutConsentType


SUBSCRIPTION_CHECKOUT_CONSENTS = [
    PaymentCheckoutConsentType.TERMS_AND_CONDITIONS,
    PaymentCheckoutConsentType.REFUND_POLICY,
    PaymentCheckoutConsentType.DIGITAL_CONTENT_ACCESS,
    PaymentCheckoutConsentType.SUBSCRIPTION_RENEWAL,
]


def authenticated_client(user):
    client = APIClient()
    client.force_authenticate(user=user)
    return client


def create_checkout(client):
    response = client.post(
        "/api/v1/payments/checkout-sessions/",
        {
            "priceCode": "theory-monthly",
            "acceptedConsents": SUBSCRIPTION_CHECKOUT_CONSENTS,
        },
        format="json",
    )
    assert response.status_code == 201
    return response.data
