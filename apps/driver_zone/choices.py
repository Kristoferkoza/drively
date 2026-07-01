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


class DriverZoneEmployerVerificationStatus(models.TextChoices):
    UNVERIFIED = "UNVERIFIED", "Niezweryfikowana"
    VERIFIED_COMPANY = "VERIFIED_COMPANY", "Zweryfikowana firma"
    DRIVELY_PARTNER = "DRIVELY_PARTNER", "Partner Drivingo"


class DriverZoneJobContractType(models.TextChoices):
    EMPLOYMENT_CONTRACT = "EMPLOYMENT_CONTRACT", "Umowa o pracę"
    B2B = "B2B", "B2B"
    MANDATE_CONTRACT = "MANDATE_CONTRACT", "Umowa zlecenie"
    TEMPORARY_CONTRACT = "TEMPORARY_CONTRACT", "Umowa tymczasowa"


class DriverZoneJobSalaryRange(models.TextChoices):
    UP_TO_6000 = "UP_TO_6000", "do 6 000 PLN"
    FROM_6000_TO_9000 = "FROM_6000_TO_9000", "6 000-9 000 PLN"
    FROM_9000_TO_12000 = "FROM_9000_TO_12000", "9 000-12 000 PLN"
    FROM_12000 = "FROM_12000", "powyżej 12 000 PLN"


class DriverZoneMaterialType(models.TextChoices):
    VIDEO = "VIDEO", "Wideo"
    PDF = "PDF", "PDF"
    ARTICLE = "ARTICLE", "Artykuł"
    ONLINE_COURSE = "ONLINE_COURSE", "Kurs online"
    CHECKLIST = "CHECKLIST", "Checklista"
    EBOOK = "EBOOK", "E-book"
    EXAM_ROUTE = "EXAM_ROUTE", "Trasa egzaminacyjna"
    EXERCISES = "EXERCISES", "Ćwiczenia"


class DriverZoneLearningCategory(models.TextChoices):
    THEORY = "THEORY", "Teoria"
    MANEUVERING_AREA = "MANEUVERING_AREA", "Plac manewrowy"
    PARKING = "PARKING", "Parkowanie"
    INTERSECTIONS = "INTERSECTIONS", "Skrzyżowania"
    ROUNDABOUTS = "ROUNDABOUTS", "Ronda"
    CITY_DRIVING = "CITY_DRIVING", "Jazda po mieście"
    FIRST_AID = "FIRST_AID", "Pierwsza pomoc"
    ROAD_SIGNS = "ROAD_SIGNS", "Znaki drogowe"
    EXAM_STRESS = "EXAM_STRESS", "Stres przed egzaminem"
    PRACTICAL_EXAM = "PRACTICAL_EXAM", "Egzamin praktyczny"
    THEORY_EXAM = "THEORY_EXAM", "Egzamin teoretyczny"


class DriverZoneCourseStage(models.TextChoices):
    BEFORE_COURSE = "BEFORE_COURSE", "Przed kursem"
    THEORY_IN_PROGRESS = "THEORY_IN_PROGRESS", "W trakcie teorii"
    FIRST_DRIVES = "FIRST_DRIVES", "Pierwsze jazdy"
    BEFORE_INTERNAL_EXAM = "BEFORE_INTERNAL_EXAM", "Przed egzaminem wewnętrznym"
    BEFORE_STATE_EXAM = "BEFORE_STATE_EXAM", "Przed egzaminem państwowym"
    AFTER_FAILED_EXAM = "AFTER_FAILED_EXAM", "Po niezdanym egzaminie"
    AFTER_PASSED_EXAM = "AFTER_PASSED_EXAM", "Po zdanym egzaminie"


class DriverZoneMaterialPriceType(models.TextChoices):
    FREE = "FREE", "Darmowy"
    PAID = "PAID", "Płatny"
    FREEMIUM = "FREEMIUM", "Freemium"


class DriverZoneMaterialDifficultyLevel(models.TextChoices):
    BASIC = "BASIC", "Podstawowy"
    INTERMEDIATE = "INTERMEDIATE", "Średniozaawansowany"
    ADVANCED = "ADVANCED", "Zaawansowany"


class DriverZoneMaterialDurationRange(models.TextChoices):
    UP_TO_15 = "UP_TO_15", "do 15 min"
    FROM_15_TO_30 = "FROM_15_TO_30", "15-30 min"
    FROM_30_TO_60 = "FROM_30_TO_60", "30-60 min"
    FROM_60 = "FROM_60", "powyżej 60 min"


class DriverZoneDateRange(models.TextChoices):
    LAST_7_DAYS = "LAST_7_DAYS", "Ostatnie 7 dni"
    LAST_30_DAYS = "LAST_30_DAYS", "Ostatnie 30 dni"
    LAST_90_DAYS = "LAST_90_DAYS", "Ostatnie 90 dni"
    NEXT_30_DAYS = "NEXT_30_DAYS", "Następne 30 dni"
    OLDER_THAN_90_DAYS = "OLDER_THAN_90_DAYS", "Starsze niż 90 dni"


class DriverZoneAuthorTrustLevel(models.TextChoices):
    NEW_AUTHOR = "NEW_AUTHOR", "Nowy autor"
    STANDARD_AUTHOR = "STANDARD_AUTHOR", "Standardowy autor"
    TRUSTED_AUTHOR = "TRUSTED_AUTHOR", "Zaufany autor"


class DriverZoneCommercialLabel(models.TextChoices):
    PARTNER_MATERIAL = "PARTNER_MATERIAL", "Materiał partnera"
    EXTERNAL_OFFER = "EXTERNAL_OFFER", "Oferta zewnętrzna"
    PROMOTED = "PROMOTED", "Promowane"


class DriverZoneAuthorVerificationStatus(models.TextChoices):
    VERIFIED_INSTRUCTOR = "VERIFIED_INSTRUCTOR", "Zweryfikowany instruktor"
    VERIFIED_SCHOOL = "VERIFIED_SCHOOL", "Zweryfikowana szkoła"
    DRIVELY_PARTNER = "DRIVELY_PARTNER", "Partner Drivingo"


class DriverZoneLegalUpdateScope(models.TextChoices):
    NATIONAL = "NATIONAL", "Krajowa"
    LOCAL = "LOCAL", "Lokalna"


class DriverZoneLegalImpactLevel(models.TextChoices):
    INFORMATIONAL = "INFORMATIONAL", "Informacyjna"
    IMPORTANT_FOR_LEARNERS = "IMPORTANT_FOR_LEARNERS", "Ważna dla kursantów"
    IMPORTANT_FOR_SCHOOLS = "IMPORTANT_FOR_SCHOOLS", "Ważna dla szkół"
    IMPORTANT_FOR_INSTRUCTORS = (
        "IMPORTANT_FOR_INSTRUCTORS",
        "Ważna dla instruktorów",
    )
    IMPORTANT_FOR_PROFESSIONAL_DRIVERS = (
        "IMPORTANT_FOR_PROFESSIONAL_DRIVERS",
        "Ważna dla kierowców zawodowych",
    )


class DriverZoneContentFreshnessStatus(models.TextChoices):
    CURRENT = "CURRENT", "Aktualne"
    NEEDS_REVIEW = "NEEDS_REVIEW", "Wymaga weryfikacji"
    OUTDATED = "OUTDATED", "Nieaktualne"
    ARCHIVAL = "ARCHIVAL", "Archiwalne"


class DriverZonePreferenceTopic(models.TextChoices):
    EDUCATIONAL_MATERIALS = "EDUCATIONAL_MATERIALS", "Materiały edukacyjne"
    LEGAL_UPDATES = "LEGAL_UPDATES", "Zmiany prawne"
    JOB_OFFERS = "JOB_OFFERS", "Oferty pracy"
    EXAM_PREPARATION = "EXAM_PREPARATION", "Egzamin"
    FORMALITIES = "FORMALITIES", "Formalności"
    AFTER_PASSING = "AFTER_PASSING", "Po zdaniu"
    DRIVER_CAREER = "DRIVER_CAREER", "Kariera kierowcy"


class DriverZoneReminderType(models.TextChoices):
    OC_INSURANCE = "OC_INSURANCE", "OC"
    TECHNICAL_INSPECTION = "TECHNICAL_INSPECTION", "Przegląd techniczny"
    TIRE_CHANGE = "TIRE_CHANGE", "Wymiana opon"
    MEDICAL_EXAM = "MEDICAL_EXAM", "Badanie lekarskie"
    LICENSE_EXPIRY = "LICENSE_EXPIRY", "Ważność prawa jazdy"
    OTHER = "OTHER", "Inny termin"


class DriverZonePostSort(models.TextChoices):
    NEWEST = "NEWEST", "Najnowsze"
    FEATURED = "FEATURED", "Polecane"
    HIGHEST_RATED = "HIGHEST_RATED", "Najwyżej oceniane"
    POPULAR = "POPULAR", "Najpopularniejsze"


class DriverZoneModerationAction(models.TextChoices):
    RESTORE = "RESTORE", "Przywróć publikację"
    ARCHIVE = "ARCHIVE", "Zarchiwizuj"


class DriverZoneSubmissionModerationAction(models.TextChoices):
    PUBLISH = "PUBLISH", "Opublikuj"
    REQUEST_CHANGES = "REQUEST_CHANGES", "Poproś o poprawki"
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
    CHANGES_REQUESTED = "CHANGES_REQUESTED", "Wymaga poprawek"
    PUBLISHED = "PUBLISHED", "Opublikowany"
    REJECTED = "REJECTED", "Odrzucony"
    ARCHIVED = "ARCHIVED", "Zarchiwizowany"
