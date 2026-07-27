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

from django.utils.text import slugify

from .choices import (
    PaymentProvider,
    PaymentSellerAccountStatus,
    PaymentSellerAccountType,
    PaymentSellerOnboardingStatus,
    PaymentSettlementModel,
)
from .models import PaymentSellerAccount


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


def ensure_platform_seller_account() -> PaymentSellerAccount:
    return _ensure(
        source_type="platform",
        source_id="drively",
        display_name="Drively",
        defaults={
            "account_type": PaymentSellerAccountType.PLATFORM,
            "status": PaymentSellerAccountStatus.ACTIVE,
            "provider": PaymentProvider.DEMO,
            "provider_account_id": "demo_platform_drively",
            "onboarding_status": PaymentSellerOnboardingStatus.ACTIVE,
            "settlement_model": PaymentSettlementModel.PLATFORM_DIRECT,
            "payouts_managed_by_provider": False,
            "currency": "PLN",
        },
    )


def ensure_school_seller_account(school) -> PaymentSellerAccount:
    return _ensure(
        source_type="school",
        source_id=str(school.uuid),
        display_name=school.name,
        defaults={
            "account_type": PaymentSellerAccountType.SCHOOL,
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
