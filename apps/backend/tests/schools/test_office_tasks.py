"""Office tasks the inbox cannot derive.

The inbox reads live state and can never hold "call the printer" or "Anna asked
to move her course to evenings". Those exist because somebody said so.
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import (
    Branch,
    OfficeTask,
    OfficeTaskStatus,
    SchoolStaffDataScope,
    SchoolStaffMembershipStatus,
)
from apps.schools.permissions import (
    INSTRUCTOR_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
)
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db

TASKS_URL = "/api/v1/schools/memberships/{uuid}/office-tasks/"
TASK_URL = "/api/v1/schools/memberships/{uuid}/office-tasks/{task}/"


def _client(school, slug, permissions):
    membership = create_membership(
        create_user(f"task-{slug}-{school.pk}@example.com"),
        school,
        permissions,
    )
    client = authenticated_client(membership.user)
    return client, membership


def test_the_office_creates_a_task_and_sees_it_open():
    school = create_school("OSK Zadania")
    client, _ = _client(school, "office", OWNER_WORK_PERMISSIONS)

    response = client.post(
        TASKS_URL.format(uuid=school.uuid),
        {"title": "Zamówić papier na zaświadczenia", "note": "U dostawcy X"},
        format="json",
    )

    assert response.status_code == 201
    assert response.data["openCount"] == 1
    assert response.data["tasks"][0]["title"] == "Zamówić papier na zaświadczenia"


def test_a_task_can_point_at_a_student_of_this_school_only():
    school = create_school("OSK Zadania Kursant")
    other = create_school("OSK Zadania Obca")
    client, _ = _client(school, "office", OWNER_WORK_PERMISSIONS)
    foreign = create_enrollment(
        user=create_user(f"task-foreign-{other.pk}@example.com"),
        school=other,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )

    response = client.post(
        TASKS_URL.format(uuid=school.uuid),
        {"title": "Oddzwonić", "courseUuid": str(foreign.uuid)},
        format="json",
    )

    assert response.status_code == 400


def test_closing_a_task_takes_it_off_the_list_and_reopening_brings_it_back():
    school = create_school("OSK Zadania Zamkniecie")
    client, _membership = _client(school, "office", OWNER_WORK_PERMISSIONS)
    task = OfficeTask.objects.create(school=school, title="Zadzwonić do WORD")

    closed = client.patch(
        TASK_URL.format(uuid=school.uuid, task=task.uuid), {"done": True}, format="json"
    )
    task.refresh_from_db()

    assert closed.data["openCount"] == 0
    assert task.status == OfficeTaskStatus.DONE
    assert task.completed_at is not None

    reopened = client.patch(
        TASK_URL.format(uuid=school.uuid, task=task.uuid), {"done": False}, format="json"
    )
    task.refresh_from_db()

    assert reopened.data["openCount"] == 1
    assert task.completed_at is None


def test_closing_a_closed_task_again_keeps_the_first_completion_time():
    school = create_school("OSK Zadania Druga Karta")
    client, _membership = _client(school, "office", OWNER_WORK_PERMISSIONS)
    task = OfficeTask.objects.create(school=school, title="Zadzwonić do WORD")
    url = TASK_URL.format(uuid=school.uuid, task=task.uuid)
    client.patch(url, {"done": True}, format="json")
    task.refresh_from_db()
    completed_at = task.completed_at

    response = client.patch(url, {"done": True}, format="json")
    task.refresh_from_db()

    assert response.status_code == 200
    assert task.status == OfficeTaskStatus.DONE
    assert task.completed_at == completed_at


def test_an_overdue_task_is_marked():
    school = create_school("OSK Zadania Termin")
    client, _ = _client(school, "office", OWNER_WORK_PERMISSIONS)
    OfficeTask.objects.create(
        school=school,
        title="Wysłać zgłoszenie",
        due_on=timezone.localdate() - timedelta(days=2),
    )

    response = client.get(TASKS_URL.format(uuid=school.uuid))

    assert response.data["overdueCount"] == 1
    assert response.data["tasks"][0]["isOverdue"] is True


def test_an_instructor_does_not_reach_the_office_task_list():
    school = create_school("OSK Zadania Uprawnienia")
    client, _ = _client(school, "instructor", INSTRUCTOR_WORK_PERMISSIONS)

    response = client.get(TASKS_URL.format(uuid=school.uuid))

    assert response.status_code == 403


def test_tasks_never_cross_schools():
    school = create_school("OSK Zadania Nasze")
    other = create_school("OSK Zadania Cudze")
    client, _ = _client(school, "office", OWNER_WORK_PERMISSIONS)
    OfficeTask.objects.create(school=other, title="Cudze zadanie")

    response = client.get(TASKS_URL.format(uuid=school.uuid))

    assert response.data["tasks"] == []


def test_a_branch_office_cannot_name_a_student_of_another_branch():
    school = create_school("OSK Zadania Oddzialy")
    here = Branch.objects.create(school=school, name="Tu")
    there = Branch.objects.create(school=school, name="Tam")
    office = create_membership(
        create_user("task-branch-office@example.com"),
        school,
        OWNER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    office.branches.set([here])
    enrollment = create_enrollment(
        user=create_user("task-other-branch@example.com"),
        school=school,
        branch=there,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=timezone.localdate(),
    )

    response = authenticated_client(office.user).post(
        TASKS_URL.format(uuid=school.uuid),
        {"title": "Zadzwonić", "courseUuid": str(enrollment.uuid)},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"]["courseUuid"] == "student_not_found"
    assert not OfficeTask.objects.exists()


@pytest.mark.parametrize(
    "status",
    [
        SchoolStaffMembershipStatus.PENDING,
        SchoolStaffMembershipStatus.SUSPENDED,
        SchoolStaffMembershipStatus.REVOKED,
    ],
)
def test_a_task_goes_only_to_somebody_who_works_here(status):
    school = create_school("OSK Zadania Kadra")
    client, _ = _client(school, "assigner", OWNER_WORK_PERMISSIONS)
    _, colleague = _client(school, "gone", INSTRUCTOR_WORK_PERMISSIONS)
    colleague.status = status
    colleague.save(update_fields=["status"])

    response = client.post(
        TASKS_URL.format(uuid=school.uuid),
        {"title": "Odebrać auto", "assigneeUuid": str(colleague.user.uuid)},
        format="json",
    )

    assert response.status_code == 400
    assert response.data["codes"]["assigneeUuid"] == "staff_member_not_found"
    assert not OfficeTask.objects.exists()


def test_a_task_cannot_go_to_the_staff_of_another_school():
    school = create_school("OSK Zadania Nasza")
    client, _ = _client(school, "ours", OWNER_WORK_PERMISSIONS)
    _, stranger = _client(create_school("OSK Zadania Cudza"), "theirs", OWNER_WORK_PERMISSIONS)

    response = client.post(
        TASKS_URL.format(uuid=school.uuid),
        {"title": "Odebrać auto", "assigneeUuid": str(stranger.user.uuid)},
        format="json",
    )

    assert response.status_code == 400
    assert not OfficeTask.objects.exists()


@pytest.mark.parametrize(
    ("who", "expected"),
    [("reader", 403), ("suspended", 404), ("stranger", 404)],
)
def test_writing_tasks_is_refused_to_whoever_does_not_run_this_office(who, expected):
    school = create_school("OSK Zadania Odmowa")
    task = OfficeTask.objects.create(school=school, title="Zamówić druki")
    if who == "stranger":
        client, _ = _client(create_school("OSK Zadania Inna"), who, OWNER_WORK_PERMISSIONS)
    elif who == "suspended":
        client, membership = _client(school, who, OWNER_WORK_PERMISSIONS)
        membership.status = SchoolStaffMembershipStatus.SUSPENDED
        membership.save(update_fields=["status"])
    else:
        client, _ = _client(school, who, {"canViewStudents": True})

    created = client.post(TASKS_URL.format(uuid=school.uuid), {"title": "Nowe"}, format="json")
    closed = client.patch(
        TASK_URL.format(uuid=school.uuid, task=task.uuid), {"done": True}, format="json"
    )

    assert created.status_code == expected
    assert closed.status_code == expected
    task.refresh_from_db()
    assert task.status == OfficeTaskStatus.OPEN
    assert OfficeTask.objects.count() == 1


def test_a_task_of_another_school_is_not_found_under_ones_own_address():
    school = create_school("OSK Zadania Adres")
    client, _ = _client(school, "address", OWNER_WORK_PERMISSIONS)
    foreign = OfficeTask.objects.create(school=create_school("OSK Obok"), title="Cudze")

    response = client.patch(
        TASK_URL.format(uuid=school.uuid, task=foreign.uuid), {"done": True}, format="json"
    )

    assert response.status_code == 404
    foreign.refresh_from_db()
    assert foreign.status == OfficeTaskStatus.OPEN
