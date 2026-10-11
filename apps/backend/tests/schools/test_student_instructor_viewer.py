"""The learner's card tells its assigned instructor that they are the one reading it."""

from datetime import date

import pytest

from apps.schools.permissions import INSTRUCTOR_WORK_PERMISSIONS, MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_enrollment, create_membership, create_school, create_user

pytestmark = pytest.mark.django_db


def test_the_assigned_instructor_reads_their_own_card_and_the_office_does_not():
    school = create_school("OSK Kto czyta kartę")
    instructor = create_membership(
        create_user("viewer-instructor@example.com", phone="+48 600 100 200"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
    )
    manager = create_user("viewer-manager@example.com")
    create_membership(manager, school, MANAGER_WORK_PERMISSIONS)
    enrollment = create_enrollment(
        user=create_user("viewer-learner@example.com"),
        school=school,
        category="B",
        status="ACTIVE",
        started_at=date(2026, 9, 1),
        assigned_instructor=instructor,
    )
    url = f"/api/v1/schools/memberships/{school.uuid}/students/{enrollment.uuid}/"

    own = authenticated_client(instructor.user).get(url)
    office = authenticated_client(manager).get(url)

    assert own.status_code == 200
    assert own.data["instructor"]["isViewer"] is True
    # The office still gets the number to call.
    assert office.data["instructor"]["isViewer"] is False
    assert office.data["instructor"]["phone"]
