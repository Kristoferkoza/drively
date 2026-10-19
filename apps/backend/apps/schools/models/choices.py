from django.db import models

from apps.common.brand import BRAND_NAME


class CourseEnrollmentStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Aktywny"
    SUSPENDED = "SUSPENDED", "Zawieszony"
    INACTIVE = "INACTIVE", "Zakończony"


class CourseClosureReason(models.TextChoices):
    """Why a course stopped.

    § 17 closes the record-book entry either way and only completion leads to a certificate, so one field with two values leaves nothing to guess.
    """

    COMPLETED = "COMPLETED", "Szkolenie ukończone"
    INTERRUPTED = "INTERRUPTED", "Szkolenie przerwane"


class CourseEnrollmentSource(models.TextChoices):
    """How the school got this student.

    Set by the server, because an attribution the measured party can edit measures nothing, and without it the courses lost to a school's own channel are invisible.
    """

    MARKETPLACE = "MARKETPLACE", f"Marketplace {BRAND_NAME}"
    SCHOOL_DIRECT = "SCHOOL_DIRECT", "Kanał własny szkoły"
    IMPORT = "IMPORT", "Import"


class CoursePaymentStatus(models.TextChoices):
    SUCCEEDED = "SUCCEEDED", "Opłacona"
    FAILED = "FAILED", "Odrzucona"
    PARTIALLY_REFUNDED = "PARTIALLY_REFUNDED", "Częściowo zwrócona"
    REFUNDED = "REFUNDED", "Zwrócona"


# Statuses whose original charge succeeded, the money actually arrived once,
# even if part or all of it has since gone back. Revenue math starts from these
# and subtracts `refunded_amount`; FAILED never enters it.
COURSE_PAYMENT_PAID_STATUSES = (
    CoursePaymentStatus.SUCCEEDED,
    CoursePaymentStatus.PARTIALLY_REFUNDED,
    CoursePaymentStatus.REFUNDED,
)


class CourseSettlementState(models.TextChoices):
    """Where a course's money stands, from instalments, the checkout and money paid before import.

    Not stored: `selectors.course_settlement` derives it, in the order an overdue instalment first.
    """

    OVERDUE = "OVERDUE", "Zaległość"
    PAID = "PAID", "Opłacona"
    PARTIALLY_PAID = "PARTIALLY_PAID", "Częściowo opłacona"
    MISSING = "MISSING", "Brak wpłat"


class CourseInstructorAssignmentHistoryAction(models.TextChoices):
    ASSIGNED = "ASSIGNED", "Przypisano instruktora"
    CHANGED = "CHANGED", "Zmieniono instruktora"
    # Its own entry, not a CHANGED with a note: the register has to show at a
    # glance that the school went against the learner's pick, and a reader
    # scanning actions should not have to open every note to find it.
    PREFERENCE_OVERRIDE = "PREFERENCE_OVERRIDE", "Przypisano wbrew wyborowi kursanta"
    UNASSIGNED = "UNASSIGNED", "Usunięto przypisanie instruktora"
    NOTE_UPDATED = "NOTE_UPDATED", "Zaktualizowano notatkę przypisania"
    PROPOSAL_SENT = "PROPOSAL_SENT", "Wysłano propozycję instruktora"
    PROPOSAL_CANCELLED = "PROPOSAL_CANCELLED", "Anulowano propozycję instruktora"
    PROPOSAL_ACCEPTED = "PROPOSAL_ACCEPTED", "Zaakceptowano propozycję instruktora"
    PROPOSAL_DECLINED = "PROPOSAL_DECLINED", "Odrzucono propozycję instruktora"
    PROPOSAL_EXPIRED = "PROPOSAL_EXPIRED", "Wygasła propozycja instruktora"


class InstructorAssignmentProposalReason(models.TextChoices):
    LONG_WAIT = "LONG_WAIT", "Krótszy czas oczekiwania"
    VACATION = "VACATION", "Urlop lub nieobecność instruktora"
    NO_AVAILABILITY = "NO_AVAILABILITY", "Brak wolnych terminów"
    ORGANIZATION_CHANGE = "ORGANIZATION_CHANGE", "Zmiana organizacyjna"
    OTHER = "OTHER", "Inny powód"


class InstructorAssignmentProposalStatus(models.TextChoices):
    PENDING = "PENDING", "Oczekuje na decyzję"
    ACCEPTED = "ACCEPTED", "Zaakceptowana"
    DECLINED = "DECLINED", "Odrzucona"
    EXPIRED = "EXPIRED", "Wygasła"
    CANCELLED = "CANCELLED", "Anulowana"


class CoursePaymentProvider(models.TextChoices):
    DEMO = "DEMO", "Demo"
    MANUAL = "MANUAL", "Ręczna"
    EXTERNAL = "EXTERNAL", "Zewnętrzna"


class SchoolStaffJoinRequestStatus(models.TextChoices):
    PENDING = "PENDING", "Oczekujące"
    APPROVED = "APPROVED", "Zaakceptowane"
    REJECTED = "REJECTED", "Odrzucone"


class SchoolStaffMembershipStatus(models.TextChoices):
    INVITED = "invited", "Zaproszony"
    PENDING = "pending", "Oczekujący"
    ACTIVE = "active", "Aktywny"
    SUSPENDED = "suspended", "Zawieszony"
    REVOKED = "revoked", "Odwołany"


class SchoolStaffMembershipAuditAction(models.TextChoices):
    STATE_CHANGED = "STATE_CHANGED", "Zmiana stanu członkostwa"
    PERMISSIONS_CHANGED = "PERMISSIONS_CHANGED", "Zmiana uprawnień członkostwa"
    TEACHING_CHANGED = "TEACHING_CHANGED", "Zmiana kategorii i numeru ewidencyjnego"


class SchoolStaffDataScope(models.TextChoices):
    """Which of the school's records a membership reaches.

    A ladder rather than three buckets: BRANCHES reaches its branches' rows and the member's own, SCHOOL everything, and the engine ORs them together.
    """

    OWN = "own", "Tylko własne"
    BRANCHES = "branches", "Wybrane oddziały"
    SCHOOL = "school", "Cała szkoła"


class DrivingLessonStatus(models.TextChoices):
    PROPOSED = "PROPOSED", "Oczekuje na potwierdzenie"
    SCHEDULED = "SCHEDULED", "Zaplanowana"
    COMPLETED = "COMPLETED", "Zakończona"
    CANCELLED = "CANCELLED", "Odwołana"
    EXPIRED = "EXPIRED", "Wygasła"
    NO_SHOW = "NO_SHOW", "Nieobecność"


class DrivingLessonTopic(models.TextChoices):
    GENERAL = "GENERAL", "Praktyka ogólna"
    MANEUVERS = "MANEUVERS", "Plac manewrowy"
    PARKING = "PARKING", "Parkowanie"
    CITY_TRAFFIC = "CITY_TRAFFIC", "Ruch miejski"
    EXAM_ROUTES = "EXAM_ROUTES", "Trasy egzaminacyjne"
    NIGHT_DRIVING = "NIGHT_DRIVING", "Jazda nocna"
    INTERNAL_EXAM = "INTERNAL_EXAM", "Egzamin wewnętrzny"
    ADDITIONAL_PRACTICE = "ADDITIONAL_PRACTICE", "Jazda doszkalająca"
    OTHER = "OTHER", "Inny"


class LessonOfficialEntryStatus(models.TextChoices):
    DRAFT = "DRAFT", "Wersja robocza"
    COMPLETED = "COMPLETED", "Uzupełniony"
    SIGNED = "SIGNED", "Podpisany"
    LOCKED = "LOCKED", "Zablokowany"
    LEGACY_UNVERIFIED = "LEGACY_UNVERIFIED", "Historyczny - niezweryfikowany"


class LessonSignatureMethod(models.TextChoices):
    SESSION_CONFIRMATION = "SESSION_CONFIRMATION", "Potwierdzenie po zalogowaniu"
    PAPER = "PAPER", "Podpis papierowy"
    QUALIFIED_SIGNATURE = "QUALIFIED_SIGNATURE", "Podpis kwalifikowany"
    TRUSTED_PROFILE = "TRUSTED_PROFILE", "Profil zaufany"


class LessonTeachingNoteVisibility(models.TextChoices):
    STAFF_ONLY = "STAFF_ONLY", "Tylko kadra"
    VISIBLE_TO_STUDENT = "VISIBLE_TO_STUDENT", "Widoczna dla kursanta"
    MANAGER_ONLY = "MANAGER_ONLY", "Tylko kierownictwo"


class LessonDocumentationAuditAction(models.TextChoices):
    VIEWED = "VIEWED", "Wyświetlono dokumentację"
    OFFICIAL_ENTRY_UPDATED = "OFFICIAL_ENTRY_UPDATED", "Zaktualizowano wpis oficjalny"
    TEACHING_NOTE_UPDATED = "TEACHING_NOTE_UPDATED", "Zaktualizowano notatkę instruktorską"
    AMENDMENT_REQUESTED = "AMENDMENT_REQUESTED", "Zgłoszono korektę wpisu"
    AMENDMENT_APPROVED = "AMENDMENT_APPROVED", "Zatwierdzono korektę wpisu"
    AMENDMENT_REJECTED = "AMENDMENT_REJECTED", "Odrzucono korektę wpisu"
    OFFICIAL_ENTRY_EXPORTED = "OFFICIAL_ENTRY_EXPORTED", "Wyeksportowano wpis oficjalny"
    ENROLLMENT_CARD_VIEWED = (
        "ENROLLMENT_CARD_VIEWED",
        "Odczytano kartę przeprowadzonych zajęć",
    )
    INSTRUCTOR_SIGNED = "INSTRUCTOR_SIGNED", "Podpis instruktora"
    STUDENT_SIGNATURE_CONFIRMED = (
        "STUDENT_SIGNATURE_CONFIRMED",
        "Potwierdzono podpis kursanta",
    )
    LOCKED = "LOCKED", "Zablokowano wpis oficjalny"
    OFFICIAL_ENTRY_DESTROYED = (
        "OFFICIAL_ENTRY_DESTROYED",
        "Zniszczono kartę zajęć po okresie retencji",
    )
    LESSON_SCHEDULED_BACKDATED = (
        "LESSON_SCHEDULED_BACKDATED",
        "Zapisano jazdę wsteczną",
    )


class LessonEntryAmendmentStatus(models.TextChoices):
    PENDING = "PENDING", "Oczekuje"
    APPROVED = "APPROVED", "Zatwierdzona"
    REJECTED = "REJECTED", "Odrzucona"


class SchoolVehicleStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Aktywny"
    SERVICE = "SERVICE", "Serwis"
    RETIRED = "RETIRED", "Wycofany"


class VehicleTransmission(models.TextChoices):
    MANUAL = "MANUAL", "Manualna"
    AUTOMATIC = "AUTOMATIC", "Automatyczna"


class CourseTheoryMode(models.TextChoices):
    ONLINE = "ONLINE", "Teoria zdalna"
    ON_SITE = "ON_SITE", "Teoria stacjonarna"
    NONE = "NONE", "Brak teorii"


class CourseOfferVariantType(models.TextChoices):
    STANDARD = "STANDARD", "Standardowy"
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


class SchoolServiceType(models.TextChoices):
    DRIVING_HOURS = "DRIVING_HOURS", "Jazdy"
    EXAM_CAR_RENTAL = "EXAM_CAR_RENTAL", "Pojazd na egzamin"
    MEDICAL_EXAM = "MEDICAL_EXAM", "Badania lekarskie"
    PSYCHOLOGICAL_EXAM = "PSYCHOLOGICAL_EXAM", "Badania psychologiczne"
    FIRST_AID = "FIRST_AID", "Pierwsza pomoc"
    E_LEARNING = "E_LEARNING", "E-learning"
    MATERIALS = "MATERIALS", "Materiały"
    VEHICLE_RENTAL = "VEHICLE_RENTAL", "Wypożyczenie pojazdu"
    GEAR_RENTAL = "GEAR_RENTAL", "Wypożyczenie wyposażenia"
    STORAGE = "STORAGE", "Przechowywanie"
    ADMIN_FEE = "ADMIN_FEE", "Opłata organizacyjna"
    OTHER = "OTHER", "Inna usługa"


class SchoolServiceFulfillmentType(models.TextChoices):
    MANUAL_FULFILLMENT = "MANUAL_FULFILLMENT", "Ręczna realizacja"
    DRIVING_HOUR_BALANCE = "DRIVING_HOUR_BALANCE", "Saldo godzin jazdy"
    SCHEDULED_APPOINTMENT = "SCHEDULED_APPOINTMENT", "Umówiony termin"
    RENTAL_RESERVATION = "RENTAL_RESERVATION", "Rezerwacja wypożyczenia"
    DOCUMENT_SERVICE = "DOCUMENT_SERVICE", "Obsługa dokumentu"
    NONE = "NONE", "Bez realizacji"


class SchoolServicePurchaseContext(models.TextChoices):
    COURSE_ADDON = "COURSE_ADDON", "Dodatek do kursu"
    STANDALONE = "STANDALONE", "Osobny zakup"


class SchoolServiceOrderStatus(models.TextChoices):
    PAID = "PAID", "Opłacone"
    CANCELLED = "CANCELLED", "Anulowane"
    REFUNDED = "REFUNDED", "Zwrócone"


class SchoolServiceOrderFulfillmentStatus(models.TextChoices):
    PENDING = "PENDING", "Do realizacji"
    IN_PROGRESS = "IN_PROGRESS", "W realizacji"
    COMPLETED = "COMPLETED", "Zrealizowane"
    CANCELLED = "CANCELLED", "Anulowane"


class DrivingHourBalanceStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Aktywne"
    USED_UP = "USED_UP", "Wykorzystane"
    CANCELLED = "CANCELLED", "Anulowane"


class CandidateProfileStatus(models.TextChoices):
    AWAITING = "AWAITING", "Oczekuje na nadanie"
    AVAILABLE = "AVAILABLE", "Wolny"
    BLOCKED = "BLOCKED", "Zajęty przez szkołę"
    ARCHIVED = "ARCHIVED", "Zarchiwizowany"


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


class LessonDocumentationReminderLevel(models.TextChoices):
    INSTRUCTOR_NUDGE = "INSTRUCTOR_NUDGE", "Przypomnienie po lekcji"
    INSTRUCTOR_OVERDUE = "INSTRUCTOR_OVERDUE", "Przypomnienie po terminie"
    MANAGER_ESCALATION = "MANAGER_ESCALATION", "Eskalacja do kierownika"
    STUDENT_SIGNATURE = "STUDENT_SIGNATURE", "Przypomnienie kursanta o podpisie"


class SchoolMessageTemplateKind(models.TextChoices):
    """One entry, because the reminder is the only message the product sends."""

    LESSON_REMINDER = "LESSON_REMINDER", "Przypomnienie o jeździe"


class OfficeTaskStatus(models.TextChoices):
    """Two states: "in progress" is one nobody acts on differently, and the
    boards that have it collect tasks parked there for months."""

    OPEN = "OPEN", "Do zrobienia"
    DONE = "DONE", "Zrobione"
