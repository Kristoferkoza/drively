"""A branch office books from the balances and cars its branches hold: a balance reaches as
far as its order, a learner's own purchase belongs to the whole school, vehicles follow the fleet.
"""

from datetime import date, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import Branch, DrivingHourBalance, DrivingLesson, SchoolStaffDataScope
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_user,
    create_vehicle,
    get_next_available_lesson_start,
)
from tests.payments.helpers import school_service_checkout_payload
from tests.schools.lessons.test_driving_hour_balances import create_standalone_balance_fixture

pytestmark = pytest.mark.django_db


@pytest.fixture
def sources():
    _manager, _student, instructor, school, _vehicle, category, unfiled_balance = (
        create_standalone_balance_fixture(quantity=4)
    )
    wola = Branch.objects.create(school=school, name="Wola", is_default=False)
    mokotow = Branch.objects.create(school=school, name="Mokotów", is_default=False)

    other_student = create_user("mokotow-student@example.com")
    checkout = authenticated_client(other_student).post(
        "/api/v1/payments/checkout-sessions/",
        school_service_checkout_payload(unfiled_balance.service.uuid, quantity=4),
        format="json",
    )
    assert checkout.status_code == 201
    other_balance = DrivingHourBalance.objects.get(user=other_student)
    other_balance.service_order.branch = mokotow
    other_balance.service_order.save(update_fields=["branch"])

    office = create_membership(
        create_user("wola-office@example.com"),
        school,
        MANAGER_WORK_PERMISSIONS,
        data_scope=SchoolStaffDataScope.BRANCHES,
    )
    office.branches.add(wola)

    return {
        "client": authenticated_client(office.user),
        "school": school,
        "instructor": instructor,
        "unfiled_balance": unfiled_balance,
        "other_balance": other_balance,
        "own_vehicle": create_vehicle(school, category, model="Corolla", branch=wola),
        "other_vehicle": create_vehicle(school, category, model="Auris", branch=mokotow),
    }


def test_the_form_offers_own_branch_cars_and_balances_the_school_holds(sources):
    response = sources["client"].get(
        f"/api/v1/schools/memberships/{sources['school'].uuid}/lessons/options/"
    )

    assert response.status_code == 200
    assert [item["uuid"] for item in response.data["drivingHourBalances"]] == [
        str(sources["unfiled_balance"].uuid)
    ]
    assert [item["uuid"] for item in response.data["vehicles"]] == [
        str(sources["own_vehicle"].uuid)
    ]


def _preview(sources, **source):
    starts_at = get_next_available_lesson_start(days_ahead=2)
    return sources["client"].get(
        f"/api/v1/schools/memberships/{sources['school'].uuid}/lessons/available-slots/",
        {
            "instructorUuid": str(sources["instructor"].user.uuid),
            "dateFrom": starts_at.date().isoformat(),
            "dateTo": starts_at.date().isoformat(),
            "durationMinutes": 90,
            **{key: str(value) for key, value in source.items()},
        },
    )


def test_the_slot_preview_reaches_only_what_the_form_offers(sources):
    assert (
        _preview(sources, drivingHourBalanceUuid=sources["unfiled_balance"].uuid).status_code == 200
    )
    assert (
        _preview(sources, drivingHourBalanceUuid=sources["other_balance"].uuid).status_code == 404
    )
    assert _preview(sources, vehicleUuid=sources["other_vehicle"].uuid).status_code == 404


def _book(sources, *, balance, vehicle):
    starts_at = get_next_available_lesson_start(days_ahead=2)
    return sources["client"].post(
        f"/api/v1/schools/memberships/{sources['school'].uuid}/lessons/",
        {
            "drivingHourBalanceUuid": str(balance.uuid),
            "instructorUuid": str(sources["instructor"].user.uuid),
            "vehicleUuid": str(vehicle.uuid),
            "category": "B",
            "startsAt": starts_at.isoformat(),
            "endsAt": (starts_at + timedelta(minutes=90)).isoformat(),
        },
        format="json",
    )


def test_the_write_refuses_another_branch_balance_or_car(sources):
    other = _book(sources, balance=sources["other_balance"], vehicle=sources["own_vehicle"])
    assert other.status_code == 404

    other_car = _book(sources, balance=sources["unfiled_balance"], vehicle=sources["other_vehicle"])
    assert other_car.status_code == 404

    own = _book(sources, balance=sources["unfiled_balance"], vehicle=sources["own_vehicle"])
    assert own.status_code == 201


def test_the_write_refuses_another_branch_course_on_every_route(sources):
    school, instructor = sources["school"], sources["instructor"]
    wola, mokotow = Branch.objects.get(name="Wola"), Branch.objects.get(name="Mokotów")
    # The lesson belongs to its instructor's branch, so the PATCH reaches it and only the course decides.
    instructor.branches.add(wola)
    own_course = create_enrollment(
        user=create_user("wola-course@example.com"),
        school=school,
        branch=wola,
        started_at=date(2026, 1, 10),
    )
    other_course = create_enrollment(
        user=create_user("mokotow-course@example.com"),
        school=school,
        branch=mokotow,
        started_at=date(2026, 1, 10),
    )
    starts_at = get_next_available_lesson_start(days_ahead=2)
    lessons_url = f"/api/v1/schools/memberships/{school.uuid}/lessons/"

    def write(method, url, course, start):
        return getattr(sources["client"], method)(
            url,
            {
                "enrollmentUuid": str(course.uuid),
                "instructorUuid": str(instructor.user.uuid),
                "vehicleUuid": str(sources["own_vehicle"].uuid),
                "category": "B",
                "startsAt": start.isoformat(),
                "endsAt": (start + timedelta(minutes=90)).isoformat(),
            },
            format="json",
        )

    assert write("post", lessons_url, other_course, starts_at).status_code == 404
    past = timezone.now() - timedelta(days=3)
    assert write("post", f"{lessons_url}backdated/", other_course, past).status_code == 404

    own = write("post", lessons_url, own_course, starts_at)
    assert own.status_code == 201
    lesson = DrivingLesson.objects.get(uuid=own.data["uuid"])
    moved = write("patch", f"{lessons_url}{lesson.uuid}/", other_course, lesson.starts_at)
    assert moved.status_code == 404

    # The course a lesson already has stays reachable even after its learner moves branch.
    own_course.branch = mokotow
    own_course.save(update_fields=["branch"])
    later = lesson.starts_at + timedelta(minutes=30)
    assert write("patch", f"{lessons_url}{lesson.uuid}/", own_course, later).status_code == 200
