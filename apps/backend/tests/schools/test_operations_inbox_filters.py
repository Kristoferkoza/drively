"""The query layer around the operations inbox: what the filters select, what the counts and
dates tell the filter and the row, and what a bad value does; the read model is in
``test_operations_inbox.py``.
"""

from datetime import timedelta

import pytest
from django.utils import timezone

from apps.licensing.models import LicenseCategory
from apps.schools.models import (
    LessonOfficialEntryStatus,
)
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
    create_vehicle,
)
from tests.schools.lessons.factories import LessonOfficialEntryFactory

pytestmark = pytest.mark.django_db

INBOX_URL = "/api/v1/schools/memberships/{uuid}/operations/inbox/"


def _manager_client(school):
    user = create_user(f"inbox-filter-manager-{school.pk}@example.com")
    create_membership(user, school, MANAGER_WORK_PERMISSIONS)
    return authenticated_client(user)


def _school_with_mixed_inbox():
    """A school whose inbox spans two buckets: an overdue documentation entry
    and a vehicle inspection that only expires in a month."""
    overdue = LessonOfficialEntryFactory(
        status=LessonOfficialEntryStatus.DRAFT,
        ended_at=timezone.now() - timedelta(hours=300),
    )
    create_vehicle(
        overdue.school,
        LicenseCategory.objects.get(code="B"),
        brand="Skoda",
        model="Fabia",
        year=2024,
        inspection_valid_until=timezone.localdate() + timedelta(days=30),
    )
    return overdue.school


def test_bucket_filter_returns_only_that_bucket():
    school = _school_with_mixed_inbox()
    client = _manager_client(school)

    response = client.get(INBOX_URL.format(uuid=school.uuid), {"bucket": "OVERDUE"})

    assert response.status_code == 200
    assert response.data["items"]
    assert {item["bucket"] for item in response.data["items"]} == {"OVERDUE"}
    assert response.data["totalCount"] == len(response.data["items"])


def test_counts_describe_the_unfiltered_inbox():
    """Counts label the filter controls, so they must not shrink with the
    filter they label, otherwise the office reads "0 later" as "nothing left"."""
    school = _school_with_mixed_inbox()
    client = _manager_client(school)

    unfiltered = client.get(INBOX_URL.format(uuid=school.uuid))
    filtered = client.get(INBOX_URL.format(uuid=school.uuid), {"bucket": "OVERDUE"})

    assert filtered.data["counts"] == unfiltered.data["counts"]
    assert filtered.data["totalCount"] < unfiltered.data["counts"]["total"]


def test_urgent_filter_keeps_only_urgent_items():
    school = _school_with_mixed_inbox()
    client = _manager_client(school)

    response = client.get(INBOX_URL.format(uuid=school.uuid), {"urgent": "true"})

    assert response.status_code == 200
    assert response.data["items"]
    assert all(item["urgent"] for item in response.data["items"])
    assert response.data["counts"]["urgent"] == response.data["totalCount"]


def test_paging_splits_the_list_without_losing_items():
    school = _school_with_mixed_inbox()
    client = _manager_client(school)

    first = client.get(INBOX_URL.format(uuid=school.uuid), {"limit": 1, "offset": 0})
    second = client.get(INBOX_URL.format(uuid=school.uuid), {"limit": 1, "offset": 1})

    assert len(first.data["items"]) == 1
    assert len(second.data["items"]) == 1
    assert first.data["items"][0]["id"] != second.data["items"][0]["id"]
    assert first.data["totalCount"] == second.data["totalCount"]


def test_most_pressing_item_comes_first():
    school = _school_with_mixed_inbox()
    client = _manager_client(school)

    response = client.get(INBOX_URL.format(uuid=school.uuid))

    assert response.data["items"][0]["bucket"] == "OVERDUE"


def test_unknown_filter_value_is_rejected_not_ignored():
    school = _school_with_mixed_inbox()
    client = _manager_client(school)

    bucket = client.get(INBOX_URL.format(uuid=school.uuid), {"bucket": "wczoraj"})
    urgent = client.get(INBOX_URL.format(uuid=school.uuid), {"urgent": "moze"})
    event_type = client.get(INBOX_URL.format(uuid=school.uuid), {"eventType": "platnosc"})

    assert bucket.status_code == 400
    assert urgent.status_code == 400
    assert event_type.status_code == 400


def test_empty_bucket_filter_behaves_like_no_filter():
    school = _school_with_mixed_inbox()
    client = _manager_client(school)

    response = client.get(INBOX_URL.format(uuid=school.uuid), {"bucket": ""})
    unfiltered = client.get(INBOX_URL.format(uuid=school.uuid))

    assert response.status_code == 200
    assert response.data["totalCount"] == unfiltered.data["totalCount"]


def test_filters_do_not_widen_scope_for_a_school_outsider():
    school = _school_with_mixed_inbox()
    outsider = create_user("inbox-filter-outsider@example.com")
    create_school("OSK Obca Skrzynka")
    client = authenticated_client(outsider)

    response = client.get(INBOX_URL.format(uuid=school.uuid), {"bucket": "OVERDUE"})

    assert response.status_code == 404


def test_bucket_totals_follow_the_filters_and_ignore_the_page():
    """A bucket's heading counts what the filters select, not what fits on one page."""
    school = _school_with_mixed_inbox()
    client = _manager_client(school)

    page = client.get(INBOX_URL.format(uuid=school.uuid), {"limit": 1, "offset": 0})
    urgent = client.get(INBOX_URL.format(uuid=school.uuid), {"urgent": "true"})

    assert len(page.data["items"]) == 1
    assert page.data["totalCount"] > 1
    assert sum(entry["count"] for entry in page.data["totalByBucket"]) == page.data["totalCount"]

    urgent_buckets = {entry["bucket"] for entry in urgent.data["totalByBucket"]}
    all_buckets = {entry["bucket"] for entry in urgent.data["counts"]["byBucket"]}
    assert (
        sum(entry["count"] for entry in urgent.data["totalByBucket"]) == urgent.data["totalCount"]
    )
    # The vehicle due in a month is not urgent: the filter drops its bucket.
    assert urgent_buckets < all_buckets


def test_event_type_filter_returns_only_that_kind_and_keeps_the_counts():
    school = _school_with_mixed_inbox()
    client = _manager_client(school)

    unfiltered = client.get(INBOX_URL.format(uuid=school.uuid))
    response = client.get(
        INBOX_URL.format(uuid=school.uuid), {"eventType": "vehicle_document_expiring"}
    )

    assert response.status_code == 200
    assert response.data["items"]
    assert {item["eventType"] for item in response.data["items"]} == {"VEHICLE_DOCUMENT_EXPIRING"}
    assert response.data["counts"] == unfiltered.data["counts"]


def test_counts_by_type_carry_the_label_the_filter_shows():
    school = _school_with_mixed_inbox()
    client = _manager_client(school)

    response = client.get(INBOX_URL.format(uuid=school.uuid))

    labels = {entry["eventType"]: entry["label"] for entry in response.data["counts"]["byType"]}
    assert labels["VEHICLE_DOCUMENT_EXPIRING"] == "Wygasający dokument pojazdu"
    assert labels["LESSON_DOCUMENTATION_MISSING"] == "Brak dokumentacji jazdy"


def test_a_deadline_set_by_a_calendar_date_says_it_has_no_hour():
    school = _school_with_mixed_inbox()
    client = _manager_client(school)

    response = client.get(INBOX_URL.format(uuid=school.uuid))

    date_only = {item["eventType"]: item["dueDateOnly"] for item in response.data["items"]}
    assert date_only["VEHICLE_DOCUMENT_EXPIRING"] is True
    assert date_only["LESSON_DOCUMENTATION_MISSING"] is False
