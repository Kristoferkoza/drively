"""The session serializers emit ``dataScope`` and ``capabilities`` resolved server-side next to
``permissions``; this pins the shape to the resolvers and the absence of an inferred role.
"""

import pytest

from apps.schools.capabilities import resolve_capabilities
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.modules import SCHOOL_MODULE_KEYS, resolve_school_modules
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
)
from apps.schools.serializers.membership import (
    SchoolMembershipDetailSerializer,
    SchoolMembershipSerializer,
)
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)


@pytest.mark.django_db
def test_membership_serializer_emits_resolved_authorization():
    membership = _membership(MANAGER_WORK_PERMISSIONS)
    data = SchoolMembershipSerializer(membership).data

    # Additive: the raw permissions dict is still emitted unchanged.
    assert data["permissions"]["canManageLessons"] is True
    # roleLabel and roleAttributes are gone: both were a role inferred from
    # this same map, and the panel renders the stored scope instead.
    assert "roleLabel" not in data
    assert "roleAttributes" not in data
    assert data["dataScope"] == SchoolStaffDataScope.SCHOOL
    # capabilities is exactly the resolver output, parity with the schema.
    assert data["capabilities"] == resolve_capabilities(MANAGER_WORK_PERMISSIONS)
    assert data["capabilities"]["modules"]["lessons"]["view"] is True


@pytest.mark.django_db
def test_membership_serializer_instructor_scoped_capabilities():
    membership = _membership(INSTRUCTOR_WORK_PERMISSIONS)
    data = SchoolMembershipSerializer(membership).data

    assert data["dataScope"] == SchoolStaffDataScope.OWN
    # An instructor can view lessons but not manage staff, resolved server-side.
    assert data["capabilities"]["modules"]["lessons"]["view"] is True
    assert data["capabilities"]["modules"]["staff"]["manage"] is False


@pytest.mark.django_db
def test_membership_serializer_emits_the_module_registry():
    """The panel's tiles ride the same payload as the capabilities.

        The clients keep no module list of their own, so this is the whole contract
    , order included, because the tile order is the registry's answer.
    """
    manager = SchoolMembershipSerializer(_membership(MANAGER_WORK_PERMISSIONS)).data

    assert manager["modules"] == resolve_school_modules(MANAGER_WORK_PERMISSIONS)
    assert [module["key"] for module in manager["modules"]] == list(SCHOOL_MODULE_KEYS)

    instructor = SchoolMembershipSerializer(
        _membership(INSTRUCTOR_WORK_PERMISSIONS, email="instructor-modules@example.com")
    ).data
    keys = [module["key"] for module in instructor["modules"]]

    assert "lessons" in keys
    assert "staff" not in keys
    # Every entry carries what a client needs to draw it and nothing it decides.
    for module in instructor["modules"]:
        assert module["label"]
        assert module["icon"]
        assert module["platforms"]


def _membership(permissions, email="session-authz@example.com"):

    return create_membership(
        create_user(email),
        create_school("OSK Authz"),
        permissions,
    )


@pytest.mark.django_db
def test_a_school_without_an_e_mail_still_serialises(settings):
    """The model allows a blank school e-mail, so the serializer does too; the web schema half is in
    `apps/web/tests/schools/school-details-contract.test.ts`.
    """

    membership = _membership(MANAGER_WORK_PERMISSIONS, email="blank-school@example.com")
    membership.school.email = ""
    membership.school.save(update_fields=["email"])

    data = SchoolMembershipDetailSerializer(membership).data

    # Empty string, not null and not an omitted key: the web union accepts
    # exactly `z.email()` or `''`, and any third shape breaks it again.
    assert data["email"] == ""
