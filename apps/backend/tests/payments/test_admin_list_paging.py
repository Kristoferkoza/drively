"""An internal list says how many rows there are, not just the ones it sent.

The panel's lists used to answer with a bare array cut at a limit, so a screen built on one could not tell a full page from the whole truth.
"""

import pytest

from apps.payments.choices import PaymentAccessMode, PaymentProductType
from tests.helpers.api import authenticated_client
from tests.payments.helpers import create_payment_admin_user

pytestmark = pytest.mark.django_db

PRODUCTS_URL = "/api/v1/payments/admin/products/"


def _create_product(client, code: str) -> None:
    response = client.post(
        PRODUCTS_URL,
        {
            "code": code,
            "name": f"Produkt {code}",
            "description": "Produkt testowy stronicowania.",
            "productType": PaymentProductType.SCHOOL_SERVICE,
            "accessMode": PaymentAccessMode.ONE_TIME,
        },
        format="json",
    )
    assert response.status_code == 201, response.data


def test_a_page_carries_the_number_of_rows_behind_it():
    client = authenticated_client(create_payment_admin_user("payment-paging-admin@example.com"))
    for index in range(3):
        _create_product(client, f"paging-demo-{index}")

    first = client.get(PRODUCTS_URL, {"limit": 1})

    assert first.status_code == 200
    assert len(first.data["items"]) == 1
    assert first.data["totalCount"] >= 3


def test_offset_moves_to_the_next_row():
    client = authenticated_client(create_payment_admin_user("payment-offset-admin@example.com"))
    for index in range(3):
        _create_product(client, f"offset-demo-{index}")

    first = client.get(PRODUCTS_URL, {"limit": 1})
    second = client.get(PRODUCTS_URL, {"limit": 1, "offset": 1})

    assert first.data["items"][0]["uuid"] != second.data["items"][0]["uuid"]
    assert first.data["totalCount"] == second.data["totalCount"]
