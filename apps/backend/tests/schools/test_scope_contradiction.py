"""QA-26: the "own rows" scope is never written next to a whole-school key.

``permissions`` and ``data_scope`` are two independent answers on purpose, and
the independence is what made this pair representable: a membership scoped to
its own rows holding ``lessons:manage`` listed one person's lessons while every
documentation gate handed it the whole school's, learner names included. The
owner's decision (2026-09-04) closes the pair where a membership is written,
not in the selectors: it is a misconfiguration, not a state to serve.

Three doors write the pair and all three are covered here: the access card,
the join-request approval, and whatever was written before the rule, which a
management command lists without touching.
"""

from io import StringIO

import pytest
from django.core.management import call_command

from apps.schools.models import (
    Branch,
    SchoolStaffJoinRequest,
    SchoolStaffMembership,
)
from apps.schools.models.choices import SchoolStaffDataScope
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    MANAGER_WORK_PERMISSIONS,
    OFFICE_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
)
from apps.schools.services.membership import scope_contradictions
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = pytest.mark.django_db

PERMISSIONS_URL = "/api/v1/schools/memberships/{school}/staff/{user}/permissions/"
APPROVE_URL = "/api/v1/schools/memberships/{school}/join-requests/{request}/approve/"

_counter = {"n": 0}


def _member(school, permissions, **extra):
    _counter["n"] += 1
    return create_membership(
        create_user(f"contradiction-{_counter['n']}@example.com"), school, permissions, **extra
    )


def _card(school, admin, target, payload):
    return authenticated_client(admin.user).patch(
        PERMISSIONS_URL.format(school=school.uuid, user=target.user.uuid),
        payload,
        format="json",
    )


# --- the rule itself ---------------------------------------------------------


def test_the_rule_names_the_keys_that_read_the_whole_school():
    assert scope_contradictions(INSTRUCTOR_WORK_PERMISSIONS, SchoolStaffDataScope.OWN) == []
    assert scope_contradictions(OFFICE_WORK_PERMISSIONS, SchoolStaffDataScope.SCHOOL) == []
    assert scope_contradictions(OFFICE_WORK_PERMISSIONS, SchoolStaffDataScope.BRANCHES) == []
    # The office preset teaches nothing, so its documentation keys read every
    # lesson in reach and count alongside the two management keys.
    assert scope_contradictions(OFFICE_WORK_PERMISSIONS, SchoolStaffDataScope.OWN) == [
        "canManageLessons",
        "canManageStudents",
        "canViewLessonDocumentation",
        "canEditLessonDocumentation",
    ]
    # The owner teaches, so only the five unconditional keys remain.
    assert scope_contradictions(OWNER_WORK_PERMISSIONS, SchoolStaffDataScope.OWN) == [
        "canManageLessons",
        "canManageStudents",
        "canManageStaff",
        "canManageStaffPermissions",
        "canManageSchoolOperations",
    ]


# --- the access card ---------------------------------------------------------


def test_the_card_refuses_own_scope_next_to_a_whole_school_key():
    school = create_school("OSK Sprzeczność")
    admin = _member(school, MANAGER_WORK_PERMISSIONS)
    target = _member(school, INSTRUCTOR_WORK_PERMISSIONS)

    response = _card(
        school,
        admin,
        target,
        {"permissions": OFFICE_WORK_PERMISSIONS, "dataScope": SchoolStaffDataScope.OWN},
    )

    assert response.status_code == 400
    message = str(response.data["detail"])
    assert "Zarządzanie zajęciami" in message
    assert "Edycja kursantów" in message
    target.refresh_from_db()
    assert target.permissions == INSTRUCTOR_WORK_PERMISSIONS
    assert target.data_scope == SchoolStaffDataScope.OWN


def test_the_refusal_reads_the_half_the_request_leaves_alone():
    """Either half alone can create the pair, so each is judged against the
    stored other half."""
    school = create_school("OSK Sprzeczność Połówki")
    admin = _member(school, MANAGER_WORK_PERMISSIONS)
    instructor = _member(school, INSTRUCTOR_WORK_PERMISSIONS)
    office = _member(school, OFFICE_WORK_PERMISSIONS)
    assert instructor.data_scope == SchoolStaffDataScope.OWN
    assert office.data_scope == SchoolStaffDataScope.SCHOOL

    only_keys = _card(
        school,
        admin,
        instructor,
        {"permissions": {**INSTRUCTOR_WORK_PERMISSIONS, "canManageLessons": True}},
    )
    only_scope = _card(school, admin, office, {"dataScope": SchoolStaffDataScope.OWN})

    assert only_keys.status_code == 400
    assert only_scope.status_code == 400
    instructor.refresh_from_db()
    office.refresh_from_db()
    assert instructor.permissions["canManageLessons"] is False
    assert office.data_scope == SchoolStaffDataScope.SCHOOL


def test_the_instructor_preset_is_the_own_scope_pair_that_works():
    school = create_school("OSK Sprzeczność Instruktor")
    admin = _member(school, MANAGER_WORK_PERMISSIONS)
    target = _member(school, OFFICE_WORK_PERMISSIONS)

    response = _card(
        school, admin, target, {"preset": "INSTRUCTOR", "dataScope": SchoolStaffDataScope.OWN}
    )

    assert response.status_code == 200
    target.refresh_from_db()
    assert target.data_scope == SchoolStaffDataScope.OWN
    assert target.permissions == INSTRUCTOR_WORK_PERMISSIONS


def test_documentation_keys_contradict_own_scope_only_for_somebody_who_teaches_nothing():
    school = create_school("OSK Sprzeczność Dokumentacja")
    admin = _member(school, MANAGER_WORK_PERMISSIONS)
    target = _member(school, INSTRUCTOR_WORK_PERMISSIONS)
    clerk = {
        **EMPTY_WORK_PERMISSIONS,
        "canViewStudents": True,
        "canViewLessonDocumentation": True,
    }

    refused = _card(
        school, admin, target, {"permissions": clerk, "dataScope": SchoolStaffDataScope.OWN}
    )
    accepted = _card(
        school,
        admin,
        target,
        {
            "permissions": {**clerk, "canTeachLessons": True},
            "dataScope": SchoolStaffDataScope.OWN,
        },
    )

    assert refused.status_code == 400
    assert refused.data["codes"] == {"detail": "scope_contradicts_permissions"}
    assert "Podgląd dokumentacji lekcji" in str(refused.data["detail"])
    assert accepted.status_code == 200


def test_a_wider_scope_takes_the_same_keys():
    school = create_school("OSK Sprzeczność Szkoła")
    admin = _member(school, MANAGER_WORK_PERMISSIONS)
    target = _member(school, INSTRUCTOR_WORK_PERMISSIONS)

    response = _card(
        school,
        admin,
        target,
        {"permissions": OFFICE_WORK_PERMISSIONS, "dataScope": SchoolStaffDataScope.SCHOOL},
    )

    assert response.status_code == 200
    target.refresh_from_db()
    assert target.data_scope == SchoolStaffDataScope.SCHOOL


# --- the join-request approval ----------------------------------------------


def _approve(school, approver, preset):
    candidate = create_user(f"candidate-{school.pk}-{preset}@example.com")
    join_request = SchoolStaffJoinRequest.objects.create(user=candidate, school=school)
    response = authenticated_client(approver.user).post(
        APPROVE_URL.format(school=school.uuid, request=join_request.uuid),
        {"preset": preset},
        format="json",
    )
    return response, SchoolStaffMembership.objects.filter(user=candidate, school=school).first()


def test_an_instructor_preset_lands_with_own_rows():
    school = create_school("OSK Zatwierdzenie Instruktor")
    approver = _member(school, MANAGER_WORK_PERMISSIONS)

    response, membership = _approve(school, approver, "INSTRUCTOR")

    assert response.status_code == 200
    assert membership.data_scope == SchoolStaffDataScope.OWN
    assert list(membership.branches.all()) == []


def test_an_office_preset_lands_with_the_approvers_reach():
    school = create_school("OSK Zatwierdzenie Sekretariat")
    branch = Branch.objects.create(school=school, name="Mokotów")
    school_wide = _member(school, MANAGER_WORK_PERMISSIONS)
    branch_admin = _member(
        school, MANAGER_WORK_PERMISSIONS, data_scope=SchoolStaffDataScope.BRANCHES
    )
    branch_admin.branches.set([branch])

    by_school_wide, from_school_wide = _approve(school, school_wide, "OFFICE")
    by_branch_admin, from_branch_admin = _approve(school, branch_admin, "OWNER")

    assert by_school_wide.status_code == 200
    assert from_school_wide.data_scope == SchoolStaffDataScope.SCHOOL
    assert by_branch_admin.status_code == 200
    # Never more than the approver holds: the branch admin posts the newcomer
    # to their own branch, exactly what the card's escalation rule allows.
    assert from_branch_admin.data_scope == SchoolStaffDataScope.BRANCHES
    assert list(from_branch_admin.branches.all()) == [branch]


def test_an_approver_scoped_to_own_rows_cannot_hand_out_an_office_preset():
    school = create_school("OSK Zatwierdzenie Własne")
    # Written before the rule: a membership the card would refuse today.
    approver = _member(school, MANAGER_WORK_PERMISSIONS, data_scope=SchoolStaffDataScope.OWN)

    response, membership = _approve(school, approver, "OFFICE")

    assert response.status_code == 400
    assert response.data["codes"] == {"detail": "scope_contradicts_permissions"}
    assert "Zarządzanie zajęciami" in str(response.data["detail"])
    assert membership is None


# --- what was written before the rule ---------------------------------------


def test_the_command_lists_a_membership_written_before_the_rule():
    school = create_school("OSK Komenda")
    _member(school, INSTRUCTOR_WORK_PERMISSIONS)
    legacy = _member(school, OFFICE_WORK_PERMISSIONS, data_scope=SchoolStaffDataScope.OWN)
    out = StringIO()

    with pytest.raises(SystemExit) as exit_info:
        call_command("find_scope_contradictions", stdout=out)

    assert exit_info.value.code == 1
    report = out.getvalue()
    assert legacy.user.email in report
    assert "Zarządzanie zajęciami" in report
    # Listed, never rewritten: widening or revoking is the school's decision.
    legacy.refresh_from_db()
    assert legacy.data_scope == SchoolStaffDataScope.OWN
    assert legacy.permissions == OFFICE_WORK_PERMISSIONS


def test_the_command_is_quiet_for_a_consistent_roster():
    school = create_school("OSK Komenda Czysta")
    _member(school, INSTRUCTOR_WORK_PERMISSIONS)
    _member(school, OFFICE_WORK_PERMISSIONS)
    out = StringIO()

    call_command("find_scope_contradictions", stdout=out)

    assert "No membership contradicts" in out.getvalue()
