"""The data step of 0130: blank plates get a placeholder the reverse can undo exactly."""

import importlib
from types import SimpleNamespace

import pytest
from django.apps import apps

from apps.schools.models import SchoolVehicle
from tests.helpers.schools import create_school, create_vehicle, get_category

pytestmark = pytest.mark.django_db

MIGRATION = importlib.import_module("apps.schools.migrations.0130_vehicle_registration_required")
EDITOR = SimpleNamespace(connection=SimpleNamespace(alias="default"))


def test_blank_plates_get_a_placeholder_and_the_reverse_clears_only_those():
    category = get_category("B")
    blank_a = create_vehicle(create_school("OSK Migracja A"), category, registration_number="")
    blank_b = create_vehicle(create_school("OSK Migracja B"), category, registration_number="")
    typed = create_vehicle(create_school("OSK Migracja C"), category, registration_number="BRAK-1")

    MIGRATION.fill_blank_registrations(apps, EDITOR)

    assert SchoolVehicle.objects.get(pk=blank_a.pk).registration_number == f"BRAK-{blank_a.pk}"
    assert SchoolVehicle.objects.get(pk=blank_b.pk).registration_number == f"BRAK-{blank_b.pk}"
    assert SchoolVehicle.objects.get(pk=typed.pk).registration_number == "BRAK-1"

    MIGRATION.clear_placeholder_registrations(apps, EDITOR)

    assert SchoolVehicle.objects.get(pk=blank_a.pk).registration_number == ""
    assert SchoolVehicle.objects.get(pk=blank_b.pk).registration_number == ""
    # Typed by a school, not written by the migration, unless the id happens to be 1.
    if typed.pk != 1:
        assert SchoolVehicle.objects.get(pk=typed.pk).registration_number == "BRAK-1"
