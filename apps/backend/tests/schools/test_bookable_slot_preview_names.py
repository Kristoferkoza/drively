"""The slot generator preview names a colleague's learner, topic and vehicle only to a member
who may open that colleague's calendar; the slot key alone keeps just the busy hours.
"""

from datetime import date, datetime, time, timedelta

import pytest
from django.utils import timezone

from apps.schools.models import Branch, InstructorAvailabilitySlot, SchoolStaffDataScope
from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_driving_lesson,
    create_enrollment,
    create_membership,
    create_school,
    create_user,
    create_vehicle,
    get_category,
)

pytestmark = pytest.mark.django_db

CALENDAR_VIEWER = {"canManageAvailability": True, "canManageLessons": True}


def _colleague_with_a_lesson():
    school = create_school("OSK Podglad Generatora")
    instructor = create_membership(
        create_user("preview-names-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        categories=["B"],
    )
    day = timezone.localdate() + timedelta(days=7)
    for owner in (None, instructor):
        InstructorAvailabilitySlot.objects.create(
            school=school,
            instructor=owner,
            weekday=day.weekday(),
            starts_at=time(8, 0),
            ends_at=time(16, 0),
            is_available=True,
        )
    category = get_category("B")
    vehicle = create_vehicle(school, category)
    enrollment = create_enrollment(
        user=create_user(
            "preview-names-learner@example.com", first_name="Zofia", last_name="Tajemnicza"
        ),
        school=school,
        category="B",
        assigned_instructor=instructor,
        started_at=date(2026, 1, 10),
    )
    create_driving_lesson(
        enrollment=enrollment,
        school=school,
        instructor=instructor,
        category=category,
        vehicle=vehicle,
        branch=Branch.objects.create(school=school, name="Praga"),
        starts_at=timezone.make_aware(datetime.combine(day, time(10, 0))),
        ends_at=timezone.make_aware(datetime.combine(day, time(11, 0))),
    )
    return school, instructor, vehicle, day


@pytest.mark.parametrize(
    ("keys", "scope", "named"),
    [
        ({"canManageAvailability": True}, SchoolStaffDataScope.SCHOOL, False),
        (CALENDAR_VIEWER, SchoolStaffDataScope.SCHOOL, True),
        # The colleague teaches in no branch, so a branch office reaches them but not this lesson.
        (CALENDAR_VIEWER, SchoolStaffDataScope.BRANCHES, False),
    ],
    ids=["slot_key_only", "calendar_viewer", "calendar_viewer_of_another_branch"],
)
def test_the_preview_names_a_colleagues_learner_only_to_a_calendar_viewer(keys, scope, named):
    school, instructor, vehicle, day = _colleague_with_a_lesson()
    reader = create_membership(
        create_user("preview-names-reader@example.com"),
        school,
        {**INSTRUCTOR_WORK_PERMISSIONS, **keys},
        categories=["B"],
        data_scope=scope,
    )
    reader.branches.set([Branch.objects.create(school=school, name="Mokotów")])

    response = authenticated_client(reader.user).post(
        f"/api/v1/schools/memberships/{school.uuid}/calendar/bookable-slots/generate-preview/",
        {
            "instructorUuid": str(instructor.user.uuid),
            "dateFrom": day.isoformat(),
            "dateTo": day.isoformat(),
            "preferredDurationMinutes": 60,
        },
        format="json",
    )

    assert response.status_code == 200
    [block] = [
        block
        for block in response.data["days"][0]["diagnostics"]["blockedRanges"]
        if block["source"] == "scheduled_lesson"
    ]
    assert (block["startTime"], block["endTime"]) == ("10:00", "11:00")
    body = response.content.decode()
    for detail in ("Zofia Tajemnicza", str(vehicle), "Praktyka"):
        assert (detail in body) is named, detail
