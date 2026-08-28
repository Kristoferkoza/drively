import pytest
from django.core.exceptions import ValidationError
from django.db import IntegrityError, transaction

from apps.schools.models import Branch
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.services.branches import DEFAULT_BRANCH_NAME, ensure_default_branch
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def test_ensure_default_branch_copies_school_address():
    """The default branch inherits the school's address, same field-copy the
    0062 backfill migration performs for existing schools."""
    school = create_school("OSK Oddziały")

    branch = ensure_default_branch(school)

    assert branch.is_default is True
    assert branch.school == school
    assert branch.name == DEFAULT_BRANCH_NAME
    assert branch.street == school.street
    assert branch.postal_code == school.postal_code
    assert branch.city == school.city
    assert branch.latitude == school.latitude
    assert branch.longitude == school.longitude


def test_ensure_default_branch_is_idempotent():
    school = create_school("OSK Idempotent")

    first = ensure_default_branch(school)
    second = ensure_default_branch(school)

    assert first.pk == second.pk
    assert school.branches.count() == 1


def test_school_cannot_have_two_default_branches():
    school = create_school("OSK Dwa domyślne")
    ensure_default_branch(school)

    with pytest.raises(IntegrityError):
        with transaction.atomic():
            Branch.objects.create(school=school, name="Drugi domyślny", is_default=True)


def test_membership_defaults_to_the_narrowest_scope():
    """A fresh membership reaches only its own rows and is posted nowhere. The
    default is the narrowest reach, not the widest: a membership nobody has
    scoped yet must see the least."""
    user = create_user("branch-scope@example.com")
    school = create_school("OSK Scope")

    membership = create_membership(user, school, {})

    assert membership.data_scope == SchoolStaffDataScope.OWN
    assert list(membership.branches.all()) == []


def test_membership_can_be_scoped_to_specific_branches():
    user = create_user("branch-limited@example.com")
    school = create_school("OSK Limited")
    default_branch = ensure_default_branch(school)
    second_branch = Branch.objects.create(school=school, name="Oddział Podgórze")

    membership = create_membership(
        user,
        school,
        {},
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    membership.branches.set([second_branch])

    assert membership.data_scope == SchoolStaffDataScope.BRANCHES
    assert set(membership.branches.all()) == {second_branch}
    assert default_branch not in membership.branches.all()


def test_membership_cannot_be_scoped_to_another_schools_branch():
    """Branch scope stays inside tenant scope: linking a membership to a branch
    of a different school is rejected fail-closed, in both relation directions."""
    school = create_school("OSK Tenant A")
    other_school = create_school("OSK Tenant B")
    other_branch = ensure_default_branch(other_school)
    membership = create_membership(
        create_user("cross-tenant-branch@example.com"),
        school,
        {},
        data_scope=SchoolStaffDataScope.BRANCHES,
    )

    # The reject fires inside the m2m atomic block, so wrap each attempt in a
    # savepoint to keep the surrounding test transaction usable afterwards.
    with pytest.raises(ValidationError):
        with transaction.atomic():
            membership.branches.add(other_branch)

    with pytest.raises(ValidationError):
        with transaction.atomic():
            other_branch.staff_memberships.add(membership)

    assert membership.branches.count() == 0
