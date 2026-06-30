import pytest
from django.core.exceptions import ValidationError

from apps.schools.models import DrivingSchool


@pytest.mark.django_db
def test_documentation_workflow_defaults():
    school = DrivingSchool.objects.create(name="OSK Test", city="Kraków")
    assert school.documentation_workflow_enabled is True
    assert school.documentation_reminder_hours == 72
    assert school.documentation_escalation_hours == 168


@pytest.mark.django_db
def test_escalation_must_exceed_reminder():
    school = DrivingSchool.objects.create(
        name="OSK Test 2",
        city="Kraków",
        documentation_reminder_hours=100,
        documentation_escalation_hours=50,
    )
    with pytest.raises(ValidationError):
        school.full_clean()
