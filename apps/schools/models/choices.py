from django.db import models


class CourseEnrollmentStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Aktywny"
    SUSPENDED = "SUSPENDED", "Zawieszony"
    INACTIVE = "INACTIVE", "Zakończony"


class CoursePaymentStatus(models.TextChoices):
    SUCCEEDED = "SUCCEEDED", "Opłacona"
    FAILED = "FAILED", "Odrzucona"


class CoursePaymentProvider(models.TextChoices):
    DEMO = "DEMO", "Demo"
    MANUAL = "MANUAL", "Ręczna"
    EXTERNAL = "EXTERNAL", "Zewnętrzna"


class SchoolStaffJoinRequestStatus(models.TextChoices):
    PENDING = "PENDING", "Oczekujące"
    APPROVED = "APPROVED", "Zaakceptowane"
    REJECTED = "REJECTED", "Odrzucone"


class DrivingLessonStatus(models.TextChoices):
    SCHEDULED = "SCHEDULED", "Zaplanowana"
    COMPLETED = "COMPLETED", "Zakończona"
    CANCELLED = "CANCELLED", "Odwołana"


class SchoolVehicleStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Aktywny"
    SERVICE = "SERVICE", "Serwis"
    RETIRED = "RETIRED", "Wycofany"


class VehicleTransmission(models.TextChoices):
    MANUAL = "MANUAL", "Manualna"
    AUTOMATIC = "AUTOMATIC", "Automatyczna"


class CourseOfferVariantType(models.TextChoices):
    STANDARD = "STANDARD", "Standardowy"
    E_LEARNING = "E_LEARNING", "E-learning"
    WEEKEND = "WEEKEND", "Weekendowy"
    MORNING = "MORNING", "Poranny"
    AFTERNOON = "AFTERNOON", "Popołudniowy"
    EVENING = "EVENING", "Wieczorowy"
    EXPRESS = "EXPRESS", "Ekspresowy"
    INDIVIDUAL = "INDIVIDUAL", "Indywidualny"
    EXTENDED = "EXTENDED", "Rozszerzony"
    AUTOMATIC = "AUTOMATIC", "Automat"
    LANGUAGE = "LANGUAGE", "Językowy"
    PRACTICE_ONLY = "PRACTICE_ONLY", "Tylko praktyka"
    REFRESHER = "REFRESHER", "Jazdy doszkalające"


class CourseDocumentType(models.TextChoices):
    PKK = "PKK", "Profil Kandydata na Kierowcę"
    MEDICAL_CERTIFICATE = "MEDICAL_CERTIFICATE", "Orzeczenie lekarskie"
    GUARDIAN_CONSENT = "GUARDIAN_CONSENT", "Zgoda rodzica lub opiekuna"
    PSYCHOLOGICAL_CERTIFICATE = (
        "PSYCHOLOGICAL_CERTIFICATE",
        "Orzeczenie psychologiczne",
    )
    OTHER = "OTHER", "Inny dokument"


class CourseDocumentStatus(models.TextChoices):
    MISSING = "MISSING", "Brak"
    RECEIVED = "RECEIVED", "Otrzymany"
    NEEDS_CORRECTION = "NEEDS_CORRECTION", "Do poprawy"
    ACCEPTED = "ACCEPTED", "Zaakceptowany"
    PENDING = "PENDING", "Do weryfikacji"
    REJECTED = "REJECTED", "Odrzucony"


class CourseExamKind(models.TextChoices):
    INTERNAL = "INTERNAL", "Egzamin wewnętrzny"
    STATE = "STATE", "Egzamin WORD"


class CourseExamType(models.TextChoices):
    THEORY = "THEORY", "Teoretyczny"
    PRACTICAL = "PRACTICAL", "Praktyczny"


class CourseExamStatus(models.TextChoices):
    SCHEDULED = "SCHEDULED", "Zaplanowany"
    PASSED = "PASSED", "Zdany"
    FAILED = "FAILED", "Niezdany"
    CANCELLED = "CANCELLED", "Odwołany"


class SchoolAnnouncementVisibility(models.TextChoices):
    STAFF = "STAFF", "Pracownicy"
    PUBLIC = "PUBLIC", "Publiczne"


class SchoolReviewStatus(models.TextChoices):
    PENDING = "PENDING", "Oczekująca"
    PUBLIC = "PUBLIC", "Publiczna"
    HIDDEN = "HIDDEN", "Ukryta"


class AvailabilityWeekday(models.IntegerChoices):
    MONDAY = 0, "Poniedziałek"
    TUESDAY = 1, "Wtorek"
    WEDNESDAY = 2, "Środa"
    THURSDAY = 3, "Czwartek"
    FRIDAY = 4, "Piątek"
    SATURDAY = 5, "Sobota"
    SUNDAY = 6, "Niedziela"
