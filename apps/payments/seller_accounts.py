from django.utils.text import slugify

from .choices import (
    PaymentProvider,
    PaymentSellerAccountStatus,
    PaymentSellerAccountType,
    PaymentSellerOnboardingStatus,
    PaymentSettlementModel,
)
from .models import PaymentSellerAccount


def ensure_platform_seller_account() -> PaymentSellerAccount:
    seller_account, _created = PaymentSellerAccount.objects.update_or_create(
        source_type="platform",
        source_id="drively",
        defaults={
            "account_type": PaymentSellerAccountType.PLATFORM,
            "display_name": "Drivingo",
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
