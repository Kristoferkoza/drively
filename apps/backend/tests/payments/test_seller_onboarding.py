"""A school cannot take money until a human approved its company data."""

import pytest
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework.exceptions import ValidationError as DRFValidationError

from apps.payments.api.admin_seller_accounts import PaymentAdminSellerAccountWriteSerializer
from apps.payments.choices import (
    PaymentSellerAccountStatus,
    PaymentSellerOnboardingStatus,
)
from apps.payments.company_data import (
    validate_bank_account,
    validate_registry_id,
    validate_tax_id,
)
from apps.payments.models import PaymentBillingDocument, PaymentSellerAccount
from apps.payments.seller_accounts import (
    approve_school_seller_account,
    ensure_school_seller_account,
    get_school_seller_account_for_sale,
    school_can_accept_payments,
    submit_school_company_data,
)
from apps.schools.models import DrivingSchool
from tests.helpers.api import authenticated_client
from tests.helpers.users import create_user
from tests.payments.helpers import school_service_checkout_payload
from tests.payments.test_school_service_checkout import create_standalone_driving_service

pytestmark = pytest.mark.django_db


@pytest.fixture
def school():
    return DrivingSchool.objects.create(name="OSK Rozliczenia", city="Warszawa")


# Constructed to carry valid checksums, so the tests fail on the rule rather
# than on made up numbers.
VALID_TAX_ID = "5272559528"
VALID_REGISTRY_ID = "123456785"
VALID_BANK_ACCOUNT = "PL17105014451000000098765430"


def test_a_new_school_account_cannot_sell(school):
    seller_account = ensure_school_seller_account(school)

    assert seller_account.status == PaymentSellerAccountStatus.NEEDS_VERIFICATION
    assert seller_account.onboarding_status == PaymentSellerOnboardingStatus.NOT_STARTED

    with pytest.raises(DRFValidationError) as refusal:
        get_school_seller_account_for_sale(school)

    # The message names the school as the one who has to act, because the buyer
    # cannot do anything about it.
    assert "czeka na weryfikację" in str(refusal.value)


def test_submitting_company_data_asks_for_approval_without_granting_it(school):
    seller_account = submit_school_company_data(
        school=school,
        tax_id="527-255-95-28",
        registry_id=VALID_REGISTRY_ID,
        bank_account="PL17 1050 1445 1000 0000 9876 5430",
    )

    # Stored normalised, whatever grouping was typed.
    assert seller_account.tax_id == VALID_TAX_ID
    assert seller_account.bank_account == VALID_BANK_ACCOUNT
    assert seller_account.company_data_submitted_at is not None

    assert seller_account.onboarding_status == PaymentSellerOnboardingStatus.PENDING
    assert seller_account.status == PaymentSellerAccountStatus.NEEDS_VERIFICATION

    with pytest.raises(DRFValidationError):
        get_school_seller_account_for_sale(school)


def test_approval_is_what_lets_a_school_sell(school):
    submit_school_company_data(
        school=school,
        tax_id=VALID_TAX_ID,
        registry_id=VALID_REGISTRY_ID,
        bank_account=VALID_BANK_ACCOUNT,
    )
    approve_school_seller_account(school)

    seller_account = get_school_seller_account_for_sale(school)

    assert seller_account.status == PaymentSellerAccountStatus.ACTIVE
    assert seller_account.onboarding_status == PaymentSellerOnboardingStatus.ACTIVE


def test_resubmitting_takes_the_approval_away(school):
    submit_school_company_data(
        school=school,
        tax_id=VALID_TAX_ID,
        registry_id=VALID_REGISTRY_ID,
        bank_account=VALID_BANK_ACCOUNT,
    )
    approve_school_seller_account(school)

    submit_school_company_data(
        school=school,
        tax_id=VALID_TAX_ID,
        registry_id=VALID_REGISTRY_ID,
        # A different account number: what the human approved was the previous
        # one, and money moving to a new account nobody looked at is the failure
        # this whole row exists to prevent.
        bank_account="PL27114020040000300201355387",
    )

    with pytest.raises(DRFValidationError):
        get_school_seller_account_for_sale(school)


@pytest.mark.parametrize(
    ("validator", "value"),
    [
        (validate_tax_id, "5272559527"),
        (validate_tax_id, "527255952"),
        (validate_registry_id, "123456784"),
        (validate_registry_id, "12345"),
        (validate_bank_account, "PL17105014451000000098765431"),
        (validate_bank_account, "PL1710501445"),
    ],
)
def test_a_number_with_a_typo_is_refused(validator, value):
    with pytest.raises(DjangoValidationError):
        validator(value)


# The public course-offer payload reads this read-only helper
# instead of calling `get_school_seller_account_for_sale`/`ensure_*`, because
# neither raising nor writing a row belongs behind an anonymous GET request.
def test_a_school_that_never_submitted_anything_cannot_accept_payments(school):
    assert school_can_accept_payments(school) is False


def test_a_school_pending_verification_cannot_accept_payments(school):
    submit_school_company_data(
        school=school,
        tax_id=VALID_TAX_ID,
        registry_id=VALID_REGISTRY_ID,
        bank_account=VALID_BANK_ACCOUNT,
    )

    assert school_can_accept_payments(school) is False


def test_an_approved_school_can_accept_payments(school):
    submit_school_company_data(
        school=school,
        tax_id=VALID_TAX_ID,
        registry_id=VALID_REGISTRY_ID,
        bank_account=VALID_BANK_ACCOUNT,
    )
    approve_school_seller_account(school)

    assert school_can_accept_payments(school) is True


@pytest.mark.parametrize(
    ("validator", "value", "expected"),
    [
        (validate_tax_id, "527-255-95-28", VALID_TAX_ID),
        (validate_registry_id, VALID_REGISTRY_ID, VALID_REGISTRY_ID),
        (
            validate_bank_account,
            "PL17 1050 1445 1000 0000 9876 5430",
            VALID_BANK_ACCOUNT,
        ),
    ],
)
def test_a_real_number_survives_the_way_people_type_it(validator, value, expected):
    assert validator(value) == expected


def test_the_sale_check_refuses_a_school_with_no_account_without_opening_one(school):
    with pytest.raises(DRFValidationError):
        get_school_seller_account_for_sale(school)

    assert not PaymentSellerAccount.objects.filter(source_id=str(school.uuid)).exists()


# The service checkout runs outside a transaction, so this is the path where the row stayed.
def test_buying_a_service_from_a_school_with_no_account_opens_none_for_it(school):
    buyer = create_user(email="kupujacy@example.com")
    service = create_standalone_driving_service(school)

    response = authenticated_client(buyer).post(
        "/api/v1/payments/checkout-sessions/",
        school_service_checkout_payload(service.uuid),
        format="json",
    )

    assert response.status_code == 400
    assert "czeka na weryfikację" in str(response.data)
    assert not PaymentSellerAccount.objects.filter(source_id=str(school.uuid)).exists()


def test_a_school_with_the_longest_name_submits_company_data_and_is_approved():
    school = DrivingSchool.objects.create(name="O" * 255, city="Warszawa")

    submit_school_company_data(
        school=school,
        tax_id=VALID_TAX_ID,
        registry_id=VALID_REGISTRY_ID,
        bank_account=VALID_BANK_ACCOUNT,
    )
    approve_school_seller_account(school)

    assert get_school_seller_account_for_sale(school).display_name == "O" * 255


def test_every_copy_of_a_school_name_holds_the_whole_name():
    def limit(model, field):
        return model._meta.get_field(field).max_length

    assert limit(PaymentSellerAccount, "display_name") >= limit(DrivingSchool, "name")
    operator_field = PaymentAdminSellerAccountWriteSerializer().fields["displayName"]
    assert operator_field.max_length == limit(PaymentSellerAccount, "display_name")
    assert limit(PaymentBillingDocument, "seller_name") >= limit(
        PaymentSellerAccount, "display_name"
    )
