"""L26-MKT-01 - inquiries are kept for two years and then deleted.

Owner's ruling of 2026-07-31. Unlike the funnel log, this table can name a
person, so the window is a privacy clock rather than an answer to growth.
"""

from datetime import timedelta

import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.common.retention import months_before
from apps.licensing.models import LicenseCategory
from apps.schools.models import StudentLead
from apps.schools.services.student_lead_retention import (
    STUDENT_LEAD_RETENTION_MONTHS,
    purge_expired_student_leads,
)
from tests.helpers.schools import create_school

pytestmark = pytest.mark.django_db


def _inquiry(school, *, age_days, name="Ola"):
    lead = StudentLead.objects.create(
        school=school,
        category=LicenseCategory.objects.get(code="B"),
        name=name,
        phone="+48 601 202 303",
    )
    # created_at is auto_now_add, so the age has to be written afterwards.
    StudentLead.objects.filter(pk=lead.pk).update(
        created_at=timezone.now() - timedelta(days=age_days)
    )
    return lead


def test_an_inquiry_past_two_years_is_deleted():
    school = create_school("OSK Retencja Zapytan")
    _inquiry(school, age_days=800, name="Stara")

    purged = purge_expired_student_leads()

    assert purged == 1
    assert StudentLead.objects.count() == 0


def test_an_inquiry_inside_the_window_stays():
    school = create_school("OSK Retencja Swieza")
    _inquiry(school, age_days=700, name="Swieza")

    purge_expired_student_leads()

    assert StudentLead.objects.count() == 1


def test_the_clock_runs_from_arrival_not_from_handling():
    # An inquiry nobody ever touched is exactly the one with no reason to
    # survive, so it must not outlive the ones somebody closed.
    school = create_school("OSK Retencja Nietkniete")
    _inquiry(school, age_days=800, name="Nietknieta")

    purge_expired_student_leads()

    assert StudentLead.objects.count() == 0


def test_the_command_reports_without_deleting_on_a_dry_run():
    school = create_school("OSK Retencja Sucho")
    _inquiry(school, age_days=900)

    call_command("purge_expired_student_leads", "--dry-run")

    assert StudentLead.objects.count() == 1


def test_the_command_deletes():
    school = create_school("OSK Retencja Komenda")
    _inquiry(school, age_days=900)

    call_command("purge_expired_student_leads")

    assert StudentLead.objects.count() == 0


def test_the_window_is_calendar_months_not_a_day_count():
    # A day count drifts across leap years; the cutoff has to land on the same
    # date two years back.
    now = timezone.now().replace(month=6, day=15)

    cutoff = months_before(now, STUDENT_LEAD_RETENTION_MONTHS)

    assert cutoff.year == now.year - 2
    assert (cutoff.month, cutoff.day) == (6, 15)


def test_the_leap_day_clamps_instead_of_raising():
    leap_day = timezone.now().replace(year=2028, month=2, day=29)

    cutoff = months_before(leap_day, STUDENT_LEAD_RETENTION_MONTHS)

    assert (cutoff.year, cutoff.month, cutoff.day) == (2026, 2, 28)
