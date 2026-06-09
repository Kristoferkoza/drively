from django.db import models


class PaymentProductType(models.TextChoices):
    COURSE_ENROLLMENT = "COURSE_ENROLLMENT", "Zapis na kurs"
    THEORY_ACCESS = "THEORY_ACCESS", "Dostęp do teorii"
    PREMIUM_ACCESS = "PREMIUM_ACCESS", "Premium Drively"
    DRIVER_ZONE_MATERIAL = "DRIVER_ZONE_MATERIAL", "Materiał w Strefie kierowcy"


class PaymentAccessMode(models.TextChoices):
    ONE_TIME = "ONE_TIME", "Jednorazowo"
    LIFETIME = "LIFETIME", "Dożywotni dostęp"
    SUBSCRIPTION = "SUBSCRIPTION", "Subskrypcja"


class PaymentBillingPeriod(models.TextChoices):
    ONE_TIME = "ONE_TIME", "Jednorazowo"
    TWO_WEEKS = "TWO_WEEKS", "2 tygodnie"
    MONTHLY = "MONTHLY", "Miesięcznie"
    QUARTERLY = "QUARTERLY", "Kwartalnie"
    YEARLY = "YEARLY", "Rocznie"


class PaymentProvider(models.TextChoices):
    DEMO = "DEMO", "Demo"
    MANUAL = "MANUAL", "Ręczna"
    EXTERNAL = "EXTERNAL", "Zewnętrzna"


class PaymentScenario(models.TextChoices):
    SUCCESS = "success", "Sukces"
    FAILURE = "failure", "Odrzucona"


class CheckoutSessionStatus(models.TextChoices):
    PENDING = "PENDING", "Oczekuje"
    SUCCEEDED = "SUCCEEDED", "Opłacona"
    FAILED = "FAILED", "Odrzucona"
    CANCELLED = "CANCELLED", "Anulowana"


class PaymentEntitlementStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Aktywne"
    EXPIRED = "EXPIRED", "Wygasłe"
    REVOKED = "REVOKED", "Cofnięte"


class PaymentSubscriptionStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Aktywna"
    CANCELLED = "CANCELLED", "Anulowana"
    EXPIRED = "EXPIRED", "Wygasła"
    PAST_DUE = "PAST_DUE", "Wymaga płatności"


class PaymentSellerAccountType(models.TextChoices):
    PLATFORM = "PLATFORM", "Drively"
    SCHOOL = "SCHOOL", "Szkoła jazdy"
    AUTHOR = "AUTHOR", "Autor materiałów"


class PaymentSellerAccountStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Aktywne"
    NEEDS_VERIFICATION = "NEEDS_VERIFICATION", "Wymaga weryfikacji"
    DISABLED = "DISABLED", "Wyłączone"


class PaymentSellerOnboardingStatus(models.TextChoices):
    NOT_STARTED = "NOT_STARTED", "Nie rozpoczęto"
    PENDING = "PENDING", "W toku"
    ACTIVE = "ACTIVE", "Aktywny"
    RESTRICTED = "RESTRICTED", "Ograniczony"


class PaymentSettlementModel(models.TextChoices):
    PROVIDER_SPLIT = "PROVIDER_SPLIT", "Split payment u operatora"
    PLATFORM_DIRECT = "PLATFORM_DIRECT", "Sprzedaż własna Drively"


class PaymentPayoutStatus(models.TextChoices):
    DRAFT = "DRAFT", "Szkic"
    PENDING = "PENDING", "Oczekuje"
    PAID = "PAID", "Wypłacona"
    FAILED = "FAILED", "Odrzucona"
    CANCELLED = "CANCELLED", "Anulowana"
