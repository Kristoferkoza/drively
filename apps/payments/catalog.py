from .choices import PaymentAccessMode, PaymentBillingPeriod, PaymentProductType
from .constants import PLATFORM_COMMISSION_RATE

DEFAULT_PAYMENT_CATALOG = [
    {
        "code": "theory-access",
        "name": "Nauka teorii",
        "description": "Pełny dostęp do modułu teorii, ćwiczeń, powtórek i historii nauki.",
        "product_type": PaymentProductType.THEORY_ACCESS,
        "access_mode": PaymentAccessMode.SUBSCRIPTION,
        "prices": [
            {
                "code": "theory-14-days",
                "label": "2 tygodnie",
                "amount": 29,
                "billing_period": PaymentBillingPeriod.TWO_WEEKS,
                "duration_days": 14,
                "platform_commission_rate": PLATFORM_COMMISSION_RATE,
                "sort_order": 10,
            },
            {
                "code": "theory-monthly",
                "label": "Miesiąc",
                "amount": 49,
                "billing_period": PaymentBillingPeriod.MONTHLY,
                "duration_days": 30,
                "platform_commission_rate": PLATFORM_COMMISSION_RATE,
                "sort_order": 20,
            },
            {
                "code": "theory-quarterly",
                "label": "3 miesiące",
                "amount": 119,
                "billing_period": PaymentBillingPeriod.QUARTERLY,
                "duration_days": 90,
                "platform_commission_rate": PLATFORM_COMMISSION_RATE,
                "sort_order": 30,
            },
            {
                "code": "theory-yearly",
                "label": "Rok",
                "amount": 299,
                "billing_period": PaymentBillingPeriod.YEARLY,
                "duration_days": 365,
                "platform_commission_rate": PLATFORM_COMMISSION_RATE,
                "sort_order": 40,
            },
        ],
    },
    {
        "code": "drively-premium",
        "name": "Drively Premium",
        "description": "Pełny dostęp do teorii oraz materiałów premium dostępnych przez Drively.",
        "product_type": PaymentProductType.PREMIUM_ACCESS,
        "access_mode": PaymentAccessMode.SUBSCRIPTION,
        "prices": [
            {
                "code": "premium-monthly",
                "label": "Premium miesięcznie",
                "amount": 79,
                "billing_period": PaymentBillingPeriod.MONTHLY,
                "duration_days": 30,
                "platform_commission_rate": PLATFORM_COMMISSION_RATE,
                "sort_order": 10,
            },
            {
                "code": "premium-yearly",
                "label": "Premium rocznie",
                "amount": 499,
                "billing_period": PaymentBillingPeriod.YEARLY,
                "duration_days": 365,
                "platform_commission_rate": PLATFORM_COMMISSION_RATE,
                "sort_order": 20,
            },
        ],
    },
    {
        "code": "course-enrollment",
        "name": "Zapis na kurs prawa jazdy",
        "description": "Jednorazowa płatność za zapis na kurs w szkole jazdy.",
        "product_type": PaymentProductType.COURSE_ENROLLMENT,
        "access_mode": PaymentAccessMode.ONE_TIME,
        "prices": [],
    },
    {
        "code": "driver-zone-material-lifetime",
        "name": "Materiał edukacyjny premium",
        "description": "Jednorazowy zakup materiału edukacyjnego w Strefie kierowcy.",
        "product_type": PaymentProductType.DRIVER_ZONE_MATERIAL,
        "access_mode": PaymentAccessMode.LIFETIME,
        "prices": [],
    },
]


def get_catalog_items():
    return DEFAULT_PAYMENT_CATALOG
