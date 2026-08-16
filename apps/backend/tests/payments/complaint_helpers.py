from tests.payments.helpers import SUBSCRIPTION_CHECKOUT_CONSENTS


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
