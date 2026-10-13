from django.db import models


class OperationsInboxEventType(models.TextChoices):
    """Only a subset has a provider; the registry in
    ``apps.schools.selectors.operations_inbox`` says which."""

    STUDENT_WAITING_FOR_INSTRUCTOR = (
        "STUDENT_WAITING_FOR_INSTRUCTOR",
        "Kursant czeka na instruktora",
    )
    STUDENT_WITHOUT_FIRST_LESSON = "STUDENT_WITHOUT_FIRST_LESSON", "Brak pierwszej jazdy"
    INSTRUCTOR_PROPOSAL_PENDING = (
        "INSTRUCTOR_PROPOSAL_PENDING",
        "Propozycja instruktora bez odpowiedzi",
    )
    LESSON_REQUIRES_SETTLEMENT = "LESSON_REQUIRES_SETTLEMENT", "Jazda do potwierdzenia"
    LESSON_DOCUMENTATION_MISSING = "LESSON_DOCUMENTATION_MISSING", "Brak dokumentacji jazdy"
    LESSON_SIGNATURE_MISSING = "LESSON_SIGNATURE_MISSING", "Brak podpisu dokumentacji"
    LESSON_AMENDMENT_PENDING = "LESSON_AMENDMENT_PENDING", "Korekta wpisu do rozpatrzenia"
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
    SERVICE_ORDER_AWAITING_FULFILLMENT = (
        "SERVICE_ORDER_AWAITING_FULFILLMENT",
        "Opłacona usługa do realizacji",
    )
    STAFF_JOIN_REQUEST_PENDING = (
        "STAFF_JOIN_REQUEST_PENDING",
        "Prośba o dołączenie do kadry",
    )
    INSTRUCTOR_ABSENCE_AFFECTS_LESSONS = (
        "INSTRUCTOR_ABSENCE_AFFECTS_LESSONS",
        "Nieobecność instruktora wpływa na jazdy",
    )


class DataSensitivity(models.TextChoices):
    """How much damage a leak would do. Lives here rather than beside the
    policy that reads it, which a model cannot import without a cycle."""

    PUBLIC = "PUBLIC", "Publiczne"
    OPERATIONAL = "OPERATIONAL", "Operacyjne"
    PERSONAL = "PERSONAL", "Dane osobowe"
    FINANCIAL = "FINANCIAL", "Dane finansowe"


class TheoryAttendanceStatus(models.TextChoices):
    """``EXCUSED`` is separate from ``ABSENT`` for the school's own records; the
    statutory 80% threshold counts presence, so both are missing hours."""

    PRESENT = "PRESENT", "Obecny"
    ABSENT = "ABSENT", "Nieobecny"
    EXCUSED = "EXCUSED", "Nieobecność usprawiedliwiona"


class SchoolLeadCity(models.TextChoices):
    """Launch cities, plus the expansion signal.

    ``OTHER`` is an answer rather than a rejection, so a school outside the launch cities is stored with its typed-in city.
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
    """Funnel stages: forward-only, with two exits (§4)."""

    NEW = "NEW", "Nowe zgłoszenie"
    CONTACTED = "CONTACTED", "Podjęto kontakt"
    QUALIFIED = "QUALIFIED", "Zakwalifikowana"
    COMMITTED = "COMMITTED", "Zadeklarowała wejście"
    ONBOARDED = "ONBOARDED", "Konto utworzone"
    DECLINED = "DECLINED", "Odmowa"
    UNRESPONSIVE = "UNRESPONSIVE", "Brak odpowiedzi"


class StudentLeadStatus(models.TextChoices):
    """What the front desk did with an inquiry.

    Three states, because whether the learner later enrolled is answered by the enrollment rather than by a status somebody has to remember to set.
    """

    NEW = "NEW", "Nowe zapytanie"
    CONTACTED = "CONTACTED", "Skontaktowano się"
    CLOSED = "CLOSED", "Zamknięte"


class SchoolLeadDeclineReason(models.TextChoices):
    """``COMMISSION`` is why the list exists: the share of refusals blaming it
    cannot be read off free text."""

    COMMISSION = "COMMISSION", "Prowizja"
    HAS_SYSTEM = "HAS_SYSTEM", "Ma już system"
    NO_TIME = "NO_TIME", "Brak czasu"
    NO_TRUST = "NO_TRUST", "Brak zaufania"
    OTHER = "OTHER", "Inny powód"


class CourseOfferPriceSource(models.TextChoices):
    """Where the offer's price came from.

    A price typed into the panel and one confirmed on the phone are different amounts of evidence.
    """

    SCHOOL_PANEL = "SCHOOL_PANEL", "Szkoła podała w panelu"
    PRICE_LIST = "PRICE_LIST", "Z cennika szkoły"
    PHONE_CONFIRMED = "PHONE_CONFIRMED", "Potwierdzone telefonicznie"
    IMPORTED = "IMPORTED", "Z importu danych"


class CourseOfferScopeItem(models.TextChoices):
    """What a course price may or may not cover.

    A closed set, because free text cannot be compared, and only what schools differ on: "included" is no differentiator when the law requires it.
    """

    INTERNAL_EXAM = "INTERNAL_EXAM", "Egzamin wewnętrzny"
    LEARNING_MATERIALS = "LEARNING_MATERIALS", "Materiały do nauki"
    MEDICAL_EXAM = "MEDICAL_EXAM", "Badanie lekarskie"
    STATE_EXAM_FEE = "STATE_EXAM_FEE", "Opłata za egzamin państwowy"
    WORD_ROUTES = "WORD_ROUTES", "Jazdy po trasach egzaminacyjnych"
    CAR_PICKUP = "CAR_PICKUP", "Podstawianie auta pod wskazany adres"


class OperationsInboxBucket(models.TextChoices):
    """Time and priority buckets for the operational inbox.

    No "resolved recently" bucket, because every provider re-queries live state and a resolved item stops appearing.
    """

    OVERDUE = "OVERDUE", "Przeterminowane"
    TODAY = "TODAY", "Dziś"
    THIS_WEEK = "THIS_WEEK", "W tym tygodniu"
    LATER = "LATER", "Później"


class FunnelEventType(models.TextChoices):
    """Steps of the discovery funnel, in the order a learner walks them.

    Both terminal steps count, because recording success alone cannot tell a step nobody reaches from one everybody abandons.
    """

    SEARCH_RESULTS = "SEARCH_RESULTS", "Wyniki wyszukiwania"
    SEARCH_NO_RESULTS = "SEARCH_NO_RESULTS", "Wyszukiwanie bez wyników"
    # One row per school shown in a result list, which is the only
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
