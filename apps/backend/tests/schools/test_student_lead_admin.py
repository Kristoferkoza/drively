"""L26-MKT-06 - the Drively team can read learner inquiries and change nothing.

The funnel had no window: whether inquiries arrive at all, and whether schools
answer them, could only be established from a database shell. The admin list is
that window, and read-only is the whole design. A team member who moved a status
from here would put a school's queue in a state the school never chose and make
`handled_by` name somebody who never made the call.
"""

import pytest
from django.contrib import admin
from django.contrib.auth import get_user_model
from django.test import Client

from apps.licensing.models import LicenseCategory
from apps.schools.models import StudentLead, StudentLeadStatus
from tests.helpers.schools import create_school

pytestmark = pytest.mark.django_db

CHANGELIST_URL = "/admin/schools/studentlead/"


@pytest.fixture()
def staff_client():
    user = get_user_model().objects.create_superuser(
        email="zespol@drively.com",
        password="StrongPass123!",
    )
    client = Client()
    client.force_login(user)
    return client


@pytest.fixture()
def lead():
    school = create_school(name="OSK Zapytania")
    return StudentLead.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        name="Ola",
        phone="+48 601 000 111",
        message="Kiedy zaczyna sie kurs wieczorowy?",
    )


def test_the_team_sees_an_inquiry_with_the_school_it_was_sent_to(staff_client, lead):
    response = staff_client.get(CHANGELIST_URL)

    assert response.status_code == 200
    body = response.content.decode()
    assert lead.name in body
    assert lead.school.name in body


def test_the_list_filters_by_status_and_by_school(staff_client, lead):
    other = StudentLead.objects.create(
        school=create_school(name="OSK Inna"),
        category=LicenseCategory.objects.get(code="B"),
        name="Bartek",
        email="bartek@example.com",
        status=StudentLeadStatus.CONTACTED,
    )

    by_school = staff_client.get(f"{CHANGELIST_URL}?school__id__exact={lead.school_id}")
    by_status = staff_client.get(f"{CHANGELIST_URL}?status__exact={StudentLeadStatus.NEW}")

    for response in (by_school, by_status):
        assert response.status_code == 200
        assert lead.name in response.content.decode()
        assert other.name not in response.content.decode()


def test_the_contact_channel_is_one_click_deeper_than_the_funnel(staff_client, lead):
    """The list answers "does the funnel work", the detail answers one inquiry."""
    changelist = staff_client.get(CHANGELIST_URL).content.decode()
    detail = staff_client.get(f"{CHANGELIST_URL}{lead.pk}/change/").content.decode()

    assert lead.phone not in changelist
    assert lead.phone in detail


def test_nobody_adds_edits_or_deletes_an_inquiry_from_here(staff_client, lead):
    model_admin = admin.site._registry[StudentLead]
    request = staff_client.get(CHANGELIST_URL).wsgi_request

    assert model_admin.has_view_permission(request) is True
    assert model_admin.has_add_permission(request) is False
    assert model_admin.has_change_permission(request, lead) is False
    assert model_admin.has_delete_permission(request, lead) is False


def test_the_status_the_school_set_survives_a_visit(staff_client, lead):
    staff_client.post(
        f"{CHANGELIST_URL}{lead.pk}/change/",
        {"status": StudentLeadStatus.CONTACTED},
    )
    lead.refresh_from_db()

    assert lead.status == StudentLeadStatus.NEW
