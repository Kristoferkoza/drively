"""A school's seller account: onboarding writes and approval create it, a sale only reads it.

``ensure`` rather than sync: an ``update_or_create`` rewrote the row with its starting defaults on every checkout, so a suspension survived only until the next purchase; the display name is the one field that keeps following its source.
"""

from django.db import connection, transaction
from django.utils import timezone
from rest_framework.exceptions import ValidationError as DRFValidationError

from .choices import (
    PaymentProvider,
    PaymentProviderEventType,
    PaymentSellerAccountStatus,
    PaymentSellerAccountType,
    PaymentSellerOnboardingStatus,
    PaymentSettlementModel,
)
from .company_data import (
    validate_bank_account,
    validate_registry_id,
    validate_tax_id,
)
from .events import field_changes, record_operator_write
from .models import PaymentSellerAccount

# The `source_type` a school's own seller account is filed under. Named once
# rather than repeated as a bare string, so a typo in either call site fails
# loudly instead of quietly reading every school as unable to sell.
SCHOOL_SELLER_SOURCE_TYPE = "school"


def _ensure(*, source_type: str, source_id: str, display_name: str, defaults: dict):
    seller_account, created = PaymentSellerAccount.objects.get_or_create(
        source_type=source_type,
        source_id=source_id,
        defaults={"display_name": display_name, **defaults},
    )
    if not created and seller_account.display_name != display_name:
        seller_account.display_name = display_name
        seller_account.save(update_fields=["display_name"])
    return seller_account


def find_school_seller_account(school, *, for_share=False) -> PaymentSellerAccount | None:
    """The school's account if one exists; a read must not create it as a side effect of being opened."""
    accounts = PaymentSellerAccount.objects.filter(
        source_type=SCHOOL_SELLER_SOURCE_TYPE,
        source_id=str(school.uuid),
    ).order_by("pk")[:1]
    if not for_share or connection.vendor != "postgresql":
        return accounts.first()
    # FOR SHARE, which Django cannot spell: sales of one school run side by side, while a
    # status change waits for those in flight and is seen by every one after it.
    sql, params = accounts.query.sql_with_params()
    return next(iter(PaymentSellerAccount.objects.raw(f"{sql} FOR SHARE", params)), None)


def school_seller_account_or_blank(school) -> PaymentSellerAccount:
    """The school's account, or an unsaved one in the state its first write starts it in."""
    return find_school_seller_account(school) or PaymentSellerAccount(
        source_type=SCHOOL_SELLER_SOURCE_TYPE,
        source_id=str(school.uuid),
        display_name=school.name,
        **_school_seller_defaults(school),
    )


def ensure_school_seller_account(school) -> PaymentSellerAccount:
    return _ensure(
        source_type=SCHOOL_SELLER_SOURCE_TYPE,
        source_id=str(school.uuid),
        display_name=school.name,
        defaults=_school_seller_defaults(school),
    )


def _school_seller_defaults(school) -> dict:
    return {
        "account_type": PaymentSellerAccountType.SCHOOL,
        # A school starts unable to sell: the row appears with the first write
        # about the school, which is not somebody having checked who it is.
        "status": PaymentSellerAccountStatus.NEEDS_VERIFICATION,
        "provider": PaymentProvider.DEMO,
        "provider_account_id": f"demo_school_{school.uuid}",
        # NOT_STARTED rather than PENDING: nothing has been submitted yet,
        # and "in progress" would describe a queue nobody joined.
        "onboarding_status": PaymentSellerOnboardingStatus.NOT_STARTED,
        "settlement_model": PaymentSettlementModel.PROVIDER_SPLIT,
        "payouts_managed_by_provider": True,
        "currency": "PLN",
        "metadata": {
            "schoolUuid": str(school.uuid),
            "city": getattr(school, "city", ""),
            "settlementNote": "Środki szkoły są rozdzielane przez operatora płatności.",
        },
    }


def submit_school_company_data(
    *,
    school,
    tax_id: str,
    registry_id: str,
    bank_account: str,
) -> PaymentSellerAccount:
    """Records the numbers a school gives, and puts it in the queue to approve.

    Submitting is not approving, and re-submitting takes an approval away: what was approved was the previous set of numbers, and a bank account that changes unnoticed is how money goes to the wrong place. An account the operator switched off stays off.
    """
    seller_account = ensure_school_seller_account(school)
    seller_account.tax_id = validate_tax_id(tax_id)
    seller_account.registry_id = validate_registry_id(registry_id)
    seller_account.bank_account = validate_bank_account(bank_account)
    seller_account.company_data_submitted_at = timezone.now()
    if seller_account.status != PaymentSellerAccountStatus.DISABLED:
        seller_account.status = PaymentSellerAccountStatus.NEEDS_VERIFICATION
        seller_account.onboarding_status = PaymentSellerOnboardingStatus.PENDING
    seller_account.save(
        update_fields=[
            "tax_id",
            "registry_id",
            "bank_account",
            "company_data_submitted_at",
            "status",
            "onboarding_status",
            "updated_at",
        ],
    )
    return seller_account


def approve_seller_account(
    seller_account: PaymentSellerAccount, *, actor, reviewed_submitted_at
) -> PaymentSellerAccount:
    """Lets a seller sell. The one step a human takes in this flow, and only on numbers the seller gave.

    The only way to ACTIVE: the admin write serializers refuse that status, so who approved what stays on record.
    `reviewed_submitted_at` is the submission the operator looked at; a newer one is numbers nobody saw.
    """
    with transaction.atomic():
        seller_account = PaymentSellerAccount.objects.select_for_update().get(pk=seller_account.pk)
        # The switch-off outranks an approval, as it outranks a new split target.
        if seller_account.status == PaymentSellerAccountStatus.DISABLED:
            raise DRFValidationError(
                {
                    "detail": (
                        "To konto jest wyłączone, więc zatwierdzenie go nie włączy. Aby przywrócić "
                        "sprzedaż, najpierw zmień jego status na „Wymaga weryfikacji”."
                    )
                },
                code="seller_account_disabled",
            )
        if seller_account.company_data_submitted_at is None:
            raise DRFValidationError(
                {"detail": ("Konto nie ma złożonych danych firmy, więc nie można go zatwierdzić.")},
                code="company_data_missing",
            )
        if seller_account.company_data_submitted_at != reviewed_submitted_at:
            raise DRFValidationError(
                {
                    "companyDataSubmittedAt": (
                        "Szkoła wysłała nowe dane firmy. Obejrzyj je i zatwierdź jeszcze raz."
                    )
                },
                code="company_data_changed",
            )
        before = {
            "status": seller_account.status,
            "onboarding_status": seller_account.onboarding_status,
        }
        after = {
            "status": PaymentSellerAccountStatus.ACTIVE,
            "onboarding_status": PaymentSellerOnboardingStatus.ACTIVE,
        }
        # Approving the approved changes nothing, so it leaves no second approval on record.
        if before == after:
            return seller_account
        seller_account.status = after["status"]
        seller_account.onboarding_status = after["onboarding_status"]
        seller_account.save(update_fields=["status", "onboarding_status", "updated_at"])
        record_operator_write(
            event_type=PaymentProviderEventType.SELLER_ACCOUNT_APPROVED,
            subject=seller_account,
            actor=actor,
            changes=field_changes(before=before, after=after),
        )
    return seller_account


def approve_school_seller_account(school, *, actor=None) -> PaymentSellerAccount:
    """Approves what is on file, for the seed and tests, where no operator reviewed a submission."""
    seller_account = ensure_school_seller_account(school)
    return approve_seller_account(
        seller_account,
        actor=actor,
        reviewed_submitted_at=seller_account.company_data_submitted_at,
    )


def get_school_seller_account_for_sale(school) -> PaymentSellerAccount:
    """The school's billing account, refusing the sale when it is not approved.

    One question every path that takes money asks, and the message names who has to act rather than blaming the person holding the card.
    """
    # Read, not ensured: a buyer's attempt must not open a billing account for the school.
    # Share-locked until the sale commits, so a status change either waits for it or is seen by it.
    seller_account = find_school_seller_account(school, for_share=True)
    if seller_account is None or seller_account.status != PaymentSellerAccountStatus.ACTIVE:
        raise DRFValidationError(
            {
                "detail": (
                    "Ta szkoła nie może jeszcze przyjmować płatności, bo jej konto "
                    "rozliczeniowe czeka na weryfikację. Skontaktuj się ze szkołą."
                )
            },
            code="seller_account_not_verified",
        )
    return seller_account


def school_can_accept_payments(school) -> bool:
    """Whether the school's billing account is active enough to sell.

    Read-only, so a visitor looking at an offer does not create a billing account, and not an authorization gate: a school can be suspended between this and the checkout, which asks again before the session is written.
    """
    return PaymentSellerAccount.objects.filter(
        source_type=SCHOOL_SELLER_SOURCE_TYPE,
        source_id=str(school.uuid),
        status=PaymentSellerAccountStatus.ACTIVE,
    ).exists()
