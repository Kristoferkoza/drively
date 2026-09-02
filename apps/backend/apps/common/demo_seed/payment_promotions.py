from datetime import timedelta
from decimal import Decimal

from apps.payments.choices import PaymentProductType, PaymentPromotionDiscountType
from apps.payments.constants import (
    COURSE_ENROLLMENT_PRODUCT_CODE,
    PREMIUM_ACCESS_ENTITLEMENT,
    THEORY_ACCESS_ENTITLEMENT,
)
from apps.payments.models import PaymentPrice, PaymentProduct, PaymentPromotionCode


def get_demo_payment_product(*, product_type: str):
    return PaymentProduct.objects.filter(
        product_type=product_type,
        is_active=True,
    ).first()


def get_demo_payment_price(code: str):
    return PaymentPrice.objects.filter(code=code, is_active=True).first()


def create_demo_promotion_codes(*, now):
    theory_product = get_demo_payment_product(
        product_type=PaymentProductType.THEORY_ACCESS,
    )
    premium_product = get_demo_payment_product(
        product_type=PaymentProductType.PREMIUM_ACCESS,
    )
    course_product = PaymentProduct.objects.filter(code=COURSE_ENROLLMENT_PRODUCT_CODE).first()
    theory_monthly = get_demo_payment_price("theory-monthly")
    premium_yearly = get_demo_payment_price("premium-yearly")

    PaymentPromotionCode.objects.update_or_create(
        code="THEORY20",
        defaults={
            "name": "20% rabatu na teorię",
            "description": "Kod demonstracyjny obniżający cenę planów teorii o 20%.",
            "discount_type": PaymentPromotionDiscountType.PERCENTAGE,
            "discount_percent": Decimal("20.00"),
            "discount_amount": 0,
            "currency": "PLN",
            "minimum_amount": 0,
            "requires_purchase": True,
            "applies_to_product_type": PaymentProductType.THEORY_ACCESS,
            "applies_to_product": None,
            "applies_to_price": None,
            "source_type": "",
            "source_id": "",
            "bonus_product": None,
            "bonus_entitlement_code": "",
            "bonus_entitlement_label": "",
            "bonus_duration_days": None,
            "max_redemptions": None,
            "max_redemptions_per_user": 3,
            "redeemed_count": 0,
            "starts_at": now - timedelta(days=1),
            "ends_at": now + timedelta(days=60),
            "is_active": True,
            "metadata": {"demoSeed": True, "campaign": "theory-discount-demo"},
        },
    )
    PaymentPromotionCode.objects.update_or_create(
        code="PREMIUM3",
        defaults={
            "name": "3 dni Premium za darmo",
            "description": "Samodzielny kod demonstracyjny nadający krótki dostęp Premium.",
            "discount_type": PaymentPromotionDiscountType.NONE,
            "discount_percent": Decimal("0.00"),
            "discount_amount": 0,
            "currency": "PLN",
            "minimum_amount": 0,
            "requires_purchase": False,
            "applies_to_product_type": "",
            "applies_to_product": premium_product,
            "applies_to_price": None,
            "source_type": "",
            "source_id": "",
            "bonus_product": premium_product,
            "bonus_entitlement_code": PREMIUM_ACCESS_ENTITLEMENT,
            "bonus_entitlement_label": "Promocyjny Premium 3 dni",
            "bonus_duration_days": 3,
            "max_redemptions": 500,
            "max_redemptions_per_user": 1,
            "redeemed_count": 0,
            "starts_at": now - timedelta(days=1),
            "ends_at": now + timedelta(days=90),
            "is_active": True,
            "metadata": {"demoSeed": True, "campaign": "premium-trial-demo"},
        },
    )
    PaymentPromotionCode.objects.update_or_create(
        code="KURS-TEORIA7",
        defaults={
            "name": "Tydzień teorii po zakupie kursu",
            "description": "Kod demonstracyjny dodający bonusowy dostęp do teorii po zakupie kursu.",
            "discount_type": PaymentPromotionDiscountType.NONE,
            "discount_percent": Decimal("0.00"),
            "discount_amount": 0,
            "currency": "PLN",
            "minimum_amount": 0,
            "requires_purchase": True,
            "applies_to_product_type": PaymentProductType.COURSE_ENROLLMENT,
            "applies_to_product": course_product,
            "applies_to_price": None,
            "source_type": "",
            "source_id": "",
            "bonus_product": theory_product,
            "bonus_entitlement_code": THEORY_ACCESS_ENTITLEMENT,
            "bonus_entitlement_label": "Bonusowa teoria po zakupie kursu",
            "bonus_duration_days": 7,
            "max_redemptions": None,
            "max_redemptions_per_user": 1,
            "redeemed_count": 0,
            "starts_at": now - timedelta(days=1),
            "ends_at": now + timedelta(days=120),
            "is_active": True,
            "metadata": {"demoSeed": True, "campaign": "course-theory-bonus-demo"},
        },
    )
    PaymentPromotionCode.objects.update_or_create(
        code="TEORIA5",
        defaults={
            "name": "5 PLN rabatu na miesięczną teorię",
            "description": "Kod demonstracyjny dla rabatu kwotowego ograniczonego do jednej ceny.",
            "discount_type": PaymentPromotionDiscountType.FIXED_AMOUNT,
            "discount_percent": Decimal("0.00"),
            "discount_amount": 5,
            "currency": "PLN",
            "minimum_amount": 10,
            "requires_purchase": True,
            "applies_to_product_type": PaymentProductType.THEORY_ACCESS,
            "applies_to_product": theory_product,
            "applies_to_price": theory_monthly,
            "source_type": "",
            "source_id": "",
            "bonus_product": None,
            "bonus_entitlement_code": "",
            "bonus_entitlement_label": "",
            "bonus_duration_days": None,
            "max_redemptions": 50,
            "max_redemptions_per_user": 1,
            "redeemed_count": 0,
            "starts_at": now - timedelta(days=1),
            "ends_at": now + timedelta(days=45),
            "is_active": True,
            "metadata": {"demoSeed": True, "campaign": "fixed-theory-discount-demo"},
        },
    )
    PaymentPromotionCode.objects.update_or_create(
        code="PREMIUM30",
        defaults={
            "name": "30% rabatu na roczny Premium",
            "description": "Kod demonstracyjny ograniczony do konkretnej ceny premium.",
            "discount_type": PaymentPromotionDiscountType.PERCENTAGE,
            "discount_percent": Decimal("30.00"),
            "discount_amount": 0,
            "currency": "PLN",
            "minimum_amount": 100,
            "requires_purchase": True,
            "applies_to_product_type": PaymentProductType.PREMIUM_ACCESS,
            "applies_to_product": premium_product,
            "applies_to_price": premium_yearly,
            "source_type": "",
            "source_id": "",
            "bonus_product": None,
            "bonus_entitlement_code": "",
            "bonus_entitlement_label": "",
            "bonus_duration_days": None,
            "max_redemptions": 25,
            "max_redemptions_per_user": 1,
            "redeemed_count": 0,
            "starts_at": now - timedelta(days=1),
            "ends_at": now + timedelta(days=90),
            "is_active": True,
            "metadata": {"demoSeed": True, "campaign": "premium-yearly-demo"},
        },
    )
    PaymentPromotionCode.objects.update_or_create(
        code="ARCHIWUM10",
        defaults={
            "name": "Archiwalny kod 10%",
            "description": "Nieaktywny kod demonstracyjny do testowania komunikatu o wygasłej kampanii.",
            "discount_type": PaymentPromotionDiscountType.PERCENTAGE,
            "discount_percent": Decimal("10.00"),
            "discount_amount": 0,
            "currency": "PLN",
            "minimum_amount": 0,
            "requires_purchase": True,
            "applies_to_product_type": PaymentProductType.THEORY_ACCESS,
            "applies_to_product": theory_product,
            "applies_to_price": None,
            "source_type": "",
            "source_id": "",
            "bonus_product": None,
            "bonus_entitlement_code": "",
            "bonus_entitlement_label": "",
            "bonus_duration_days": None,
            "max_redemptions": 100,
            "max_redemptions_per_user": 1,
            "redeemed_count": 0,
            "starts_at": now - timedelta(days=90),
            "ends_at": now - timedelta(days=1),
            "is_active": False,
            "metadata": {"demoSeed": True, "campaign": "expired-code-demo"},
        },
    )
    PaymentPromotionCode.objects.update_or_create(
        code="LIMIT1",
        defaults={
            "name": "Kod z wyczerpanym limitem",
            "description": "Kod demonstracyjny pokazujący kampanię z wykorzystanym globalnym limitem.",
            "discount_type": PaymentPromotionDiscountType.PERCENTAGE,
            "discount_percent": Decimal("15.00"),
            "discount_amount": 0,
            "currency": "PLN",
            "minimum_amount": 0,
            "requires_purchase": True,
            "applies_to_product_type": PaymentProductType.THEORY_ACCESS,
            "applies_to_product": theory_product,
            "applies_to_price": None,
            "source_type": "",
            "source_id": "",
            "bonus_product": None,
            "bonus_entitlement_code": "",
            "bonus_entitlement_label": "",
            "bonus_duration_days": None,
            "max_redemptions": 1,
            "max_redemptions_per_user": 1,
            "redeemed_count": 1,
            "starts_at": now - timedelta(days=1),
            "ends_at": now + timedelta(days=30),
            "is_active": True,
            "metadata": {"demoSeed": True, "campaign": "maxed-code-demo"},
        },
    )
