"""Classification decides reads and fails closed; pinned at the policy,
since the rules hold wherever a tagged resource is serialized.
"""

from itertools import count

import pytest

from apps.schools.models import (
    CourseDocument,
    CoursePayment,
    DataSensitivity,
    SchoolStaffMembership,
)
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.sensitivity import (
    can_read_sensitivity,
    get_model_sensitivity,
    readable_fields,
)
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


_sequence = count()


def _membership(permissions, **attributes):
    unique = next(_sequence)
    return create_membership(
        create_user(f"sensitivity-{unique}@example.com"),
        create_school(f"OSK Klasyfikacja {unique}"),
        permissions,
        **attributes,
    )


def test_operational_and_public_add_no_second_gate():
    """They are readable to whoever the module gate already admitted."""
    instructor = _membership(INSTRUCTOR_WORK_PERMISSIONS)

    assert can_read_sensitivity(instructor, DataSensitivity.OPERATIONAL)
    assert can_read_sensitivity(instructor, DataSensitivity.PUBLIC)


def test_financial_needs_the_finance_capability():
    """Operational access to a school never implies access to its money."""
    instructor = _membership(INSTRUCTOR_WORK_PERMISSIONS)
    manager = _membership(MANAGER_WORK_PERMISSIONS)

    assert not can_read_sensitivity(instructor, DataSensitivity.FINANCIAL)
    assert can_read_sensitivity(manager, DataSensitivity.FINANCIAL)


def test_personal_needs_the_owning_modules_view_capability():
    """Personal data is opened by the module that holds it and nothing else,
    so asking without naming a module answers no.
    """
    office = _membership({**EMPTY_WORK_PERMISSIONS, "canManageStudents": True})
    owner = _membership(MANAGER_WORK_PERMISSIONS)

    assert not hasattr(office, "is_office")
    assert not can_read_sensitivity(office, DataSensitivity.PERSONAL)
    assert not can_read_sensitivity(owner, DataSensitivity.PERSONAL)
    assert can_read_sensitivity(owner, DataSensitivity.PERSONAL, module="students")


def test_personal_is_open_through_the_owning_modules_view_capability():
    """Someone who administers documents reads their personal data."""
    manager = _membership(MANAGER_WORK_PERMISSIONS)

    assert can_read_sensitivity(manager, DataSensitivity.PERSONAL, module="documents")


def test_personal_is_closed_without_office_owner_or_that_module():
    """Holding *a* module never opens the personal data of *another* one."""
    instructor = _membership(INSTRUCTOR_WORK_PERMISSIONS)

    assert not can_read_sensitivity(instructor, DataSensitivity.PERSONAL)
    assert not can_read_sensitivity(instructor, DataSensitivity.PERSONAL, module="staff")
    assert not can_read_sensitivity(instructor, DataSensitivity.PERSONAL, module="finances")


def test_the_instructor_preset_does_reach_document_personal_data():
    """The instructor preset carries ``canViewDocuments``, so an instructor reads the documents
    module's personal data; classification inherits that grant, it does not widen it.
    """
    instructor = _membership(INSTRUCTOR_WORK_PERMISSIONS)

    assert can_read_sensitivity(instructor, DataSensitivity.PERSONAL, module="documents")


def test_personal_without_a_named_module_falls_back_to_standing_alone():
    """No module means no module capability to lean on, not a free pass."""
    instructor = _membership(INSTRUCTOR_WORK_PERMISSIONS)

    assert not can_read_sensitivity(instructor, DataSensitivity.PERSONAL, module=None)


def test_policy_fails_closed_on_a_missing_subject_or_unknown_level():
    manager = _membership(MANAGER_WORK_PERMISSIONS)

    assert not can_read_sensitivity(None, DataSensitivity.PUBLIC)
    assert not can_read_sensitivity(manager, "TOP_SECRET")


def test_sensitive_entities_carry_their_tag():
    assert get_model_sensitivity(CoursePayment) == DataSensitivity.FINANCIAL
    assert get_model_sensitivity(CourseDocument) == DataSensitivity.PERSONAL


def test_an_untagged_entity_reads_as_operational():
    """Default has to be the harmless one, or every new model is a leak."""
    assert get_model_sensitivity(SchoolStaffMembership) == DataSensitivity.OPERATIONAL


def test_mixed_entities_drop_the_fields_the_subject_cannot_read():
    instructor = _membership(INSTRUCTOR_WORK_PERMISSIONS)
    field_map = {
        "progress": DataSensitivity.OPERATIONAL,
        "paid_amount": DataSensitivity.FINANCIAL,
        "document_number": DataSensitivity.PERSONAL,
    }

    assert readable_fields(instructor, field_map) == {"progress"}
    assert readable_fields(
        _membership(MANAGER_WORK_PERMISSIONS), field_map, module="documents"
    ) == {"progress", "paid_amount", "document_number"}
