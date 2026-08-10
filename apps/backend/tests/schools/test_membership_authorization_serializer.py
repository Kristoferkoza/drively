"""ABAC-01 slice 6 (expand), session serializer emits resolved authorization.

``SchoolMembershipSerializer`` / ``SchoolMembershipDetailSerializer`` now emit
``roleAttributes``, ``roleLabel`` and ``capabilities`` alongside the raw
``permissions`` dict. The values are derived server-side from the same
permissions; clients keep their local derivation until the contract slice. This
pins the role label to the web heuristic and the emitted shape to the resolvers.
"""

import pytest

from apps.schools.capabilities import resolve_capabilities
from apps.schools.modules import SCHOOL_MODULE_KEYS, resolve_school_modules
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    resolve_role_label,
)
from apps.schools.serializers.membership import (
    SchoolMembershipDetailSerializer,
    SchoolMembershipSerializer,
)
from tests.helpers.schools import create_school, create_user

# permission map -> expected Polish role label. Mirrors the web heuristic
# getMembershipAccessLabel (work-permissions/utils.ts); the web test pins the
# same table on the client side.
_MANAGER_ONLY = {**EMPTY_WORK_PERMISSIONS, "canManageStaff": True}
_OFFICE_ONLY = {**EMPTY_WORK_PERMISSIONS, "canManageStudents": True}
_LABEL_CASES = [
    (MANAGER_WORK_PERMISSIONS, "Pełny dostęp"),  # all keys -> full access (owner)
    (_MANAGER_ONLY, "Manager"),
    (_OFFICE_ONLY, "Biuro"),
    (INSTRUCTOR_WORK_PERMISSIONS, "Instruktor"),
    (EMPTY_WORK_PERMISSIONS, "Dostęp niestandardowy"),
    (None, "Dostęp niestandardowy"),
]


@pytest.mark.parametrize("permissions,expected", _LABEL_CASES)
def test_resolve_role_label_matches_web_heuristic(permissions, expected):
    assert resolve_role_label(permissions) == expected


def test_office_label_precedence_below_manager():
    """A membership that is both manager and office resolves to Manager (the web
    precedence owner > manager > office > instructor)."""
    both = {**EMPTY_WORK_PERMISSIONS, "canManageStaff": True, "canManageStudents": True}
    assert resolve_role_label(both) == "Manager"


@pytest.mark.django_db
def test_membership_serializer_emits_resolved_authorization():
    membership = _membership(MANAGER_WORK_PERMISSIONS)
    data = SchoolMembershipSerializer(membership).data

    # Additive: the raw permissions dict is still emitted unchanged.
    assert data["permissions"]["canManageLessons"] is True
    assert data["roleLabel"] == "Pełny dostęp"
    assert data["roleAttributes"] == {
        "isOwner": True,
        "isManager": True,
        "isOffice": True,
        "isInstructor": True,
    }
    # capabilities is exactly the resolver output, parity with the schema.
    assert data["capabilities"] == resolve_capabilities(MANAGER_WORK_PERMISSIONS)
    assert data["capabilities"]["modules"]["lessons"]["view"] is True


@pytest.mark.django_db
def test_membership_serializer_instructor_scoped_capabilities():
    membership = _membership(INSTRUCTOR_WORK_PERMISSIONS)
    data = SchoolMembershipSerializer(membership).data

    assert data["roleLabel"] == "Instruktor"
    assert data["roleAttributes"]["isInstructor"] is True
    assert data["roleAttributes"]["isManager"] is False
    # An instructor can view lessons but not manage staff, resolved server-side.
    assert data["capabilities"]["modules"]["lessons"]["view"] is True
    assert data["capabilities"]["modules"]["staff"]["manage"] is False


@pytest.mark.django_db
def test_membership_serializer_emits_the_module_registry():
    """SHELL-01: the panel's tiles ride the same payload as the capabilities.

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
        assert module["label"] and module["icon"] and module["platforms"]


def _membership(permissions, email="session-authz@example.com"):
    from apps.schools.models import SchoolStaffMembership

    return SchoolStaffMembership.objects.create(
        user=create_user(email),
        school=create_school("OSK Authz"),
        permissions=permissions,
    )


@pytest.mark.django_db
def test_a_school_without_an_e_mail_still_serialises(settings):
    """L26-KON-01: the model allows a blank address, so the panel must too.

    `DrivingSchool.email` is `blank=True` and the settings form saves an empty
    value, but the school centre schema required a valid address. Clearing the
    field in settings therefore threw in the access gate of every school
    subpage at once, and the panel that made the change could not undo it. This
    is the serializer half of that contract; the schema half is in
    `apps/web/tests/schools/school-details-contract.test.ts`.
    """

    membership = _membership(MANAGER_WORK_PERMISSIONS, email="blank-school@example.com")
    membership.school.email = ""
    membership.school.save(update_fields=["email"])

    data = SchoolMembershipDetailSerializer(membership).data

    # Empty string, not null and not an omitted key: the web union accepts
    # exactly `z.email()` or `''`, and any third shape breaks it again.
    assert data["email"] == ""
