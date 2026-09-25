"""Two owners suspending each other at the same moment.

Each request used to lock only its target, so both read the other owner as still
holding full access and both went through, leaving the school with nobody able to
undo it. The active memberships are now locked together before the target, so the
second request waits, sees the first one's write and is refused.

Requires PostgreSQL: SQLite has no row locking, so the race cannot be reproduced there.
"""

import threading

import pytest
from django.db import connection, connections
from django.urls import reverse

from apps.schools.models import SchoolStaffMembership
from apps.schools.models.choices import SchoolStaffMembershipStatus
from apps.schools.permissions import OWNER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user

pytestmark = [
    pytest.mark.django_db(transaction=True, serialized_rollback=True),
    pytest.mark.skipif(
        connection.vendor != "postgresql",
        reason="row-lock serialization requires PostgreSQL; select_for_update is a no-op on SQLite",
    ),
]


def test_two_owners_suspending_each_other_leave_one_holder():
    school = create_school("OSK Dwoch Wlascicieli")
    first = create_membership(
        create_user("owner-first@example.com"), school, OWNER_WORK_PERMISSIONS
    )
    second = create_membership(
        create_user("owner-second@example.com"), school, OWNER_WORK_PERMISSIONS
    )

    barrier = threading.Barrier(2)
    statuses: list[int] = []
    statuses_lock = threading.Lock()

    def _suspend(actor, target):
        try:
            url = reverse(
                "school-staff-status",
                kwargs={"school_uuid": school.uuid, "staff_uuid": target.user.uuid},
            )
            client = authenticated_client(actor.user)
            barrier.wait(timeout=5)
            response = client.patch(
                url, {"status": SchoolStaffMembershipStatus.SUSPENDED}, format="json"
            )
            with statuses_lock:
                statuses.append(response.status_code)
        finally:
            connections.close_all()

    threads = [
        threading.Thread(target=_suspend, args=(first, second)),
        threading.Thread(target=_suspend, args=(second, first)),
    ]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join(timeout=20)

    assert sorted(statuses) == [200, 403]
    active = SchoolStaffMembership.objects.filter(
        school=school, status=SchoolStaffMembershipStatus.ACTIVE
    )
    assert active.count() == 1
