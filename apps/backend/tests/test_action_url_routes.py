"""Every action link opens a web page and carries only the query parameters it reads.

``web_routes.json`` lists those pages; web and mobile tests check it on their own side."""

import ast
import inspect
import json
import re
from pathlib import Path
from types import SimpleNamespace
from urllib.parse import parse_qsl
from uuid import UUID

import pytest

from apps.common import panel_urls
from apps.driver_zone.choices import DriverZonePostKind, DriverZonePostStatus
from apps.driver_zone.services.legal_update_subscriptions import (
    LEGAL_UPDATE_SUBSCRIPTION_ACTION_BASE_URL,
    get_legal_update_subscription_action_url,
)
from apps.driver_zone.services.notifications import (
    DRIVER_ZONE_HUB_URL,
    get_submission_decision_action,
)
from apps.driver_zone.services.reminders import DRIVER_ZONE_REMINDER_ACTION_URL
from apps.payments.notifications.base import get_payment_checkout_url
from apps.payments.notifications.complaints import (
    get_payment_complaint_admin_url,
    get_payment_complaint_checkout_url,
)
from apps.payments.notifications.subscriptions import PAYMENT_PROFILE_URL
from apps.schools.models.choices import LessonDocumentationReminderLevel
from apps.schools.services.course_chat import _staff_chat_url, _student_chat_url
from apps.schools.services.instructor_notifications import (
    get_school_student_action_url,
    get_student_course_action_url,
)
from apps.schools.services.join_request_notifications import WORK_SCHOOL_PICKER_URL
from apps.schools.services.lesson_documentation_reminders import _documentation_action
from apps.schools.services.lesson_reminders import _lesson_url

APPS_ROOT = Path(__file__).resolve().parents[1] / "apps"
WEB_ROUTES = json.loads((Path(__file__).parent / "web_routes.json").read_text(encoding="utf-8"))
# The Django admin is served by the backend itself, not by the web router.
ADMIN_PREFIX = "/admin/"


def _route_pattern(template):
    segments = [
        "[^/]+" if segment.startswith("{") else re.escape(segment)
        for segment in template.split("/")
    ]
    return re.compile("^" + "/".join(segments) + "$")


def _route(entry):
    template, _, query = entry.partition("?")
    return _route_pattern(template), set(filter(None, query.split("&")))


ROUTES = [_route(entry) for entry in WEB_ROUTES]


def opens_a_page(url):
    path, _, query = url.split("#")[0].partition("?")
    if path.startswith(ADMIN_PREFIX):
        return True
    names = {name for name, _value in parse_qsl(query, keep_blank_values=True)}
    # A page ignores a parameter it does not read, so a renamed one lands unfiltered.
    return any(pattern.match(path) and names <= params for pattern, params in ROUTES)


school = SimpleNamespace(slug="osk-test")
# Fixed, so every xdist worker collects the same parametrized ids.
enrollment = SimpleNamespace(uuid=UUID("00000000-0000-4000-8000-000000000001"), school=school)
session = SimpleNamespace(uuid=UUID("00000000-0000-4000-8000-000000000002"))

CONSTANTS = {
    "DRIVER_ZONE_HUB_URL": DRIVER_ZONE_HUB_URL,
    "DRIVER_ZONE_REMINDER_ACTION_URL": DRIVER_ZONE_REMINDER_ACTION_URL,
    "LEGAL_UPDATE_SUBSCRIPTION_ACTION_BASE_URL": LEGAL_UPDATE_SUBSCRIPTION_ACTION_BASE_URL,
    "PAYMENT_PROFILE_URL": PAYMENT_PROFILE_URL,
    "WORK_SCHOOL_PICKER_URL": WORK_SCHOOL_PICKER_URL,
}


def _panel_url_samples():
    arguments = {"school": school, "enrollment": enrollment}
    for name, builder in inspect.getmembers(panel_urls, inspect.isfunction):
        if builder.__module__ != panel_urls.__name__:
            continue
        parameters = inspect.signature(builder).parameters
        yield name, builder(*(arguments[parameter] for parameter in parameters))


def _other_builder_samples():
    entry = SimpleNamespace(enrollment=enrollment, school=school)
    yield "_lesson_url", _lesson_url(SimpleNamespace(enrollment=enrollment))
    yield "_staff_chat_url", _staff_chat_url(enrollment)
    yield "_student_chat_url", _student_chat_url(enrollment)
    yield "get_student_course_action_url", get_student_course_action_url(enrollment)
    yield "get_school_student_action_url", get_school_student_action_url(enrollment)
    yield "get_payment_checkout_url", get_payment_checkout_url(session)
    yield "get_payment_complaint_checkout_url", get_payment_complaint_checkout_url(
        SimpleNamespace(checkout_session=session)
    )
    yield "get_payment_complaint_admin_url", get_payment_complaint_admin_url()
    yield "get_legal_update_subscription_action_url", get_legal_update_subscription_action_url(
        SimpleNamespace(
            city="Warszawa",
            license_category="B",
            legal_scope="",
            legal_impact_level="",
            important_only=True,
        )
    )
    for level in LessonDocumentationReminderLevel.values:
        yield "_documentation_action", _documentation_action(entry, level)[0]
    for kind in DriverZonePostKind.values:
        for status in DriverZonePostStatus.values:
            post = SimpleNamespace(uuid=session.uuid, kind=kind, status=status)
            yield "get_submission_decision_action", get_submission_decision_action(post)[0]
    yield from CONSTANTS.items()


BUILDER_SAMPLES = [*_panel_url_samples(), *_other_builder_samples()]
KNOWN_BUILDERS = {name for name, _url in BUILDER_SAMPLES}


@pytest.mark.parametrize(
    ("name", "url"), BUILDER_SAMPLES, ids=[name for name, _url in BUILDER_SAMPLES]
)
def test_every_link_builder_opens_a_page(name, url):
    assert opens_a_page(url), f"{name} builds {url}, which is not a web page"


def _sample_string(node):
    """The URL an expression builds, with anything computed put in as one segment."""
    if isinstance(node, ast.Constant) and isinstance(node.value, str):
        return node.value
    if isinstance(node, ast.JoinedStr):
        parts = []
        for value in node.values:
            if isinstance(value, ast.Constant):
                parts.append(value.value)
            elif isinstance(value.value, ast.Name) and value.value.id in CONSTANTS:
                parts.append(CONSTANTS[value.value.id])
            else:
                parts.append("x")
        return "".join(parts)
    return None


def _called_name(node):
    if isinstance(node, ast.Call):
        function = node.func
        return function.id if isinstance(function, ast.Name) else getattr(function, "attr", None)
    return None


def _problem(node):
    """Why this action URL expression cannot be shown to open a page, or None."""
    sample = _sample_string(node)
    if sample is not None:
        # An empty operations link means the section has no screen of its own.
        return None if sample == "" or opens_a_page(sample) else f"{sample!r} is not a web page"
    if isinstance(node, ast.Name):
        # A variable named for what it carries is checked where it is assigned.
        return None if node.id in CONSTANTS or node.id == "action_url" else f"unknown {node.id}"
    if _called_name(node) in KNOWN_BUILDERS:
        return None
    if isinstance(node, ast.Subscript) and isinstance(node.slice, ast.Constant):
        # The demo seed's own loop, which reads back entries checked in its list.
        return None if node.slice.value == "action_url" else "unknown subscript"
    return f"unknown expression {ast.dump(node)[:80]}"


def _action_url_sites(tree):
    for node in ast.walk(tree):
        if isinstance(node, ast.keyword) and node.arg == "action_url":
            yield node.value
        elif isinstance(node, ast.Dict):
            for key, value in zip(node.keys, node.values, strict=True):
                if isinstance(key, ast.Constant) and key.value in {"action_url", "actionUrl"}:
                    yield value
        elif isinstance(node, ast.Assign):
            for target in node.targets:
                names = target.elts if isinstance(target, ast.Tuple) else [target]
                if any(isinstance(name, ast.Name) and name.id == "action_url" for name in names):
                    yield node.value


def test_every_action_url_site_opens_a_page():
    problems = []
    for path in sorted(APPS_ROOT.rglob("*.py")):
        # A model declares the field; it builds no link.
        if "migrations" in path.parts or "models" in path.parts:
            continue
        tree = ast.parse(path.read_text(encoding="utf-8"))
        for node in _action_url_sites(tree):
            problem = _problem(node)
            if problem:
                problems.append(f"{path.relative_to(APPS_ROOT.parent)}:{node.lineno} {problem}")
    assert problems == []


@pytest.mark.parametrize(
    "expression",
    [
        '"/strefa-kierowcy/moje-zgloszenia"',
        'f"/moje-kursy/{enrollment.uuid}/nieistniejaca"',
        '"/platnosci/reklamacje?stan=NEW"',
        '"/profil/platnosci?status=NEW"',
        "UNREGISTERED_URL",
        "unregistered_builder(enrollment)",
    ],
)
def test_a_link_nobody_can_show_opens_a_page_is_reported(expression):
    assert _problem(ast.parse(expression, mode="eval").body) is not None
