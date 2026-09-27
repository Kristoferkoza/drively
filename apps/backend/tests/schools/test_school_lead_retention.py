"""L26-SUPPLY-08 - a declined or unresponsive school lead is anonymised after
a year, closing the gap `decyzje-2026.md` left open when SUPPLY-01 shipped
the decision without the command.
"""

from datetime import timedelta

import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.common.retention import months_before
from apps.schools.models import SchoolLead
from apps.schools.models.office_choices import (
    SchoolLeadCity,
    SchoolLeadDeclineReason,
    SchoolLeadInstructorCount,
    SchoolLeadStatus,
)
from apps.schools.services.school_lead_retention import (
    SCHOOL_LEAD_RETENTION_MONTHS,
    anonymize_expired_school_leads,
)

pytestmark = pytest.mark.django_db


def _lead(*, status, status_age_days, name="Jan Nowak"):
    lead = SchoolLead.objects.create(
        school_name="OSK Retencja",
        city=SchoolLeadCity.WARSAW,
        contact_name=name,
        phone="600100200",
        email="jan@example.pl",
        instructor_count=SchoolLeadInstructorCount.SOLO,
        contact_consent=True,
        status=status,
        decline_reason=(
            SchoolLeadDeclineReason.COMMISSION if status == SchoolLeadStatus.DECLINED else ""
        ),
    )
    # status_changed_at is stamped by the admin's save_model, not by the
    # model itself, so a plain create() has to backdate it by hand.
    SchoolLead.objects.filter(pk=lead.pk).update(
        status_changed_at=timezone.now() - timedelta(days=status_age_days)
    )
    return lead


def test_a_declined_lead_past_a_year_loses_its_contact_details():
    lead = _lead(status=SchoolLeadStatus.DECLINED, status_age_days=400)

    touched = anonymize_expired_school_leads()

    assert touched == 1
    lead.refresh_from_db()
    assert lead.contact_name == "Kontakt usunięty"
    assert lead.phone == ""
    assert lead.email == ""
    assert lead.anonymized_at is not None


def test_an_unresponsive_lead_past_a_year_is_anonymised_too():
    lead = _lead(status=SchoolLeadStatus.UNRESPONSIVE, status_age_days=400)

    anonymize_expired_school_leads()

    lead.refresh_from_db()
    assert lead.email == ""


def test_the_funnel_fields_survive_anonymisation():
    """SUPPLY-01 §6 measures these; anonymising is about the contact channel,
    not the test the row exists to run."""
    lead = _lead(status=SchoolLeadStatus.DECLINED, status_age_days=400)

    anonymize_expired_school_leads()

    lead.refresh_from_db()
    assert lead.city == SchoolLeadCity.WARSAW
    assert lead.instructor_count == SchoolLeadInstructorCount.SOLO
    assert lead.decline_reason == SchoolLeadDeclineReason.COMMISSION


def test_a_lead_inside_the_window_stays_untouched():
    lead = _lead(status=SchoolLeadStatus.DECLINED, status_age_days=300)

    anonymize_expired_school_leads()

    lead.refresh_from_db()
    assert lead.email == "jan@example.pl"


def test_an_open_lead_never_ages_out():
    """NEW through COMMITTED are still a live conversation; ONBOARDED is a
    real customer whose details belong to their own account now."""
    for status in (
        SchoolLeadStatus.NEW,
        SchoolLeadStatus.CONTACTED,
        SchoolLeadStatus.QUALIFIED,
        SchoolLeadStatus.COMMITTED,
        SchoolLeadStatus.ONBOARDED,
    ):
        _lead(status=status, status_age_days=900, name=f"Kontakt {status}")

    touched = anonymize_expired_school_leads()

    assert touched == 0


def test_anonymising_twice_touches_nothing_the_second_time():
    _lead(status=SchoolLeadStatus.DECLINED, status_age_days=400)

    first = anonymize_expired_school_leads()
    second = anonymize_expired_school_leads()

    assert first == 1
    assert second == 0


def test_the_command_reports_without_anonymising_on_a_dry_run():
    lead = _lead(status=SchoolLeadStatus.DECLINED, status_age_days=400)

    call_command("anonymize_expired_school_leads", "--dry-run")

    lead.refresh_from_db()
    assert lead.email == "jan@example.pl"


def test_the_command_anonymises():
    lead = _lead(status=SchoolLeadStatus.DECLINED, status_age_days=400)

    call_command("anonymize_expired_school_leads")

    lead.refresh_from_db()
    assert lead.email == ""


def test_the_window_is_calendar_months_not_a_day_count():
    now = timezone.now().replace(month=6, day=15)

    cutoff = months_before(now, SCHOOL_LEAD_RETENTION_MONTHS)

    assert cutoff.year == now.year - 1
    assert (cutoff.month, cutoff.day) == (6, 15)
