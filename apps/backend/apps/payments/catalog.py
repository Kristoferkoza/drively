from apps.common.brand import BRAND_NAME

from .choices import PaymentAccessMode, PaymentBillingPeriod, PaymentProductType
from .constants import (
    COURSE_ENROLLMENT_COMMISSION_RATE,
    PLATFORM_COMMISSION_RATE,
    PROVIDER_FEE_RATE,
    SCHOOL_SERVICE_COMMISSION_RATE,
)

DEFAULT_COMMISSION_POLICIES = [
    {
        "code": "course-enrollment-default",
        "name": f"Domyślna prowizja {BRAND_NAME} od kursu",
        "product_type": PaymentProductType.COURSE_ENROLLMENT,
        "rate": COURSE_ENROLLMENT_COMMISSION_RATE,
        "priority": 100,
        "metadata": {
            "description": "Standardowa prowizja 5% od zapisów na kursy.",
        },
    },
    {
        "code": "school-service-default",
        "name": f"Domyślna prowizja {BRAND_NAME} od usługi szkoły",
        "product_type": PaymentProductType.SCHOOL_SERVICE,
        "rate": SCHOOL_SERVICE_COMMISSION_RATE,
        "priority": 100,
        "metadata": {
            "description": "Standardowa prowizja 5% od usług dodatkowych szkoły.",
        },
    },
    {
        "code": "theory-access-platform",
        "name": f"Sprzedaż własna {BRAND_NAME} - teoria",
        "product_type": PaymentProductType.THEORY_ACCESS,
        "rate": PLATFORM_COMMISSION_RATE,
        "priority": 100,
        "metadata": {
            "description": f"Plan teorii jest sprzedażą własną {BRAND_NAME}, bez zewnętrznego sprzedającego.",
        },
    },
    {
        "code": "premium-access-platform",
        "name": f"Sprzedaż własna {BRAND_NAME} - premium",
        "product_type": PaymentProductType.PREMIUM_ACCESS,
        "rate": PLATFORM_COMMISSION_RATE,
        "priority": 100,
        "metadata": {
            "description": f"Premium jest sprzedażą własną {BRAND_NAME}, bez zewnętrznego sprzedającego.",
        },
    },
]

DEFAULT_PROVIDER_FEE_POLICIES = [
    {
        "code": "przelewy24-provider-fee-default",
        "name": "Domyślna opłata operatora Przelewy24",
        "provider": "PRZELEWY24",
        "rate": PROVIDER_FEE_RATE,
        "priority": 100,
        "metadata": {
            "description": (
                "Techniczny snapshot opłaty operatora. Stawka jest tu równa demo, "
                "bo prawdziwa wynika z umowy i wchodzi razem z poświadczeniami. "
                "Bez tego wpisu checkout Przelewy24 liczyłby opłatę operatora zero."
            ),
        },
    },
    {
        "code": "demo-provider-fee-default",
        "name": "Domyślna opłata operatora demo",
        "provider": "DEMO",
        "rate": PROVIDER_FEE_RATE,
        "priority": 100,
        "metadata": {
            "description": (
                f"Techniczny snapshot opłaty operatora. Nie jest prowizją {BRAND_NAME} "
                "i nie zmienia kwoty brutto płaconej przez użytkownika."
            ),
        },
    },
]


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
                "amount": 10,
                "billing_period": PaymentBillingPeriod.TWO_WEEKS,
                "duration_days": 14,
                "platform_commission_rate": PLATFORM_COMMISSION_RATE,
                "sort_order": 10,
            },
            {
                "code": "theory-monthly",
                "label": "Miesiąc",
                "amount": 15,
                "billing_period": PaymentBillingPeriod.MONTHLY,
                "duration_days": 30,
                "platform_commission_rate": PLATFORM_COMMISSION_RATE,
                "sort_order": 20,
            },
            {
                "code": "theory-quarterly",
                "label": "3 miesiące",
                "amount": 30,
                "billing_period": PaymentBillingPeriod.QUARTERLY,
                "duration_days": 90,
                "platform_commission_rate": PLATFORM_COMMISSION_RATE,
                "sort_order": 30,
            },
            {
                "code": "theory-yearly",
                "label": "Rok",
                "amount": 75,
                "billing_period": PaymentBillingPeriod.YEARLY,
                "duration_days": 365,
                "platform_commission_rate": PLATFORM_COMMISSION_RATE,
                "sort_order": 40,
            },
        ],
    },
    {
        # The code is a stored key that orders, entitlements and promotions
        # already point at, so it keeps the old spelling through a rename. The
        # previous rebrand froze it for the same reason; only the name a buyer
        # reads follows the brand.
        "code": "drively-premium",
        "name": f"{BRAND_NAME} Premium",
        "description": "Pełny dostęp do teorii.",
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
        "code": "school-service",
        "name": "Usługa dodatkowa szkoły",
        "description": "Jednorazowa płatność za usługę dodatkową oferowaną przez szkołę jazdy.",
        "product_type": PaymentProductType.SCHOOL_SERVICE,
        "access_mode": PaymentAccessMode.ONE_TIME,
        "prices": [],
    },
]


def get_catalog_items():
    return DEFAULT_PAYMENT_CATALOG


def get_commission_policy_items():
    return DEFAULT_COMMISSION_POLICIES


def get_provider_fee_policy_items():
    return DEFAULT_PROVIDER_FEE_POLICIES
