from django.db import models

from apps.common.brand import BRAND_NAME


class CourseEnrollmentStatus(models.TextChoices):
    ACTIVE = "ACTIVE", "Aktywny"
    SUSPENDED = "SUSPENDED", "Zawieszony"
    INACTIVE = "INACTIVE", "Zakończony"


class CourseClosureReason(models.TextChoices):
    """Why a course stopped (L26-KUR-03).

    § 17 of the training regulation treats completion and interruption as the
    same event with different consequences: both close the record-book entry,
    only one leads to a certificate. Keeping them as one field with two values
    means no code has to guess which of two dates it is looking at.
    """

    COMPLETED = "COMPLETED", "Szkolenie ukończone"
    INTERRUPTED = "INTERRUPTED", "Szkolenie przerwane"


class CourseEnrollmentSource(models.TextChoices):
    """How the school got this student (AN-08).

    The panel is free and unconditional, so a school can consume the whole
    platform and sell through its own channel for nothing. The North Star counts
    paid courses but cannot see the courses **lost** to the direct channel,
    without this column there is no way to tell whether the business thesis
    holds.

    Set by the server at creation and never by the school: an attribution the
    measured party can edit measures nothing.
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


class CourseInstructorAssignmentHistoryAction(models.TextChoices):
    ASSIGNED = "ASSIGNED", "Przypisano instruktora"
    CHANGED = "CHANGED", "Zmieniono instruktora"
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


class SchoolStaffDataScope(models.TextChoices):
    """Which of the school's records a membership reaches.

    A ladder, not three separate buckets: BRANCHES reaches its branches' rows
    *and* the member's own, SCHOOL reaches everything. The object-scope engine
    ORs these together, so an instructor assigned to one branch keeps the lesson
    they teach in another.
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
    SESSION_CONFIRMATION = "SESSION_CONFIRMATION", "Potwierdzenie w sesji"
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


class SchoolMessageTemplateKind(models.TextChoices):
    """Message types a school may reword (L26-KOM-03).

    One entry for now: the reminder is the only message the product actually
    sends. Adding a type here without something that sends it would be a
    settings screen for a message nobody receives.
    """

    LESSON_REMINDER = "LESSON_REMINDER", "Przypomnienie o jeździe"


class OfficeTaskStatus(models.TextChoices):
    """L26-OPS-04: two states, because a task is either waiting or done.

    "In progress" would be a third state nobody could act on differently, and
    every board that has one ends up with tasks parked there for months.
    """

    OPEN = "OPEN", "Do zrobienia"
    DONE = "DONE", "Zrobione"


class OperationsInboxEventType(models.TextChoices):
    """Event types for the school operational inbox read model (OPS-001).

    Only a subset has a provider implemented so far; see
    ``apps.schools.selectors.operations_inbox`` for the registry of types
    that are actually wired up. The remaining members exist so later
    slices can add providers without reshaping this enum.
    """

    STUDENT_WAITING_FOR_INSTRUCTOR = (
        "STUDENT_WAITING_FOR_INSTRUCTOR",
        "Kursant czeka na instruktora",
    )
    STUDENT_WITHOUT_FIRST_LESSON = "STUDENT_WITHOUT_FIRST_LESSON", "Brak pierwszej jazdy"
    INSTRUCTOR_PROPOSAL_PENDING = (
        "INSTRUCTOR_PROPOSAL_PENDING",
        "Propozycja instruktora bez odpowiedzi",
    )
    LESSON_REQUIRES_SETTLEMENT = "LESSON_REQUIRES_SETTLEMENT", "Jazda do rozliczenia"
    LESSON_DOCUMENTATION_MISSING = "LESSON_DOCUMENTATION_MISSING", "Brak dokumentacji jazdy"
    LESSON_SIGNATURE_MISSING = "LESSON_SIGNATURE_MISSING", "Brak podpisu dokumentacji"
    LESSON_CHANGE_REQUESTED = "LESSON_CHANGE_REQUESTED", "Zgłoszono zmianę jazdy"
    PAYMENT_OVERDUE = "PAYMENT_OVERDUE", "Zaległa płatność"
    DOCUMENT_MISSING = "DOCUMENT_MISSING", "Brak dokumentu"
    DOCUMENT_REVIEW_PENDING = "DOCUMENT_REVIEW_PENDING", "Dokument do weryfikacji"
    EXAM_UPCOMING = "EXAM_UPCOMING", "Nadchodzący egzamin"
    VEHICLE_DOCUMENT_EXPIRING = "VEHICLE_DOCUMENT_EXPIRING", "Wygasający dokument pojazdu"
    STAFF_CERTIFICATE_EXPIRING = (
        "STAFF_CERTIFICATE_EXPIRING",
        "Wygasające uprawnienie instruktora",
    )
    STUDENT_MEDICAL_CERTIFICATE_EXPIRING = (
        "STUDENT_MEDICAL_CERTIFICATE_EXPIRING",
        "Wygasające orzeczenie lekarskie kursanta",
    )
    INSTRUCTOR_ABSENCE_AFFECTS_LESSONS = (
        "INSTRUCTOR_ABSENCE_AFFECTS_LESSONS",
        "Nieobecność instruktora wpływa na jazdy",
    )


class DataSensitivity(models.TextChoices):
    """How much damage a leak of this data would do (ABAC-03).

    Lives with the other enums rather than beside the policy that reads it:
    models declare their own classification, and a model importing the policy
    module would close an import cycle back through permissions.
    """

    PUBLIC = "PUBLIC", "Publiczne"
    OPERATIONAL = "OPERATIONAL", "Operacyjne"
    PERSONAL = "PERSONAL", "Dane osobowe"
    FINANCIAL = "FINANCIAL", "Dane finansowe"


class TheoryAttendanceStatus(models.TextChoices):
    """Attendance at one theory class (L26-TEO-01).

    ``EXCUSED`` is separate from ``ABSENT`` because the school needs the
    difference in its own records; the statutory 80% threshold counts presence,
    so both non-present states are equally missing hours.
    """

    PRESENT = "PRESENT", "Obecny"
    ABSENT = "ABSENT", "Nieobecny"
    EXCUSED = "EXCUSED", "Nieobecność usprawiedliwiona"


class SchoolLeadCity(models.TextChoices):
    """Launch cities, plus the expansion signal.

    ``OTHER`` is deliberately a first-class answer rather than a rejection: a
    school outside the launch cities is a data point about where to go next
    (SUPPLY-01 §3), so it is stored with the typed-in city instead of dropped.
    """

    WARSAW = "WARSAW", "Warszawa"
    TORUN = "TORUN", "Toruń"
    OTHER = "OTHER", "Inne miasto"


class SchoolLeadInstructorCount(models.TextChoices):
    """Size brackets, not a headcount, brackets segment, a number would not."""

    SOLO = "SOLO", "1 instruktor"
    SMALL = "SMALL", "2–5 instruktorów"
    MEDIUM = "MEDIUM", "6–10 instruktorów"
    LARGE = "LARGE", "11 i więcej instruktorów"


class SchoolLeadInterest(models.TextChoices):
    """What the school came for. Multiple answers, none required."""

    MORE_STUDENTS = "MORE_STUDENTS", "Więcej kursantów"
    SCHOOL_SYSTEM = "SCHOOL_SYSTEM", "System do prowadzenia szkoły"
    ONLINE_PAYMENTS = "ONLINE_PAYMENTS", "Płatności online"
    OTHER = "OTHER", "Coś innego"


class SchoolLeadSource(models.TextChoices):
    """Where the lead came in from, set server-side, never trusted from input."""

    ORGANIC = "ORGANIC", "Wejście organiczne"
    OUTBOUND = "OUTBOUND", "Kontakt zespołu"
    REFERRAL = "REFERRAL", "Polecenie szkoły"
    PRINT = "PRINT", "Materiały drukowane"


class SchoolLeadStatus(models.TextChoices):
    """Funnel stages: forward-only, with two exits (SUPPLY-01 §4)."""

    NEW = "NEW", "Nowe zgłoszenie"
    CONTACTED = "CONTACTED", "Podjęto kontakt"
    QUALIFIED = "QUALIFIED", "Zakwalifikowana"
    COMMITTED = "COMMITTED", "Zadeklarowała wejście"
    ONBOARDED = "ONBOARDED", "Konto utworzone"
    DECLINED = "DECLINED", "Odmowa"
    UNRESPONSIVE = "UNRESPONSIVE", "Brak odpowiedzi"


class StudentLeadStatus(models.TextChoices):
    """What the front desk did with an inquiry (MKT-01).

    Three states, because a fourth would be a report nobody reads: the school
    either has not called yet, has called, or is done with the row. Whether the
    learner later enrolled is answered by the enrollment, not by a status
    somebody would have to remember to set.
    """

    NEW = "NEW", "Nowe zapytanie"
    CONTACTED = "CONTACTED", "Skontaktowano się"
    CLOSED = "CLOSED", "Zamknięte"


class SchoolLeadDeclineReason(models.TextChoices):
    """Why a school said no.

    ``COMMISSION`` is the whole reason this list exists: the share of refusals
    blaming the commission is the live-market test of the PAY-01 decision
    (SUPPLY-01 §1), and it cannot be read off free text.
    """

    COMMISSION = "COMMISSION", "Prowizja"
    HAS_SYSTEM = "HAS_SYSTEM", "Ma już system"
    NO_TIME = "NO_TIME", "Brak czasu"
    NO_TRUST = "NO_TRUST", "Brak zaufania"
    OTHER = "OTHER", "Inny powód"


class CourseOfferPriceSource(models.TextChoices):
    """Where the offer's price came from (L26-SUPPLY-03).

    The comparison view is only allowed to call a price comparable when it knows
    this. "The school typed it in the panel" and "we confirmed it on the phone"
    are different amounts of evidence, and flattening them into one number is
    how a comparison stops being one.
    """

    SCHOOL_PANEL = "SCHOOL_PANEL", "Szkoła podała w panelu"
    PRICE_LIST = "PRICE_LIST", "Z cennika szkoły"
    PHONE_CONFIRMED = "PHONE_CONFIRMED", "Potwierdzone telefonicznie"
    IMPORTED = "IMPORTED", "Z importu danych"


class CourseOfferScopeItem(models.TextChoices):
    """What a course price may or may not cover (L26-SUPPLY-03).

    A closed set on purpose: free text cannot be compared, and the discovery
    spec forbids comparing fields as equivalent when they are not. Each item is
    something a Polish OSK genuinely differs on - the mandatory parts of the
    curriculum are not here, because "included" is not a differentiator when the
    law requires it.
    """

    INTERNAL_EXAM = "INTERNAL_EXAM", "Egzamin wewnętrzny"
    LEARNING_MATERIALS = "LEARNING_MATERIALS", "Materiały do nauki"
    MEDICAL_EXAM = "MEDICAL_EXAM", "Badanie lekarskie"
    STATE_EXAM_FEE = "STATE_EXAM_FEE", "Opłata za egzamin państwowy"
    WORD_ROUTES = "WORD_ROUTES", "Jazdy po trasach egzaminacyjnych"
    CAR_PICKUP = "CAR_PICKUP", "Podstawianie auta pod wskazany adres"


class OperationsInboxBucket(models.TextChoices):
    """Time/priority buckets for the operational inbox (OPS-002).

    A "zakonczone ostatnio" (resolved recently) bucket is intentionally not
    a member here: there is no resolution-history source yet, and every
    provider re-queries live state, so a resolved item simply stops
    appearing instead of moving into a bucket.
    """

    OVERDUE = "OVERDUE", "Przeterminowane"
    URGENT = "URGENT", "Pilne"
    TODAY = "TODAY", "Dziś"
    THIS_WEEK = "THIS_WEEK", "W tym tygodniu"
    LATER = "LATER", "Później"


class FunnelEventType(models.TextChoices):
    """Steps of the discovery funnel, in the order a learner walks them.

    The two terminal steps are both worth counting: a funnel that only records
    success cannot tell a step nobody reaches from a step everybody abandons.
    """

    SEARCH_RESULTS = "SEARCH_RESULTS", "Wyniki wyszukiwania"
    SEARCH_NO_RESULTS = "SEARCH_NO_RESULTS", "Wyszukiwanie bez wyników"
    # L26-AN-04. One row per school shown in a result list, which is the only
    # way a school can be told how many people saw it at all. Recorded in one
    # batched request per search, not one request per school.
    SCHOOL_LISTED = "SCHOOL_LISTED", "Szkoła pokazana w wynikach"
    SCHOOL_OPENED = "SCHOOL_OPENED", "Otwarcie profilu szkoły"
    OFFER_OPENED = "OFFER_OPENED", "Otwarcie oferty"
    LEAD_SUBMITTED = "LEAD_SUBMITTED", "Wysłanie zapytania do szkoły"
    CHECKOUT_STARTED = "CHECKOUT_STARTED", "Rozpoczęcie zapisu"
    ACCOUNT_CREATED = "ACCOUNT_CREATED", "Utworzenie konta"
    PAYMENT_STARTED = "PAYMENT_STARTED", "Rozpoczęcie płatności"
    PAYMENT_SUCCEEDED = "PAYMENT_SUCCEEDED", "Płatność zakończona"
    PAYMENT_ABANDONED = "PAYMENT_ABANDONED", "Płatność porzucona"
