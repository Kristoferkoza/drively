"""One file with the data the product holds about one person.

The privacy policy promises the right of access, and until now there was nothing
behind that promise: the person could read individual screens, but nobody could
hand them the whole set. This builds that set as a single JSON document.

Two decisions shape it.

The export lists rows **the person owns**, not rows where they appear as staff.
A school employee acting for the school leaves audit trails (`created_by`,
`updated_by`, `actor`), and those belong to the school's documentation, which
the school has to keep. What the person owns as an employee is the membership
itself, and that is in the export.

Fields come from the model rather than a hand written list, because the failure
that matters here is **leaving data out**, not putting too much in. A new column
on an exported model therefore reaches the export by itself. The one thing that
must never leak is a credential, so field names carrying secrets are refused by
name, and models that exist only to store tokens are not exported at all.
"""

from __future__ import annotations

from dataclasses import dataclass

from django.apps import apps
from django.db.models import QuerySet
from django.utils import timezone

from apps.common.brand import BRAND_NAME, BRAND_SLUG
from apps.common.db_scope import set_current_user
from apps.users.models import User

# A field whose name contains one of these never leaves the server, whatever
# model it sits on. `hash` covers the guest key on a theory session, `token`
# covers everything simplejwt and the social login store.
SECRET_FIELD_MARKERS = ("password", "token", "secret", "hash", "signature")


@dataclass(frozen=True)
class ExportSection:
    """One heading in the exported file.

    `key` and `description` are read by the person, so they are Polish. Field
    names inside a row come from the model and stay English: they are the shape
    of the data, not prose about it.
    """

    key: str
    description: str
    model: str
    owner_field: str = "user"


# Ordered the way a person would look for things: the account first, then what
# they did, then what they paid.
SECTIONS: tuple[ExportSection, ...] = (
    ExportSection(
        key="historia-logowan",
        description="Kiedy i z jakiego urządzenia logowano się na to konto.",
        model="users.UserLoginEvent",
    ),
    ExportSection(
        key="powiadomienia",
        description="Powiadomienia wysłane do Ciebie w produkcie.",
        model="users.UserNotification",
    ),
    ExportSection(
        key="logowanie-spolecznosciowe",
        description=(
            "Konta Google i Facebooka powiązane z tym kontem. Same tokeny "
            "dostępu nie są eksportowane, bo są danymi uwierzytelniającymi."
        ),
        model="users.SocialAccount",
    ),
    ExportSection(
        key="strefa-kierowcy-przypomnienia",
        description="Przypomnienia o terminach, które ustawiłeś w Strefie Kierowcy.",
        model="driver_zone.DriverZoneReminder",
    ),
    ExportSection(
        key="strefa-kierowcy-zapisane",
        description="Materiały zapisane do przeczytania później.",
        model="driver_zone.DriverZoneSavedEducationalMaterial",
    ),
    ExportSection(
        key="strefa-kierowcy-ukonczone",
        description="Materiały oznaczone jako ukończone.",
        model="driver_zone.DriverZoneCompletedEducationalMaterial",
    ),
    ExportSection(
        key="strefa-kierowcy-subskrypcje",
        description="Zapisy na powiadomienia o zmianach w przepisach.",
        model="driver_zone.DriverZoneLegalUpdateSubscription",
    ),
    ExportSection(
        key="teoria-egzaminy-probne",
        description="Egzaminy próbne rozpoczęte na tym koncie, z wynikiem i czasem.",
        model="theory.ExamSession",
    ),
    ExportSection(
        key="teoria-odpowiedzi-w-nauce",
        description="Odpowiedzi udzielone w trybie nauki.",
        model="theory.TheoryPracticeAnswer",
    ),
    ExportSection(
        key="kursy",
        description="Kursy, na które jesteś zapisany, razem z postępem i statusem.",
        model="schools.CourseEnrollment",
    ),
    ExportSection(
        key="jazdy",
        description="Lekcje jazdy z Twoich kursów, z terminem i statusem.",
        model="schools.DrivingLesson",
        owner_field="enrollment__user",
    ),
    ExportSection(
        key="godziny-jazd",
        description="Bilans wykupionych i wykorzystanych godzin jazdy.",
        model="schools.DrivingHourBalance",
    ),
    ExportSection(
        key="wiadomosci-w-kursie",
        description="Wiadomości, które wysłałeś w czacie kursu.",
        model="schools.CourseChatMessage",
        owner_field="sender",
    ),
    ExportSection(
        key="dokumenty-kursu",
        description="Dokumenty złożone w ramach Twoich kursów.",
        model="schools.CourseDocument",
        owner_field="enrollment__user",
    ),
    ExportSection(
        key="egzaminy-w-szkole",
        description="Egzaminy wewnętrzne i państwowe zapisane przy Twoich kursach.",
        model="schools.CourseExam",
        owner_field="enrollment__user",
    ),
    ExportSection(
        key="raty",
        description="Harmonogram rat za Twoje kursy.",
        model="schools.CourseInstallment",
        owner_field="enrollment__user",
    ),
    ExportSection(
        key="platnosci-w-szkole",
        description="Płatności rozliczone przez szkołę.",
        model="schools.CoursePayment",
    ),
    ExportSection(
        key="zamowienia-uslug",
        description="Zamówienia usług dodatkowych.",
        model="schools.SchoolServiceOrder",
    ),
    ExportSection(
        key="opinie",
        description="Opinie o szkołach, które wystawiłeś.",
        model="schools.SchoolReview",
        owner_field="author",
    ),
    ExportSection(
        key="czlonkostwa-w-szkolach",
        description=(
            "Twoje role w szkołach, jeśli pracujesz w którejś. Dokumentacja "
            "prowadzona przez Ciebie w imieniu szkoły należy do szkoły i nie "
            "wchodzi do tego pliku."
        ),
        model="schools.SchoolStaffMembership",
    ),
    ExportSection(
        key="prosby-o-dolaczenie-do-szkoly",
        description="Zgłoszenia dołączenia do szkoły wysłane z tego konta.",
        model="schools.SchoolStaffJoinRequest",
    ),
    ExportSection(
        key="zamowienia",
        description=f"Zamówienia złożone w {BRAND_NAME}.",
        model="payments.PaymentOrder",
    ),
    ExportSection(
        key="sesje-checkoutu",
        description="Rozpoczęte płatności, także te nieukończone.",
        model="payments.PaymentCheckoutSession",
    ),
    ExportSection(
        key="dokumenty-rozliczeniowe",
        description="Faktury i rachunki wystawione na to konto.",
        model="payments.PaymentBillingDocument",
    ),
    ExportSection(
        key="dostepy",
        description="Wykupione dostępy i ich okresy ważności.",
        model="payments.PaymentEntitlement",
    ),
    ExportSection(
        key="subskrypcje",
        description="Subskrypcje odnawiane na tym koncie.",
        model="payments.PaymentSubscription",
    ),
    ExportSection(
        key="reklamacje",
        description="Reklamacje płatności złożone z tego konta.",
        model="payments.PaymentComplaint",
    ),
    ExportSection(
        key="wykorzystane-promocje",
        description="Kody promocyjne użyte na tym koncie.",
        model="payments.PaymentPromotionRedemption",
    ),
)


def _exported_field_names(model) -> list[str]:
    """Concrete columns of a model, minus anything that carries a credential.

    Relations are exported as their raw column (`school_id`), because the export
    is a record of what exists, not a place to walk the graph. A person who
    wants to know which school that is reads the course row next to it.
    """
    names = []
    for field in model._meta.concrete_fields:
        name = field.attname
        if any(marker in name for marker in SECRET_FIELD_MARKERS):
            continue
        names.append(name)
    return names


def _section_rows(section: ExportSection, user: User) -> list[dict]:
    model = apps.get_model(section.model)
    queryset: QuerySet = model.objects.filter(**{section.owner_field: user})
    return list(queryset.values(*_exported_field_names(model)))


def build_user_data_export(user: User) -> dict:
    """Everything the product holds about this person, as one document."""
    # Documents, chat messages and their attachments sit behind row level
    # security, and a learner passes those policies on `app.current_user` alone
    # (schools/migrations/0074_row_level_security.py). Without this line the
    # export would hand back empty sections on PostgreSQL and full ones on
    # SQLite: the worst shape a bug can take, because the tests stay green while
    # the person loses data they asked for.
    set_current_user(user.pk)

    return {
        "wygenerowano": timezone.now(),
        "opis": (
            f"Twoje dane z {BRAND_NAME}. Nazwy pól odpowiadają nazwom w bazie, żeby "
            "plik dał się wczytać maszynowo. Pusta sekcja znaczy, że nie masz "
            "w niej żadnych danych."
        ),
        "konto": {
            field: getattr(user, field) for field in _exported_field_names(User) if field != "id"
        },
        "sekcje": [
            {
                "nazwa": section.key,
                "opis": section.description,
                "dane": _section_rows(section, user),
            }
            for section in SECTIONS
        ],
    }


def export_file_name(user: User) -> str:
    """A name that says whose data it is and when it was taken."""
    return f"{BRAND_SLUG}-dane-{user.uuid}-{timezone.now():%Y-%m-%d}.json"
