"""Membership lookup helpers used by school panel API views.

Panel gates enforce capabilities rather than raw permission-key
groups. Each capability resolves to the same ``*_PERMISSION_KEYS`` group the
panel used before, so this is exact parity, no gate widens or narrows.
"""

from django.shortcuts import get_object_or_404
from rest_framework.exceptions import PermissionDenied

from apps.common.db_scope import scope_bootstrap, set_current_school

from ..capabilities import require_any_capability
from ..models.choices import SchoolStaffDataScope
from ..selectors.common import active_staff_membership_queryset, build_school_lookup


def resolve_active_membership(user, school_uuid):
    """Look up an active membership in this school, or 404.

    Every school-scoped route resolves through here, so the database scope is
    set in exactly one place and no route can forget it.

    The URL kwarg keeps the name ``school_uuid`` across ~90 views; the value it
    carries may be either identifier.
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


def get_school_settings_membership_for_branches(user, school_uuid, manage=True):
    """Gate for branch management.

    Reading the branch list is part of reading settings; changing the school's
    structure is part of managing them.
    """
    if manage:
        return get_staff_membership_with_capabilities(
            user,
            school_uuid,
            ("settings:manage",),
            "Nie masz uprawnień do zmiany struktury oddziałów tej szkoły.",
        )

    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("settings:view",),
        "Nie masz uprawnień do przeglądania oddziałów tej szkoły.",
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
    "Raport zarządczy obejmuje finanse całej szkoły, w tym wypłaty i "
    "reklamacje, których nie da się przypisać do oddziału, więc wymaga "
    "zakresu danych całej szkoły. Twój zakres jest węższy."
)

SETTLEMENT_SCOPE_REASON = (
    "Wypłaty i prowizje rozlicza konto u operatora płatności, które zna szkołę "
    "i nie zna jej oddziałów, więc te kwoty wymagają zakresu danych całej "
    "szkoły. Twój zakres jest węższy. Płatności swojego zakresu masz na liście "
    "w zakładce Przegląd."
)


def get_school_wide_finance_membership(user, school_uuid, reason=MANAGERIAL_REPORT_SCOPE_REASON):
    """``finances:view`` plus the reach of the whole school, with a named reason.

    Half of what these surfaces state cannot be narrowed at all: refunds,
    complaints and payouts hang off the payment operator's seller account,
    which knows the school and nothing about its branches. Handing a
    branch-scoped member a page whose revenue was narrowed and whose payouts
    were not would be worse than refusing it, because nothing on the page says
    which half is which. Their own branch's payments stay readable on the
    finance list, which does narrow (``selectors/finances.py``).

    The managerial report was the first surface to take this gate and the
    settlement detail is the second. The finance overview keeps serving every
    ``finances:view`` holder and drops its settlement block instead, so the
    narrowed half survives without the school-wide half beside it. The
    analytics reports narrow their rows instead, except the discovery funnel,
    which takes this same shape for the same reason
    (``get_school_funnel_membership``).

    Same shape as the training register's gate: the reason is named rather
    than the document quietly reduced. The rule is in
    ``docs/features/finances.md``.
    """
    membership = get_school_finance_membership(user, school_uuid)
    if membership.data_scope != SchoolStaffDataScope.SCHOOL:
        raise PermissionDenied(reason)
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
    """`students:view` means "only my students" for an
    instructor, so it cannot be the gate for reports that aggregate the
    whole school. `finances:view`/`reviews:view` are the two capabilities
    the panel's own denial screen already names for this section
    (`areaDenial.ts`'s `section:analytics` entry)."""
    return get_staff_membership_with_capabilities(
        user,
        school_uuid,
        ("finances:view", "reviews:view"),
        "Nie masz uprawnień do przeglądania analityki tej szkoły.",
    )


FUNNEL_SCOPE_REASON = (
    "Lejek pozyskania liczy wejścia na publiczny profil szkoły, a tych nikt nie "
    "przypisuje do oddziału ani do instruktora, więc nie da się ich zawęzić do "
    "Twojego zakresu danych. Zawęziłaby się wyłącznie sprzedaż, a konwersja "
    "liczona z dwóch różnych zakresów podawałaby nieprawdę. Pozostałe raporty "
    "analityki pokazują liczby Twojego zakresu."
)


def get_school_funnel_membership(user, school_uuid):
    """The analytics gate plus the reach of the whole school, with a named reason.

    Every other report in this module narrows its rows to the reader's reach.
    This one cannot: it counts sessions on the school's public profile, and a
    stranger browsing it belongs to no branch and no instructor. Narrowing the
    sale at the end of the funnel while the views at the top stayed school-wide
    would leave a conversion rate divided by the wrong number, with nothing on
    the page saying so.

    Same shape and the same reasoning as
    ``get_school_wide_finance_membership``: the reason is named rather than the
    report quietly reduced.
    """
    membership = get_school_analytics_membership(user, school_uuid)
    if membership.data_scope != SchoolStaffDataScope.SCHOOL:
        raise PermissionDenied(FUNNEL_SCOPE_REASON)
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

    ``students:manage`` plus the reach of the whole school: those documents are
    one per centre by law, so a member scoped narrower is refused with the
    reason named rather than handed a narrowed document (the ruling and
    its reason are in ``docs/features/school-students.md``).
    """
    membership = get_school_student_management_membership(user, school_uuid)
    if membership.data_scope != SchoolStaffDataScope.SCHOOL:
        raise PermissionDenied(
            "Książka ewidencji i zgłoszenia do starosty obejmują całą szkołę, więc "
            "wymagają zakresu danych całej szkoły. Twój zakres jest węższy."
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
