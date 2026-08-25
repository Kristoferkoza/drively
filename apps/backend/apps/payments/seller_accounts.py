"""Making sure a seller account exists before money moves through it.

These are ``ensure`` helpers, not sync helpers, and the difference matters.
They used to ``update_or_create``, so every checkout rewrote the row with the
same hardcoded defaults: an admin who suspended a school's account during a
payout dispute (``status=DISABLED``, a note in ``metadata``) had all of it
undone by the next student who bought anything from that school. The defaults
describe how an account *starts*, never what it currently is.

The one field that legitimately keeps following its source is the display name:
a school that renames itself should not keep settling under the old name.
"""

from django.utils import timezone
from django.utils.text import slugify
from rest_framework.exceptions import ValidationError as DRFValidationError

from .choices import (
    PaymentProvider,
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


def ensure_school_seller_account(school) -> PaymentSellerAccount:
    return _ensure(
        source_type=SCHOOL_SELLER_SOURCE_TYPE,
        source_id=str(school.uuid),
        display_name=school.name,
        defaults={
            "account_type": PaymentSellerAccountType.SCHOOL,
            # A school starts unable to sell (L26-PAY-02). The row appears the
            # first time anything asks for it, which is not the same as somebody
            # having checked who the school is: until a human approves it, the
            # account exists and does not take money.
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
        },
    )


def ensure_driver_zone_material_seller_account(post) -> PaymentSellerAccount:
    author_name = (post.author_name or "Autor materiałów").strip()
    source_id = slugify(author_name) or str(post.uuid)
    return _ensure(
        source_type="driver_zone_author",
        source_id=source_id,
        display_name=author_name,
        defaults={
            "account_type": PaymentSellerAccountType.AUTHOR,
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


def submit_school_company_data(
    *,
    school,
    tax_id: str,
    registry_id: str,
    bank_account: str,
) -> PaymentSellerAccount:
    """Records the numbers a school gives, and puts it in the queue to approve.

    Submitting is not approving. The account moves to PENDING, which says a
    human has something to look at, and stays unable to sell until that human
    says otherwise. Re-submitting after an approval takes the approval away on
    purpose: what was approved was the previous set of numbers, and a bank
    account that changes without anybody noticing is how money goes to the wrong
    place.
    """
    seller_account = ensure_school_seller_account(school)
    seller_account.tax_id = validate_tax_id(tax_id)
    seller_account.registry_id = validate_registry_id(registry_id)
    seller_account.bank_account = validate_bank_account(bank_account)
    seller_account.company_data_submitted_at = timezone.now()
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


def approve_school_seller_account(school) -> PaymentSellerAccount:
    """Lets a school sell. The one step a human takes in this flow."""
    seller_account = ensure_school_seller_account(school)
    seller_account.status = PaymentSellerAccountStatus.ACTIVE
    seller_account.onboarding_status = PaymentSellerOnboardingStatus.ACTIVE
    seller_account.save(update_fields=["status", "onboarding_status", "updated_at"])
    return seller_account


def get_school_seller_account_for_sale(school) -> PaymentSellerAccount:
    """The school's billing account, refusing the sale when it is not approved.

    The check lives here rather than in each checkout, because "may this school
    take money" is one question and every path that takes money asks it. The
    message is the school's problem to fix, not the buyer's, so it says who has
    to act rather than blaming the person holding the card.
    """
    seller_account = ensure_school_seller_account(school)
    if seller_account.status != PaymentSellerAccountStatus.ACTIVE:
        raise DRFValidationError(
            {
                "detail": (
                    "Ta szkoła nie może jeszcze przyjmować płatności, bo jej konto "
                    "rozliczeniowe czeka na weryfikację. Skontaktuj się ze szkołą."
                )
            }
        )
    return seller_account


def school_can_accept_payments(school) -> bool:
    """Whether the school's billing account is active enough to sell.

    Read-only counterpart to `get_school_seller_account_for_sale` (QA-WEB-083):
    public pages that decide whether to advertise a purchase read this instead
    of calling an `ensure_*` helper, which would create a billing account row
    as a side effect of an anonymous visitor merely looking at an offer. A
    school that has never submitted anything simply has no account yet, and
    that reads as "cannot accept payments", the same answer a submitted but
    unapproved account gives.

    Not an authorization gate: a school can be suspended between this read and
    the checkout that follows it, so a caller that actually takes money still
    goes through `get_school_seller_account_for_sale`, inside the same
    transaction as the sale, not this one.
    """
    return PaymentSellerAccount.objects.filter(
        source_type=SCHOOL_SELLER_SOURCE_TYPE,
        source_id=str(school.uuid),
        status=PaymentSellerAccountStatus.ACTIVE,
    ).exists()
