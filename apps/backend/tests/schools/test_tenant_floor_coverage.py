"""L26-SEC-09 slice 1/2: a new table that points at a school declares its floor.

`L26-SEC-07` put a floor under three tables: row level security on the request
path plus `TenantScopedManager` outside it. What it could not do is keep the
floor under the tables that came after. Migration `0074` grants the application
role every future table through `ALTER DEFAULT PRIVILEGES`, so a table created
later is readable by default and **falls out** of the protection by simply
existing. That is how `schools_studentlead` (name, phone, e-mail, message) and
`schools_funnelevent` were born outside it, and nothing said a word.

This is that word. A model with a foreign key to `DrivingSchool` either uses a
scoped manager, or is on the list below, and the list only shrinks.

Scope of the rule, stated so nobody reads it as more than it is: it follows a
**direct** foreign key to `DrivingSchool`. A table that reaches a school through
an enrollment (the shape `SEC-07` covered) is not seen here, because the
criterion this closes is about tables "pointing at a school" and widening it to a
graph walk would trade a rule people can check for one they would argue with.
"""

import pytest
from django.apps import apps
from django.db import connection

from apps.common.db_scope import TenantScopedManager
from apps.schools.models import DrivingSchool

# Tables that pointed at a school before this gate existed (2026-08-01). Every
# one of them is reachable today by any query that forgets its school filter,
# which is the debt `L26-SEC-09` slice 2/2 starts paying off, beginning with the
# personal data: leads, enrollments, learners, staff. `schools_studentlead` left
# the list in slice 2/3, `schools_officetask` in #582, and slice 3/3 took the
# last two of that batch off it: `schools_courseenrollment` and
# `schools_schoolstaffmembership`.
#
# `schools_funnelevent` stayed, on purpose. It was named by the same audit, but
# it holds no personal data by construction and its writes come from anonymous
# traffic recording several schools at once, so a policy there changes what the
# beacon does rather than only what it may read.
#
# The list is allowed to get shorter and nothing else. Adding a name here means
# a new table shipped without a floor, and that is the thing this file exists to
# refuse.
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
    """A table that gained a floor has to leave the list.

    Without this half the list would quietly become a description of the past:
    entries would survive the work that made them untrue, and the next reader
    would size the remaining debt from a number that no longer means anything.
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
