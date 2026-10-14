"""The data step of 0137: certificates issued before freezing keep what they printed."""

import importlib
from datetime import date
from types import SimpleNamespace

import pytest
from django.apps import apps
from django.utils import timezone

from apps.schools.models import CourseEnrollment, TrainingCompletionCertificate
from apps.users.models import User
from tests.helpers.schools import create_enrollment, create_school, create_user

pytestmark = pytest.mark.django_db

MIGRATION = importlib.import_module(
    "apps.schools.migrations.0137_trainingcompletioncertificate_issued_details"
)
EDITOR = SimpleNamespace(connection=SimpleNamespace(alias="default"))


def _certificate(school, email, number, issued_by=None):
    enrollment = create_enrollment(
        user=create_user(email, first_name="Lena", last_name="K"),
        school=school,
        category="B",
        course_label="Standardowy",
        started_at=date(2026, 1, 10),
    )
    return TrainingCompletionCertificate.objects.create(
        enrollment=enrollment,
        school=school,
        number=number,
        issued_at=timezone.now(),
        issued_by=issued_by,
    )


def test_the_backfill_freezes_the_live_details_and_a_deleted_accounts_real_identity():
    school = create_school("OSK Migracja Zaswiadczen")
    manager = create_user("migracja-kierownik@example.com", first_name="Ewa", last_name="Kierownik")
    live = _certificate(school, "migracja-live@example.com", "1/2026", issued_by=manager)
    deleted = _certificate(school, "migracja-usuniete@example.com", "2/2026")
    CourseEnrollment.objects.filter(pk=deleted.enrollment_id).update(
        student_name="Anna Usunieta", student_birth_date=date(2004, 5, 6)
    )
    User.objects.filter(pk=deleted.enrollment.user_id).update(
        first_name="Konto", last_name="usunięte", anonymized_at=timezone.now()
    )

    MIGRATION.freeze_issued_details(apps, EDITOR)

    live.refresh_from_db()
    deleted.refresh_from_db()
    assert live.issued_details == {
        "issuedByName": "Ewa Kierownik",
        "school": {
            "name": "OSK Migracja Zaswiadczen",
            "city": school.city,
            "street": school.street,
            "registryNumber": school.registry_number,
        },
        "student": {"fullName": "Lena K", "birthDate": None},
        "training": {
            "category": "B",
            "courseLabel": "Standardowy",
            "startedAt": "2026-01-10",
            "closedAt": None,
        },
    }
    assert deleted.issued_details["issuedByName"] == ""
    assert deleted.issued_details["student"] == {
        "fullName": "Anna Usunieta",
        "birthDate": "2004-05-06",
    }
