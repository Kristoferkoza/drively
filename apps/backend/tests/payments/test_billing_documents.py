import pytest

from apps.payments.choices import (
    PaymentBillingDocumentType,
    PaymentProviderEventType,
)
from apps.payments.models import PaymentBillingDocument, PaymentProviderEvent
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_selling_school
from tests.helpers.users import create_user
from tests.payments.helpers import (
    school_service_checkout_payload,
    subscription_checkout_payload,
)
from tests.payments.test_school_service_checkout import (
    create_standalone_driving_service,
)

pytestmark = pytest.mark.django_db


def test_successful_checkout_issues_demo_billing_document(user):
    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )

    assert response.status_code == 201
    assert len(response.data["billingDocuments"]) == 1
    document_data = response.data["billingDocuments"][0]
    assert document_data["documentType"] == PaymentBillingDocumentType.RECEIPT
    assert document_data["status"] == "ISSUED"
    assert document_data["amount"] == response.data["amount"]
    assert document_data["currency"] == "PLN"
    assert document_data["buyerEmail"] == user.email
    assert document_data["number"].startswith("DRV/R/")
    # First-party product, no seller_account on the session: Drively really is
    # the seller here, so naming one would be its own false claim.
    assert document_data["sellerName"] == ""
    assert document_data["demoDocument"] is True

    document = PaymentBillingDocument.objects.get(uuid=document_data["uuid"])
    assert str(document.checkout_session.uuid) == response.data["uuid"]
    assert document.order is not None
    assert str(document.order.uuid) == str(response.data["orderUuid"])
    assert document.metadata["demoDocument"] is True
    assert PaymentProviderEvent.objects.filter(
        checkout_session=document.checkout_session,
        event_type=PaymentProviderEventType.BILLING_DOCUMENT_ISSUED,
    ).exists()


def test_billing_document_names_the_third_party_seller(user):
    """The school sold this, not Drively, so the document says so."""
    school = create_selling_school("OSK Rachunek Sprzedawcy")
    service = create_standalone_driving_service(school)

    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        school_service_checkout_payload(service.uuid, quantity=10),
        format="json",
    )

    assert response.status_code == 201
    document_data = response.data["billingDocuments"][0]
    assert document_data["sellerName"] == school.name

    document = PaymentBillingDocument.objects.get(uuid=document_data["uuid"])
    assert document.seller_name == school.name


def test_billing_documents_list_is_scoped_to_authenticated_user(user):
    other_user = create_user(
        email="other-driver@example.com",
        password="StrongPass123!",
    )
    client = authenticated_client(user)
    first_response = client.post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )
    other_response = authenticated_client(other_user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )

    assert first_response.status_code == 201
    assert other_response.status_code == 201

    response = client.get("/api/v1/payments/billing-documents/")

    assert response.status_code == 200
    assert {item["uuid"] for item in response.data} == {
        first_response.data["billingDocuments"][0]["uuid"],
    }


def test_a_buyer_with_the_longest_name_gets_a_document_cut_to_its_column(user):
    user.first_name = "a" * 150
    user.last_name = "b" * 150
    user.save(update_fields=["first_name", "last_name"])

    response = authenticated_client(user).post(
        "/api/v1/payments/checkout-sessions/",
        subscription_checkout_payload("theory-monthly"),
        format="json",
    )

    assert response.status_code == 201
    document = PaymentBillingDocument.objects.get(uuid=response.data["billingDocuments"][0]["uuid"])
    assert document.buyer_name == f"{'a' * 150} {'b' * 150}"[:180]
