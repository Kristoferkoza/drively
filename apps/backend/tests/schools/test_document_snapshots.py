"""L26-DOC-04 — history of generated documents.

A printout is rendered from current data, which cannot answer "which version did
the student get". These tests pin that a version is recorded once, that an
unchanged document does not create noise, and that a changed one does.
"""

from datetime import date

import pytest

from apps.schools.models import (
    CourseEnrollment,
    GeneratedDocumentSnapshot,
    SchoolStaffMembership,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from apps.schools.services.document_snapshots import (
    build_document_history,
    payload_hash,
    record_document_snapshot,
)
from tests.helpers.schools import create_school, create_user

pytestmark = pytest.mark.django_db


def _enrollment(school, slug="a"):
    return CourseEnrollment.objects.create(
        user=create_user(f"snapshot-{slug}-{school.pk}@example.com"),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )


def _user(school):
    return SchoolStaffMembership.objects.create(
        user=create_user(f"snapshot-manager-{school.pk}@example.com"),
        school=school,
        position="Kierownik",
        permissions=MANAGER_WORK_PERMISSIONS,
    ).user


def test_generating_the_same_document_twice_records_one_version():
    """A page refresh is not an audit event."""
    school = create_school("OSK Snapshoty")
    enrollment = _enrollment(school)
    payload = {"number": "1/2026", "hours": 30}

    record_document_snapshot(enrollment, kind="contract", payload=payload)
    record_document_snapshot(enrollment, kind="contract", payload=payload)

    assert GeneratedDocumentSnapshot.objects.filter(enrollment=enrollment).count() == 1


def test_a_changed_document_records_a_new_version():
    school = create_school("OSK Snapshoty Zmiana")
    enrollment = _enrollment(school, "b")

    record_document_snapshot(enrollment, kind="contract", payload={"hours": 30})
    record_document_snapshot(enrollment, kind="contract", payload={"hours": 32})

    assert GeneratedDocumentSnapshot.objects.filter(enrollment=enrollment).count() == 2


def test_the_hash_ignores_key_order_but_not_values():
    """Two renderings of the same data must compare equal."""
    assert payload_hash({"a": 1, "b": 2}) == payload_hash({"b": 2, "a": 1})
    assert payload_hash({"a": 1}) != payload_hash({"a": 2})


def test_the_history_names_who_generated_each_version():
    school = create_school("OSK Snapshoty Autor")
    enrollment = _enrollment(school, "c")
    user = _user(school)

    record_document_snapshot(
        enrollment,
        kind="completionCertificate",
        payload={"number": "1/2026"},
        template_version="uklad roboczy v1",
        user=user,
    )

    history = build_document_history(enrollment)
    entry = history["entries"][0]
    assert entry["kind"] == "completionCertificate"
    assert entry["templateVersion"] == "uklad roboczy v1"
    assert len(entry["payloadHash"]) == 12
    assert entry["createdByName"]
