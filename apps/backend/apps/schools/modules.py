"""The school panel's module registry, one list for web and mobile.

Adding a module to the panel is one entry here. Web and mobile used to keep two
independent lists (``schoolAreaNavigationDefinitions.ts`` and
``features/schoolWork/sections.ts``) that had already drifted in grouping,
labels and access, so a module could be reachable on one platform and missing on
the other with nothing failing.

What lives here is what must not diverge: **which modules exist, in what order,
who can reach each one, and what it is called**. What stays per platform is
presentation and routing, the icon *identifier* is shared, the component is
resolved by each client from its own lucide package, and the route is each
platform's own (web tab hrefs, mobile route slugs).

Accessibility is evaluated here rather than described, because two modules need
predicates a flat list of keys cannot express: the operations hub is a union of
three unrelated jobs, and the school module is reachable by **every** active
member (announcements are membership-level, not permission-level).

Hiding a tile is not authorization: every route and mutation behind it is
re-guarded server-side. This registry decides what the panel offers, not what it
allows.
"""

from collections.abc import Callable, Mapping
from dataclasses import dataclass
from typing import Any

from .capabilities import (
    permissions_can_manage_student_assignments,
    permissions_have_capability as _has,
)
from .permissions import has_work_permission

WEB = "web"
MOBILE = "mobile"


@dataclass(frozen=True)
class SchoolModule:
    """One top-level area of the school panel."""

    key: str
    label: str
    description: str
    # lucide icon identifier; each client resolves it against its own package
    # (lucide-react on web, lucide-react-native on mobile).
    icon: str
    platforms: tuple[str, ...]
    is_accessible: Callable[[Mapping[str, Any] | None], bool]


def _can_reach_student_operations(permissions):
    return permissions_can_manage_student_assignments(permissions)


def _can_reach_first_lesson_planning(permissions):
    return (
        _has(permissions, "students:view")
        and _has(permissions, "lessons:view")
        and (_has(permissions, "lessons:manage") or _has(permissions, "students:manage"))
    )


def _can_reach_lesson_settlements(permissions):
    return _has(permissions, "lessons:manage") or has_work_permission(
        permissions, "canTeachLessons"
    )


def _can_reach_operations(permissions):
    return (
        _can_reach_student_operations(permissions)
        or _can_reach_first_lesson_planning(permissions)
        or _can_reach_lesson_settlements(permissions)
    )


SCHOOL_MODULES: tuple[SchoolModule, ...] = (
    SchoolModule(
        key="school",
        label="Szkoła",
        description="Dane szkoły, godziny pracy, ogłoszenia i grafiki",
        icon="Building2",
        platforms=(WEB, MOBILE),
        # Every active member reaches this one: announcements are gated by
        # membership, not by a permission, and an instructor's own schedule
        # lives here too. Mobile used to gate it on settings:view, which locked
        # instructors out of both.
        is_accessible=lambda permissions: True,
    ),
    SchoolModule(
        key="operations",
        label="Operacje",
        description="Sprawy wymagające reakcji biura lub instruktora",
        icon="ClipboardList",
        # On both platforms since the decision that lifted
        # the web-only rule. The desk reading was that three queues are worked
        # side by side, which a phone cannot lay out; what it missed is that a
        # phone is where the work is *seen* between lessons, and the queue an
        # instructor needs is one list, not three columns.
        platforms=(WEB, MOBILE),
        is_accessible=_can_reach_operations,
    ),
    SchoolModule(
        key="lessons",
        label="Lekcje",
        description="Plan jazd, historia i rozliczanie zajęć",
        icon="CalendarDays",
        platforms=(WEB, MOBILE),
        is_accessible=lambda permissions: _has(permissions, "lessons:view"),
    ),
    SchoolModule(
        key="students",
        label="Kursanci",
        description="Lista, postęp, dokumenty i egzaminy kursantów",
        icon="Users",
        platforms=(WEB, MOBILE),
        is_accessible=lambda permissions: (
            _has(permissions, "students:view")
            or _has(permissions, "documents:view")
            or _has(permissions, "exams:view")
        ),
    ),
    SchoolModule(
        key="messages",
        label="Wiadomości",
        description="Czat z kursantami szkoły",
        icon="MessageCircle",
        platforms=(WEB, MOBILE),
        is_accessible=lambda permissions: _has(permissions, "chat:view"),
    ),
    SchoolModule(
        key="staff",
        # the roster this module opens holds the office, the
        # pricing clerk and the documents clerk alongside instructors, and its
        # dashboard tile counts every active membership regardless of role
        # (``get_school_dashboard_staff``). "Instruktorzy" promised a headcount
        # the tile never measured; "Kadra" is what the rest of the product
        # already calls this same membership set (the ``canViewStaff``
        # permission label, and the mobile route/screen/KPI card all use it).
        label="Kadra",
        description="Zespół, zgłoszenia i obciążenie instruktorów",
        icon="UserCog",
        platforms=(WEB, MOBILE),
        is_accessible=lambda permissions: _has(permissions, "staff:view"),
    ),
    SchoolModule(
        key="vehicles",
        label="Pojazdy",
        description="Flota, dostępność i status pojazdów",
        icon="CarFront",
        platforms=(WEB, MOBILE),
        is_accessible=lambda permissions: _has(permissions, "vehicles:view"),
    ),
    SchoolModule(
        key="finances",
        label="Finanse",
        description="Wpłaty, rozliczenia, oferta i ceny",
        icon="WalletCards",
        platforms=(WEB, MOBILE),
        is_accessible=lambda permissions: (
            _has(permissions, "finances:view") or _has(permissions, "pricing:view")
        ),
    ),
    SchoolModule(
        key="quality",
        label="Opinie i jakość",
        description="Opinie, zdawalność i jakość obsługi",
        icon="Star",
        platforms=(WEB, MOBILE),
        is_accessible=lambda permissions: _has(permissions, "reviews:view"),
    ),
    SchoolModule(
        key="analytics",
        label="Analityka i raporty",
        description="Raporty szkoły: kursanci, jazdy, należności, dokumentacja, flota i opinie",
        icon="ChartColumn",
        # Deliberately web-only for launch: the numbers are school-wide finance
        # and quality reporting, which is desk work. Whether the instructor's own
        # subset belongs on mobile is an open question in the analytics spec, and
        # guessing it here would put a tile on a phone with nothing behind it.
        platforms=(WEB,),
        # Reporting sits on top of the modules it summarises, so reaching any of
        # them is what opens it. The spec narrows this per metric, an instructor
        # seeing only their own numbers is scope inside the module, not a
        # different door.
        is_accessible=lambda permissions: (
            _has(permissions, "reviews:view")
            or _has(permissions, "finances:view")
            or _has(permissions, "students:view")
        ),
    ),
)

SCHOOL_MODULE_KEYS = tuple(module.key for module in SCHOOL_MODULES)


def resolve_school_modules(permissions: Mapping[str, Any] | None) -> list[dict]:
    """Return the modules this permission map reaches, in registry order.

    Emitted on the session membership serializers. Each entry carries the
    platforms it belongs on, so one payload serves both clients and neither has
    to keep its own list to filter against.
    """
    return [
        {
            "key": module.key,
            "label": module.label,
            "description": module.description,
            "icon": module.icon,
            "platforms": list(module.platforms),
        }
        for module in SCHOOL_MODULES
        if module.is_accessible(permissions)
    ]
