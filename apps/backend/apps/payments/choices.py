from django.db import models

from apps.common.brand import BRAND_NAME


class PaymentProductType(models.TextChoices):
    COURSE_ENROLLMENT = "COURSE_ENROLLMENT", "Zapis na kurs"
    SCHOOL_SERVICE = "SCHOOL_SERVICE", "Usługa szkoły"
    THEORY_ACCESS = "THEORY_ACCESS", "Dostęp do teorii"
    PREMIUM_ACCESS = "PREMIUM_ACCESS", f"Premium {BRAND_NAME}"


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


class PaymentCheckoutConsentType(models.TextChoices):
    TERMS_AND_CONDITIONS = "TERMS_AND_CONDITIONS", "Regulamin i polityka prywatności"
    DIGITAL_CONTENT_ACCESS = "DIGITAL_CONTENT_ACCESS", "Dostęp do treści cyfrowych"
    REFUND_POLICY = "REFUND_POLICY", "Polityka odstąpienia i zwrotów"
    SUBSCRIPTION_RENEWAL = "SUBSCRIPTION_RENEWAL", "Automatyczne odnowienie subskrypcji"


class PaymentProvider(models.TextChoices):
    DEMO = "DEMO", "Demo"
    PRZELEWY24 = "PRZELEWY24", "Przelewy24"
    MANUAL = "MANUAL", "Ręczna"
    EXTERNAL = "EXTERNAL", "Zewnętrzna"


class PaymentScenario(models.TextChoices):
    SUCCESS = "success", "Sukces"
    FAILURE = "failure", "Odrzucona"
    PENDING = "pending", "Oczekuje"
    REQUIRES_ACTION = "requires_action", "Wymaga działania"
    CANCELLED = "cancelled", "Anulowana"
    EXPIRED = "expired", "Wygasła"


class CheckoutSessionStatus(models.TextChoices):
    PENDING = "PENDING", "Oczekuje"
    REQUIRES_ACTION = "REQUIRES_ACTION", "Wymaga działania"
    SUCCEEDED = "SUCCEEDED", "Opłacona"
    FAILED = "FAILED", "Odrzucona"
    CANCELLED = "CANCELLED", "Anulowana"
    EXPIRED = "EXPIRED", "Wygasła"


class PaymentOrderStatus(models.TextChoices):
    DRAFT = "DRAFT", "Szkic"
    PENDING_PAYMENT = "PENDING_PAYMENT", "Oczekuje na płatność"
    PAID = "PAID", "Opłacone"
    FAILED = "FAILED", "Odrzucone"
    CANCELLED = "CANCELLED", "Anulowane"
    EXPIRED = "EXPIRED", "Wygasłe"
    REFUNDED = "REFUNDED", "Zwrócone"
    PARTIALLY_REFUNDED = "PARTIALLY_REFUNDED", "Częściowo zwrócone"


class PaymentTransactionStatus(models.TextChoices):
    CREATED = "CREATED", "Utworzona"
    REQUIRES_ACTION = "REQUIRES_ACTION", "Wymaga działania"
    SUCCEEDED = "SUCCEEDED", "Udana"
    FAILED = "FAILED", "Nieudana"
    CANCELLED = "CANCELLED", "Anulowana"
    EXPIRED = "EXPIRED", "Wygasła"
    REFUNDED = "REFUNDED", "Zwrócona"


class PaymentRefundStatus(models.TextChoices):
    PENDING = "PENDING", "Oczekuje"
    SUCCEEDED = "SUCCEEDED", "Zwrócony"
    FAILED = "FAILED", "Nieudany"
    CANCELLED = "CANCELLED", "Anulowany"


class PaymentRefundType(models.TextChoices):
    """The three refund cases from the commission ADR (D5): each carries a
    different commission outcome, not just a different amount."""

    WITHDRAWAL = "WITHDRAWAL", "Odstąpienie konsumenckie (14 dni)"
    SCHOOL_CANCELLATION = "SCHOOL_CANCELLATION", "Anulowanie przez szkołę"
    LATE_CANCELLATION = "LATE_CANCELLATION", "Rezygnacja po terminie odstąpienia"


class PaymentBillingDocumentType(models.TextChoices):
    RECEIPT = "RECEIPT", "Rachunek"
    INVOICE = "INVOICE", "Faktura"


class PaymentBillingDocumentStatus(models.TextChoices):
    ISSUED = "ISSUED", "Wystawiony"
    CANCELLED = "CANCELLED", "Anulowany"


class PaymentEntitlementStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Aktywne"
    EXPIRED = "EXPIRED", "Wygasłe"
    REVOKED = "REVOKED", "Cofnięte"


class PaymentEntitlementGrantSource(models.TextChoices):
    CHECKOUT = "CHECKOUT", "Płatność"
    MANUAL = "MANUAL", "Nadane ręcznie"
    PROMOTION = "PROMOTION", "Promocja"
    SUPPORT = "SUPPORT", "Obsługa klienta"
    # Its own value rather than MANUAL: a school opening theory for its learner
    # is a different act from support fixing something.
    SCHOOL = "SCHOOL", "Nadane przez szkołę"


class PaymentSubscriptionStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Aktywna"
    CANCELLED = "CANCELLED", "Anulowana"
    EXPIRED = "EXPIRED", "Wygasła"
    PAST_DUE = "PAST_DUE", "Wymaga płatności"


class PaymentSellerAccountType(models.TextChoices):
    PLATFORM = "PLATFORM", BRAND_NAME
    SCHOOL = "SCHOOL", "Szkoła jazdy"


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
    PLATFORM_DIRECT = "PLATFORM_DIRECT", f"Sprzedaż własna {BRAND_NAME}"


class PaymentPayoutStatus(models.TextChoices):
    DRAFT = "DRAFT", "Szkic"
    PENDING = "PENDING", "Oczekuje"
    PAID = "PAID", "Wypłacona"
    FAILED = "FAILED", "Odrzucona"
    CANCELLED = "CANCELLED", "Anulowana"


class PaymentProviderEventStatus(models.TextChoices):
    PENDING = "PENDING", "Oczekuje"
    PROCESSED = "PROCESSED", "Przetworzone"
    SKIPPED = "SKIPPED", "Pominięte"
    FAILED = "FAILED", "Błąd"


class PaymentPromotionDiscountType(models.TextChoices):
    NONE = "NONE", "Bez rabatu"
    PERCENTAGE = "PERCENTAGE", "Rabat procentowy"
    FIXED_AMOUNT = "FIXED_AMOUNT", "Rabat kwotowy"


class PaymentPromotionRedemptionStatus(models.TextChoices):
    APPLIED = "APPLIED", "Zastosowany"
    REDEEMED = "REDEEMED", "Zrealizowany"
    CANCELLED = "CANCELLED", "Anulowany"


class PaymentComplaintType(models.TextChoices):
    REFUND_REQUEST = "REFUND_REQUEST", "Prośba o zwrot"
    ACCESS_PROBLEM = "ACCESS_PROBLEM", "Problem z dostępem"
    INVOICE_REQUEST = "INVOICE_REQUEST", "Prośba o dokument sprzedaży"
    OTHER = "OTHER", "Inna sprawa"


class PaymentComplaintStatus(models.TextChoices):
    NEW = "NEW", "Nowa"
    IN_REVIEW = "IN_REVIEW", "W weryfikacji"
    RESOLVED = "RESOLVED", "Rozwiązana"
    REJECTED = "REJECTED", "Odrzucona"
    CANCELLED = "CANCELLED", "Anulowana"


class PaymentProviderEventType(models.TextChoices):
    CHECKOUT_CREATED = "CHECKOUT_CREATED", "Rozpoczęcie płatności"
    CHECKOUT_SUCCEEDED = "CHECKOUT_SUCCEEDED", "Płatność opłacona"
    CHECKOUT_FAILED = "CHECKOUT_FAILED", "Płatność odrzucona"
    CHECKOUT_CANCELLED = "CHECKOUT_CANCELLED", "Płatność anulowana"
    CHECKOUT_EXPIRED = "CHECKOUT_EXPIRED", "Płatność wygasła"
    ORDER_CREATED = "ORDER_CREATED", "Utworzenie zamówienia"
    TRANSACTION_CREATED = "TRANSACTION_CREATED", "Utworzenie transakcji"
    ENTITLEMENT_GRANTED = "ENTITLEMENT_GRANTED", "Nadanie dostępu"
    SUBSCRIPTION_CREATED = "SUBSCRIPTION_CREATED", "Utworzenie subskrypcji"
    SUBSCRIPTION_CANCELLED = "SUBSCRIPTION_CANCELLED", "Anulowanie odnowienia subskrypcji"
    SUBSCRIPTION_ENDING_SOON = "SUBSCRIPTION_ENDING_SOON", "Subskrypcja kończy się wkrótce"
    SUBSCRIPTION_EXPIRED = "SUBSCRIPTION_EXPIRED", "Wygaśnięcie subskrypcji"
    PROMOTION_REDEEMED = "PROMOTION_REDEEMED", "Wykorzystanie kodu promocyjnego"
    REFUND_CREATED = "REFUND_CREATED", "Utworzenie zwrotu"
    REFUND_SUCCEEDED = "REFUND_SUCCEEDED", "Zrealizowanie zwrotu"
    REFUND_FAILED = "REFUND_FAILED", "Odrzucenie zwrotu"
    BILLING_DOCUMENT_ISSUED = "BILLING_DOCUMENT_ISSUED", "Wystawienie dokumentu sprzedaży"
    COMPLAINT_CREATED = "COMPLAINT_CREATED", "Utworzenie zgłoszenia płatności"
    COMPLAINT_UPDATED = "COMPLAINT_UPDATED", "Aktualizacja zgłoszenia płatności"
    SELLER_ACCOUNT_CHANGED = "SELLER_ACCOUNT_CHANGED", "Zmiana konta rozliczeniowego"
    SELLER_ACCOUNT_APPROVED = "SELLER_ACCOUNT_APPROVED", "Zatwierdzenie konta rozliczeniowego"
    PAYOUT_CHANGED = "PAYOUT_CHANGED", "Zmiana wypłaty"
