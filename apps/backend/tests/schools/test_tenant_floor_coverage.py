"""A new table with a direct foreign key to `DrivingSchool` declares its floor: a scoped manager
or the list below, which only shrinks, since later tables are readable by default. Tables that
reach a school through an enrollment are out of this rule's reach on purpose.
"""

import pytest
from django.apps import apps
from django.db import connection

from apps.common.db_scope import TenantScopedManager
from apps.schools.models import DrivingSchool

# Tables that pointed at a school before this gate existed; the list may only get shorter.
# `schools_funnelevent` stays on purpose: no personal data, and its anonymous writes cover
# several schools, so a policy would change what the beacon does.
TABLES_WITHOUT_A_TENANT_FLOOR = frozenset(
    {
        "schools_branch",
        "schools_courseexam",
        "schools_courseinstructorassignmenthistory",
        "schools_drivinghourbalance",
        "schools_drivinglesson",
        "schools_funnelevent",
        "schools_instructorassignmentproposal",
        "schools_instructoravailabilityslot",
        "schools_instructorbookablelessonslot",
        "schools_lessondocumentationauditlog",
        "schools_lessonentryamendment",
        "schools_lessonofficialentry",
        "schools_lessonteachingnote",
        "schools_schoolannouncement",
        "schools_schoolcourseoffer",
        "schools_schoolmessagetemplate",
        "schools_schoolreview",
        "schools_schoolservice",
        "schools_schoolserviceorder",
        "schools_schoolstaffjoinrequest",
        "schools_schoolvehicle",
        "schools_theorysession",
    }
)


def tables_pointing_at_a_school():
    """Every concrete table with a direct foreign key to a driving school."""

    for model in apps.get_models():
        relations = (
            field
            for field in model._meta.get_fields()
            if getattr(field, "many_to_one", False) or getattr(field, "one_to_one", False)
        )
        if any(getattr(field, "related_model", None) is DrivingSchool for field in relations):
            yield model


def unscoped_tables():
    return {
        model._meta.db_table
        for model in tables_pointing_at_a_school()
        if not isinstance(model._default_manager, TenantScopedManager)
    }


def new_debt(unscoped, baseline):
    return sorted(unscoped - baseline)


def test_the_gate_rejects_a_table_that_is_neither_scoped_nor_listed():
    """The rule stated on an example, so it is readable without running it."""

    assert new_debt({"schools_newthing"}, TABLES_WITHOUT_A_TENANT_FLOOR) == ["schools_newthing"]
    assert new_debt({"schools_schoolvehicle"}, TABLES_WITHOUT_A_TENANT_FLOOR) == []


def test_a_new_school_scoped_table_cannot_ship_without_a_floor():
    unlisted = new_debt(unscoped_tables(), TABLES_WITHOUT_A_TENANT_FLOOR)

    assert not unlisted, (
        "These tables point at a school and have no tenant floor: "
        f"{unlisted}. Give the model a TenantScopedManager (apps/common/db_scope.py) "
        "or a row level security policy in the migration that creates it."
    )


def test_the_list_shrinks_and_never_lies():
    """A table that gained a floor leaves the list,
    or the list overstates the remaining debt.
    """

    already_protected = sorted(TABLES_WITHOUT_A_TENANT_FLOOR - unscoped_tables())

    assert not already_protected, (
        f"These tables now have a scoped manager: {already_protected}. "
        "Remove them from TABLES_WITHOUT_A_TENANT_FLOOR."
    )


def test_the_list_names_tables_that_exist():
    """A renamed or deleted table must not leave a name behind that forgives it."""

    known = {model._meta.db_table for model in apps.get_models()}

    assert not sorted(TABLES_WITHOUT_A_TENANT_FLOOR - known)


@pytest.mark.django_db
@pytest.mark.skipif(
    connection.vendor != "postgresql",
    reason="policies only exist on PostgreSQL; the fast lane is SQLite",
)
def test_a_table_covered_by_row_level_security_leaves_the_list():
    """The floor is either the manager or the policy, so the policy counts too."""

    with connection.cursor() as cursor:
        cursor.execute("SELECT DISTINCT tablename FROM pg_policies WHERE schemaname = 'public'")
        with_policies = {row[0] for row in cursor.fetchall()}

    covered = sorted(TABLES_WITHOUT_A_TENANT_FLOOR & with_policies)

    assert not covered, (
        f"These tables already have a row level security policy: {covered}. "
        "Remove them from TABLES_WITHOUT_A_TENANT_FLOOR."
    )
