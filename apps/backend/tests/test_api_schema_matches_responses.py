"""The schema checked against the rendered JSON of three endpoints in both directions: a
promised field missing from the response breaks the client, an unmentioned extra field is
drift nobody notices until it is renamed.
"""

import json
from datetime import datetime, time

import jsonschema
import pytest
from django.test import override_settings
from django.utils import timezone
from drf_spectacular.generators import SchemaGenerator
from rest_framework.test import APIClient

from apps.licensing.models import LicenseCategory
from apps.schools.models import DrivingSchool, SchoolCourseOffer
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_user
from tests.schools.lessons.test_student_calendar import (
    _create_student_calendar_fixture,
    create_driving_lesson,
    get_next_available_lesson_start,
)

pytestmark = pytest.mark.django_db

MAX_REF_DEPTH = 40


@pytest.fixture(scope="module")
def document():
    return SchemaGenerator().get_schema(request=None, public=True)


def dereference(node, components, depth=0):
    """Inline every `$ref` so the payload validates without a resolver; depth-limited, so a
    self-referencing component is cut instead of recursing forever.
    """

    if depth > MAX_REF_DEPTH:
        return {}
    if isinstance(node, dict):
        if "$ref" in node:
            name = node["$ref"].rsplit("/", 1)[-1]
            return dereference(components.get(name, {}), components, depth + 1)
        resolved = {key: dereference(value, components, depth + 1) for key, value in node.items()}
        return as_json_schema(resolved)
    if isinstance(node, list):
        return [dereference(item, components, depth + 1) for item in node]
    return node


def as_json_schema(node):
    """Translate OpenAPI 3.0's `nullable: true` into JSON Schema's `["type", "null"]`,
    or every nullable field reads as a mismatch.
    """

    if not node.pop("nullable", False):
        return node
    declared = node.get("type")
    if isinstance(declared, str):
        node["type"] = [declared, "null"]
        return node
    # A nullable nested object is rendered as `allOf` around a reference, which
    # has no `type` to widen, so the whole node becomes "this, or nothing".
    return {"anyOf": [node, {"type": "null"}]}


def declared_response_schema(document, method, path, status_code):
    operation = document["paths"][path][method]
    responses = operation["responses"]
    assert str(status_code) in responses, sorted(responses)
    content = responses[str(status_code)].get("content")
    assert content, f"{method.upper()} {path} declares {status_code} without a body"
    schema = next(iter(content.values()))["schema"]
    return dereference(schema, document.get("components", {}).get("schemas", {}))


def assert_matches(document, response, *, method, path, status_code):
    assert response.status_code == status_code, response.content[:400]
    schema = declared_response_schema(document, method, path, status_code)
    payload = json.loads(response.content)

    jsonschema.validate(instance=payload, schema=schema)
    undeclared_keys(payload, schema)


def undeclared_keys(payload, schema):
    """Fields the response sends and the schema never mentions:
    jsonschema is silent about extra properties.
    """

    if schema.get("type") == "array":
        for item in payload:
            undeclared_keys(item, schema.get("items", {}))
        return
    if not isinstance(payload, dict):
        return

    properties = schema.get("properties")
    if not properties:
        return
    extra = sorted(set(payload) - set(properties))
    assert not extra, f"response carries fields the schema does not declare: {extra}"

    for key, value in payload.items():
        if isinstance(value, dict | list):
            undeclared_keys(value, properties.get(key, {}))


@pytest.fixture
def catalogue():
    school = DrivingSchool.objects.create(
        name="OSK Kontraktowa",
        city="Warszawa",
        email="kontrakt@example.com",
        latitude=52.2297,
        longitude=21.0122,
    )
    SchoolCourseOffer.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        base_price=4000,
    )
    return school


@override_settings(FEATURE_MARKETPLACE=True)
def test_the_funnel_beacon_answers_the_shape_it_declares(document, catalogue):
    """The audit's first example: "No response body" over a body."""

    response = APIClient().post(
        "/api/v1/schools/public/funnel-events/",
        {"eventType": "SEARCH_RESULTS", "sessionKey": "sesja-kontraktowa-1"},
        format="json",
    )

    assert_matches(
        document,
        response,
        method="post",
        path="/api/v1/schools/public/funnel-events/",
        status_code=201,
    )


def test_the_navigation_state_answers_the_shape_it_declares(document):
    """The audit's second example: four fields nobody had written down."""

    client = authenticated_client(create_user("nav-contract@example.com"))

    response = client.get("/api/v1/dashboard/nav/")

    assert_matches(
        document,
        response,
        method="get",
        path="/api/v1/dashboard/nav/",
        status_code=200,
    )


@override_settings(FEATURE_MARKETPLACE=True)
def test_the_public_search_answers_the_shape_it_declares(document, catalogue):
    """The busiest public read, parsed by both clients."""

    response = APIClient().get("/api/v1/schools/search/?city=warszawa")

    assert_matches(
        document,
        response,
        method="get",
        path="/api/v1/schools/search/",
        status_code=200,
    )


def _panel_and_learner():
    """A school with a manager, a learner and one scheduled lesson, for both sides of the panel."""

    student, school, enrollment, instructor, vehicle, category, _slot = (
        _create_student_calendar_fixture()
    )
    manager = create_user("schema-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    slot_date = get_next_available_lesson_start(days_ahead=2).date()
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        vehicle=vehicle,
        category=category,
        starts_at=timezone.make_aware(datetime.combine(slot_date, time(12, 0))),
        ends_at=timezone.make_aware(datetime.combine(slot_date, time(13, 0))),
        practice_units=1,
    )
    return student, school, enrollment, manager, slot_date


def test_the_panel_student_list_answers_the_shape_it_declares(document):
    """The densest panel read: forty-six method fields used to be described as strings."""

    _student, school, _enrollment, manager, _slot_date = _panel_and_learner()

    response = authenticated_client(manager).get(
        f"/api/v1/schools/memberships/{school.uuid}/students/"
    )

    assert_matches(
        document,
        response,
        method="get",
        path="/api/v1/schools/memberships/{school_uuid}/students/",
        status_code=200,
    )


@pytest.mark.parametrize("endpoint", ["range", "bookable-days"])
def test_the_learner_calendar_answers_the_shape_it_declares(document, endpoint):
    """The learner's calendar carries the lesson flags the clients branch on, and the picker its days."""

    student, _school, enrollment, _manager, slot_date = _panel_and_learner()

    response = authenticated_client(student).get(
        f"/api/v1/schools/my-courses/{enrollment.uuid}/calendar/{endpoint}/",
        {"dateFrom": timezone.localdate().isoformat(), "dateTo": slot_date.isoformat()},
    )

    assert_matches(
        document,
        response,
        method="get",
        path=f"/api/v1/schools/my-courses/{{course_uuid}}/calendar/{endpoint}/",
        status_code=200,
    )
