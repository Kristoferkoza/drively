"""L26-OPER-05 - support reports are kept for a year and then deleted.

Owner's ruling of 2026-09-02. A report can carry a name and a contact e-mail,
so the window is a privacy clock rather than an answer to growth.
"""

from datetime import timedelta

import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.common.models import SupportReport, SupportSurface
from apps.common.support_retention import (
    SUPPORT_REPORT_RETENTION_MONTHS,
    purge_expired_support_reports,
)

pytestmark = pytest.mark.django_db


def _report(*, age_days, contact_email="stary@example.com"):
    report = SupportReport.objects.create(
        surface=SupportSurface.WEB_PUBLIC,
        subject="Stare zgłoszenie",
        message="Treść nieistotna dla testu retencji.",
        contact_email=contact_email,
    )
    # created_at is auto_now_add, so the age has to be written afterwards.
    SupportReport.objects.filter(pk=report.pk).update(
        created_at=timezone.now() - timedelta(days=age_days)
    )
    return report


def test_a_report_past_twelve_months_is_deleted():
    _report(age_days=400)

    purged = purge_expired_support_reports()

    assert purged == 1
    assert SupportReport.objects.count() == 0


def test_a_report_inside_the_window_stays():
    _report(age_days=300)

    purge_expired_support_reports()

    assert SupportReport.objects.count() == 1


def test_the_clock_runs_from_submission_not_from_resolution():
    # A report nobody ever answered is exactly the one with no reason to
    # survive the longest.
    _report(age_days=400)

    purge_expired_support_reports()

    assert SupportReport.objects.count() == 0


def test_the_command_reports_without_deleting_on_a_dry_run():
    _report(age_days=400)

    call_command("purge_expired_support_reports", "--dry-run")

    assert SupportReport.objects.count() == 1


def test_the_command_deletes():
    _report(age_days=400)

    call_command("purge_expired_support_reports")

    assert SupportReport.objects.count() == 0


def test_the_retention_window_is_twelve_months():
    assert SUPPORT_REPORT_RETENTION_MONTHS == 12
