"""Membership lookup helpers used by school panel API views.

Gates enforce capabilities, each resolving to the permission-key group the panel used before, so no gate widens or narrows.
"""

from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied

from apps.common.db_scope import scope_bootstrap, set_current_school

from ..capabilities import can_open_school_wide_documents, require_any_capability
from ..models import SchoolStaffDataScope
from ..selectors.common import active_staff_membership_queryset, build_school_lookup


def resolve_active_membership(user, school_uuid):
    """Look up an active membership in this school, or 404.

    Every school-scoped route resolves through here, so the database scope is set in one place and no route can forget it; the kwarg name may carry either identifier.
    """

    # The one read that cannot pass the policy it is about to feed: it runs
    # outside it, and inside the block, because that is where the queryset is
    # evaluated.
    with scope_bootstrap():
        membership = get_object_or_404(
            active_staff_membership_queryset(user),
            **build_school_lookup(school_uuid, "school__"),
        )

    # Row level security is scoped from the membership that was just proved,
    # never from the identifier in the URL.
    set_current_school(membership.school_id)

    return membership


def get_staff_membership_with_capabilities(user, school_uuid, capabilities, error_message):
    """Return an active school membership after checking it holds one of the
    named capabilities (``"<module>:view"``/``"<module>:manage"`` or
    ``"action:<name>"``)."""

    membership = resolve_active_membership(user, school_uuid)

    require_any_capability(membership, capabilities, error_message)

    return membership


def get_staff_list_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("staff:view",),
        "Nie masz uprawnień do przeglądania listy pracowników.",
    )


def get_staff_join_request_management_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("staff:manage",),
        "Nie masz uprawnień do zarządzania zgłoszeniami pracowników.",
    )


def get_staff_management_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("staff:manage",),
        "Nie masz uprawnień do edycji kadry.",
    )


def get_school_branch_membership(user, school_uuid):
    """Reading the branch list is reading the school's settings."""
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("settings:view",),
        "Nie masz uprawnień do przeglądania oddziałów tej szkoły.",
    )


def get_school_branch_management_membership(user, school_uuid):
    """Changing the branch structure is managing the school's settings."""
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("settings:manage",),
        "Nie masz uprawnień do zmiany struktury oddziałów tej szkoły.",
    )


def get_staff_permissions_management_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("action:manage_staff_permissions",),
        "Nie masz uprawnień do zmiany uprawnień pracowników.",
    )


def get_school_announcement_membership(user, school_uuid):
    return resolve_active_membership(user, school_uuid)


def get_school_announcement_management_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("announcements:manage",),
        "Nie masz uprawnień do zarządzania ogłoszeniami tej szkoły.",
    )


def get_school_vehicle_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("vehicles:view",),
        "Nie masz uprawnień do przeglądania pojazdów tej szkoły.",
    )


def get_school_vehicle_management_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("vehicles:manage",),
        "Nie masz uprawnień do zarządzania pojazdami tej szkoły.",
    )


def get_school_pricing_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("pricing:view",),
        "Nie masz uprawnień do przeglądania cennika tej szkoły.",
    )


def get_school_pricing_management_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("pricing:manage",),
        "Nie masz uprawnień do zarządzania cennikiem tej szkoły.",
    )


def get_school_finance_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("finances:view",),
        "Nie masz uprawnień do przeglądania finansów tej szkoły.",
    )


MANAGERIAL_REPORT_SCOPE_REASON = (
    "Podsumowanie dla całej szkoły obejmuje jej finanse, w tym reklamacje, "
    "których nie da się przypisać do oddziału, więc wymaga zakresu danych "
    "całej szkoły. Twój zakres jest węższy."
)

SETTLEMENT_SCOPE_REASON = (
    "Wypłaty i prowizje rozlicza konto u operatora płatności, które zna szkołę "
    "i nie zna jej oddziałów, więc te kwoty wymagają zakresu danych całej "
    "szkoły. Twój zakres jest węższy. Płatności swojego zakresu masz na liście "
    "w zakładce Przegląd."
)


SELLER_ACCOUNT_SCOPE_REASON = (
    "Dane firmy i rachunek wypłat należą do całej szkoły, a nie do oddziału, więc wymagają zakresu "
    "danych całej szkoły. Twój zakres jest węższy."
)


def get_school_wide_finance_membership(user, school_uuid, reason=MANAGERIAL_REPORT_SCOPE_REASON):
    """``finances:view`` plus the reach of the whole school, with a named reason.

    Payouts hang off the seller account, which knows no branches, so a page with narrowed revenue beside school-wide payouts would be worse than a refusal that says why.
    """
    membership = get_school_finance_membership(user, school_uuid)
    if membership.data_scope != SchoolStaffDataScope.SCHOOL:
        raise PermissionDenied(reason, code="school_wide_scope_required")
    return membership


def get_school_wide_finance_management_membership(user, school_uuid, reason):
    """``finances:manage`` plus the reach of the whole school, for what belongs to no branch."""
    membership = get_school_finance_management_membership(user, school_uuid)
    if membership.data_scope != SchoolStaffDataScope.SCHOOL:
        raise PermissionDenied(reason, code="school_wide_scope_required")
    return membership


def get_school_finance_management_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("finances:manage",),
        "Nie masz uprawnień do zarządzania finansami tej szkoły.",
    )


def get_school_student_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("students:view",),
        "Nie masz uprawnień do przeglądania kursantów tej szkoły.",
    )


def get_school_analytics_membership(user, school_uuid):
    """The analytics gate: `finances:view` or `reviews:view`, the pair the panel's denial screen already names.

    Not `students:view`, which for an instructor means "only mine" and cannot aggregate the school.
    """
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("finances:view", "reviews:view"),
        "Nie masz uprawnień do przeglądania analityki tej szkoły.",
    )


FUNNEL_SCOPE_REASON = (
    "Lejek pozyskania liczy wejścia na publiczny profil szkoły, a tych nie da "
    "się przypisać do oddziału ani instruktora, więc jest dostępny tylko z "
    "zakresem całej szkoły."
)


def get_school_funnel_membership(user, school_uuid):
    """The analytics gate plus the reach of the whole school, with a named reason.

    A stranger browsing the public profile belongs to no branch, so narrowing the sale while the views stayed school-wide would divide a conversion rate by the wrong number.
    """
    membership = get_school_analytics_membership(user, school_uuid)
    if membership.data_scope != SchoolStaffDataScope.SCHOOL:
        raise PermissionDenied(FUNNEL_SCOPE_REASON, code="school_wide_scope_required")
    return membership


def get_school_student_management_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("students:manage",),
        "Nie masz uprawnień do zarządzania kursantami tej szkoły.",
    )


def get_school_wide_student_management_membership(user, school_uuid):
    """The gate of the training register and the reports for the authority.

    Those documents are one per centre by law, so a narrower member is refused with the reason named rather than handed a narrowed one.
    """
    membership = get_school_student_management_membership(user, school_uuid)
    if not can_open_school_wide_documents(membership):
        raise PermissionDenied(
            "Książka ewidencji i zgłoszenia do starosty obejmują całą szkołę, więc "
            "wymagają zakresu danych całej szkoły. Twój zakres jest węższy.",
            code="school_wide_scope_required",
        )
    return membership


def get_school_document_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("documents:view",),
        "Nie masz uprawnień do przeglądania dokumentów kursantów tej szkoły.",
    )


def get_school_document_management_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("documents:manage",),
        "Nie masz uprawnień do zarządzania dokumentami kursantów tej szkoły.",
    )


def get_school_exam_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("exams:view",),
        "Nie masz uprawnień do przeglądania egzaminów kursantów tej szkoły.",
    )


def get_school_exam_management_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("exams:manage",),
        "Nie masz uprawnień do zarządzania egzaminami kursantów tej szkoły.",
    )


def get_school_lesson_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("lessons:view",),
        "Nie masz uprawnień do przeglądania lekcji tej szkoły.",
    )


def get_school_lesson_management_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("lessons:manage",),
        "Nie masz uprawnień do zarządzania lekcjami tej szkoły.",
    )


def get_school_lesson_documentation_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("action:view_lesson_documentation",),
        "Nie masz uprawnień do przeglądania dokumentacji lekcji tej szkoły.",
    )


def get_school_availability_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("availability:view",),
        "Nie masz uprawnień do przeglądania dostępności tej szkoły.",
    )


def get_school_chat_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("chat:view",),
        "Nie masz uprawnień do wiadomości tej szkoły.",
    )


def get_school_calendar_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("availability:view", "lessons:view"),
        "Nie masz uprawnień do przeglądania kalendarza tej szkoły.",
    )


def get_instructor_availability_management_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("action:manage_own_availability",),
        "Nie masz uprawnień do edycji dostępności instruktora.",
    )


def get_school_availability_management_membership(user, school_uuid):
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("action:manage_school_availability",),
        "Nie masz uprawnień do edycji dostępności szkoły.",
    )
