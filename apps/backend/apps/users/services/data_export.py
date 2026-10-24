"""One file with the data the product holds about one person.

It lists rows the person owns rather than rows where they appear as staff, an employee's audit trail belonging to the school's documentation, and the fields come from the model rather than a hand-written list, because the failure that matters is leaving data out: a credential-carrying field name is refused by name and a token model is not exported at all.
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

    `key` and `description` are read by the person and stay Polish, while the field names inside a row are the shape of the data rather than prose about it.
    """

    key: str
    description: str
    model: str
    owner_field: str = "user"
    omitted_fields: tuple[str, ...] = ()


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
        description="Powiadomienia wysłane do Ciebie w aplikacji.",
        model="users.UserNotification",
    ),
    ExportSection(
        key="ustawienia-powiadomien",
        description="Które powiadomienia chcesz dostawać i którym kanałem.",
        model="users.UserNotificationPreferences",
    ),
    ExportSection(
        key="logowanie-spolecznosciowe",
        description=(
            "Konta Google i Facebooka powiązane z tym kontem. Dane umożliwiające "
            "logowanie przez te konta nie są eksportowane."
        ),
        model="users.SocialAccount",
    ),
    ExportSection(
        key="strefa-kierowcy-przypomnienia",
        description="Przypomnienia o terminach ustawione w Strefie kierowcy.",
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
        key="strefa-kierowcy-deklaracje",
        description="Kroki poza aplikacją odnotowane na tym koncie (badanie, wniosek o PKK), z notatką.",
        model="driver_zone.LearnerDeclaration",
    ),
    ExportSection(
        key="strefa-kierowcy-wpisy",
        description="Wpisy w Strefie kierowcy, których jesteś autorem.",
        model="driver_zone.DriverZonePost",
        owner_field="author",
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
        key="profil-kandydata",
        description="Profil kandydata na kierowcę: numer PKK i dane do zgłoszenia na egzamin.",
        model="schools.CandidateProfile",
    ),
    ExportSection(
        key="kursy",
        description="Twoje kursy, razem z postępem i statusem.",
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
        description="Twoje wiadomości w czacie kursu.",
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
        description="Twoje opinie o szkołach.",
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
        description=(
            "Wykupione i nadane dostępy, ich okresy ważności oraz powód, który podała "
            "szkoła albo obsługa, nadając dostęp."
        ),
        model="payments.PaymentEntitlement",
        # Who granted it and the grant's bookkeeping are a third party's data (GDPR art. 15(4)).
        omitted_fields=("granted_by_id", "metadata"),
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
    ExportSection(
        key="zgloszenia-problemow",
        description="Problemy zgłoszone z tego konta.",
        model="common.SupportReport",
        owner_field="reporter",
    ),
    ExportSection(
        key="zgloszenia-tresci",
        description="Treści zgłoszone z tego konta do sprawdzenia.",
        model="schools.ContentReport",
        owner_field="reporter",
    ),
)

# What the file leaves out and why, told to the person inside the file itself.
NOT_IN_THE_FILE: tuple[str, ...] = (
    "Hasła, tokeny i inne dane logowania: nie opuszczają serwera.",
    "Pytania wysłane do szkół z formularza, zgłoszenia szkół chcących dołączyć do "
    f"{BRAND_NAME} i problemy zgłoszone bez logowania: formularz nie zapisuje konta, "
    "tylko wpisany adres e-mail albo telefon, a po samym adresie nie da się "
    "potwierdzić, kto go wysłał.",
    "Wpisy w dokumentacji jazd: to dokumentacja, którą prowadzi szkoła. Terminy i "
    "statusy Twoich jazd są w sekcji „jazdy”.",
    "Adres na liście, na którą nic nie wysyłamy po odbiciu wiadomości albo zgłoszeniu "
    "spamu: lista trzyma sam adres, bez powiązania z kontem.",
)

_STAFF = "the person acts for a school there, and the row is the school's documentation"
_OPERATOR = "the person acts as the platform's operator there, not as a user"
_CREDENTIAL = "a credential, which is never exported"

# Every key to a user that no section above follows, with why. A test walks every
# such key, so a new model pointing at a user fails until it is exported or listed.
NOT_EXPORTED: dict[str, str] = {
    "admin.LogEntry.user": _OPERATOR,
    "common.SupportReport.handled_by": _OPERATOR,
    "driver_zone.DriverZonePost.reviewed_by": _OPERATOR,
    "driver_zone.DriverZonePostStatusHistory.actor": _OPERATOR,
    "payments.PaymentComplaint.handled_by": _OPERATOR,
    "payments.PaymentEntitlement.granted_by": _STAFF,
    "schools.ContentReport.resolved_by": _OPERATOR,
    "schools.CourseChatReadState.user": "a read marker holding nothing beyond what the chat section shows",
    "schools.CourseDocument.verified_by": _STAFF,
    "schools.CourseEnrollment.closed_by": _STAFF,
    "schools.CourseEnrollment.created_by": _STAFF,
    "schools.CourseExam.created_by": _STAFF,
    "schools.CourseExam.examiner_signed_by": _STAFF,
    "schools.CourseExam.updated_by": _STAFF,
    "schools.CourseInstallment.created_by": _STAFF,
    "schools.CourseInstructorAssignmentHistory.changed_by": _STAFF,
    "schools.CoursePracticeHoursAddition.created_by": _STAFF,
    "schools.CourseRequirementStatus.updated_by": _STAFF,
    "schools.DrivingLesson.cancelled_by": _STAFF,
    "schools.DrivingLesson.completed_by": _STAFF,
    "schools.DrivingLesson.no_show_marked_by": _STAFF,
    "schools.DrivingLesson.scheduled_backdated_by": _STAFF,
    "schools.GeneratedDocumentSnapshot.created_by": _STAFF,
    "schools.InstructorAssignmentProposal.created_by": _STAFF,
    "schools.LessonDocumentationAuditLog.actor": _STAFF,
    "schools.LessonDocumentationReminder.recipient": _STAFF,
    "schools.LessonEntryAmendment.requested_by": _STAFF,
    "schools.LessonEntryAmendment.resolved_by": _STAFF,
    "schools.LessonOfficialEntry.created_by": _STAFF,
    "schools.LessonOfficialEntry.locked_by": _STAFF,
    "schools.LessonOfficialEntry.updated_by": _STAFF,
    "schools.LessonTeachingNote.created_by": _STAFF,
    "schools.LessonTeachingNote.updated_by": _STAFF,
    "schools.OfficeTask.created_by": _STAFF,
    "schools.SchoolAnnouncement.author": _STAFF,
    "schools.SchoolCourseOffer.verified_by": _OPERATOR,
    "schools.SchoolLead.assigned_to": _OPERATOR,
    "schools.SchoolLead.status_changed_by": _OPERATOR,
    "schools.SchoolStaffJoinRequest.reviewed_by": _STAFF,
    "schools.SchoolStaffMembership.invited_by": _STAFF,
    "schools.SchoolStaffMembershipAudit.actor": _STAFF,
    "schools.StudentLead.handled_by": _STAFF,
    "schools.TheoryAttendance.marked_by": _STAFF,
    "schools.TheorySession.created_by": _STAFF,
    "schools.TrainingCompletionCertificate.issued_by": _STAFF,
    "schools.TrainingCompletionCertificateRefusal.requested_by": _STAFF,
    "token_blacklist.OutstandingToken.user": _CREDENTIAL,
    "users.SocialAuthToken.user": _CREDENTIAL,
}


def _exported_field_names(model) -> list[str]:
    """Concrete columns of a model, minus anything that carries a credential.

    Relations are exported as their raw column, the export being a record of what exists rather than a place to walk the graph.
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
    fields = [name for name in _exported_field_names(model) if name not in section.omitted_fields]
    return list(queryset.values(*fields))


def build_user_data_export(user: User) -> dict:
    """Everything the product holds about this person, as one document."""
    # Documents and chat messages sit behind policies a learner
    # passes on `app.current_user` alone, so without this the export is empty on
    # PostgreSQL and full on SQLite, which leaves the tests green.
    set_current_user(user.pk)

    return {
        "wygenerowano": timezone.now(),
        "opis": (
            f"Twoje dane z {BRAND_NAME}. Nazwy pól są takie same jak w systemie, żeby "
            "plik dało się wczytać automatycznie. Pusta sekcja znaczy, że nie masz "
            "w niej żadnych danych."
        ),
        "czego-plik-nie-zawiera": list(NOT_IN_THE_FILE),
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
