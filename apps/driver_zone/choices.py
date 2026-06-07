from django.db import models


class DriverZonePostKind(models.TextChoices):
    EDUCATIONAL_MATERIAL = "EDUCATIONAL_MATERIAL", "Materiał edukacyjny"
    LEGAL_UPDATE = "LEGAL_UPDATE", "Aktualność prawna"
    JOB_OFFER = "JOB_OFFER", "Oferta pracy"


class DriverZoneJobOfferType(models.TextChoices):
    DRIVER_CATEGORY_B = "DRIVER_CATEGORY_B", "Kierowca kat. B"
    DELIVERY_DRIVER = "DELIVERY_DRIVER", "Dostawca"
    COURIER = "COURIER", "Kurier"
    VAN_DRIVER = "VAN_DRIVER", "Kierowca busa"
    DRIVER_CATEGORY_C = "DRIVER_CATEGORY_C", "Kierowca kat. C"
    DRIVER_CATEGORY_CE = "DRIVER_CATEGORY_CE", "Kierowca C+E"
    BUS_DRIVER = "BUS_DRIVER", "Kierowca autobusu"
    INTERNATIONAL_TRANSPORT = (
        "INTERNATIONAL_TRANSPORT",
        "Transport międzynarodowy",
    )
    LOCAL_TRANSPORT = "LOCAL_TRANSPORT", "Transport lokalny"
    SEASONAL_WORK = "SEASONAL_WORK", "Praca sezonowa"
    INTERNSHIP = "INTERNSHIP", "Staż/praktyka"


class DriverZoneJobWorkMode(models.TextChoices):
    LOCAL = "LOCAL", "Lokalna"
    NATIONAL = "NATIONAL", "Krajowa"
    INTERNATIONAL = "INTERNATIONAL", "Międzynarodowa"
    MIXED = "MIXED", "Mieszana"


class DriverZoneJobExperienceLevel(models.TextChoices):
    NO_EXPERIENCE = "NO_EXPERIENCE", "Bez doświadczenia"
    EXPERIENCE_WELCOME = "EXPERIENCE_WELCOME", "Doświadczenie mile widziane"
    EXPERIENCE_REQUIRED = "EXPERIENCE_REQUIRED", "Wymagane doświadczenie"
    PROFESSIONAL_EXPERIENCE = (
        "PROFESSIONAL_EXPERIENCE",
        "Doświadczenie w transporcie zawodowym",
    )


class DriverZoneJobSalaryRange(models.TextChoices):
    UP_TO_6000 = "UP_TO_6000", "do 6 000 PLN"
    FROM_6000_TO_9000 = "FROM_6000_TO_9000", "6 000-9 000 PLN"
    FROM_9000_TO_12000 = "FROM_9000_TO_12000", "9 000-12 000 PLN"
    FROM_12000 = "FROM_12000", "powyżej 12 000 PLN"


class DriverZonePostSort(models.TextChoices):
    NEWEST = "NEWEST", "Najnowsze"
    FEATURED = "FEATURED", "Polecane"
    HIGHEST_RATED = "HIGHEST_RATED", "Najwyżej oceniane"


class DriverZoneModerationAction(models.TextChoices):
    RESTORE = "RESTORE", "Przywróć publikację"
    ARCHIVE = "ARCHIVE", "Zarchiwizuj"


class DriverZoneSubmissionModerationAction(models.TextChoices):
    PUBLISH = "PUBLISH", "Opublikuj"
    REJECT = "REJECT", "Odrzuć"


class DriverZoneSubmissionRejectionReason(models.TextChoices):
    SPAM = "SPAM", "Spam"
    LOW_QUALITY = "LOW_QUALITY", "Niska jakość"
    WRONG_CATEGORY = "WRONG_CATEGORY", "Błędna kategoria"
    UNCLEAR_OFFER = "UNCLEAR_OFFER", "Niejasna oferta"
    RULES_VIOLATION = "RULES_VIOLATION", "Naruszenie regulaminu"
    MISSING_AUTHOR_DATA = "MISSING_AUTHOR_DATA", "Brak danych autora"
    OTHER = "OTHER", "Inny powód"


class DriverZoneContentReportStatus(models.TextChoices):
    OPEN = "OPEN", "Otwarte"
    RESOLVED = "RESOLVED", "Rozwiązane"


class DriverZoneContentReportReason(models.TextChoices):
    SPAM = "SPAM", "Spam"
    SCAM = "SCAM", "Oszustwo"
    OUTDATED = "OUTDATED", "Nieaktualne"
    FACTUAL_ERROR = "FACTUAL_ERROR", "Błąd merytoryczny"
    RULES_VIOLATION = "RULES_VIOLATION", "Naruszenie regulaminu"
    OTHER = "OTHER", "Inny powód"


class DriverZonePostStatus(models.TextChoices):
    PENDING = "PENDING", "Do weryfikacji"
    PUBLISHED = "PUBLISHED", "Opublikowany"
    REJECTED = "REJECTED", "Odrzucony"
    ARCHIVED = "ARCHIVED", "Zarchiwizowany"
