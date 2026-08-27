"""L26-AN-09 slice 2/2: the panel stops waiting to be visited.

The interesting cases are all about not sending twice and not telling the wrong
person about money. The report itself is three counts.
"""

from datetime import date, timedelta

import pytest
from django.core.management import call_command
from django.utils import timezone

from apps.schools.models import CourseEnrollment, SchoolStaffMembershipStatus
from apps.schools.permissions import (
    EMPTY_WORK_PERMISSIONS,
    INSTRUCTOR_WORK_PERMISSIONS,
    OWNER_WORK_PERMISSIONS,
)
from apps.schools.services.weekly_analytics_report import (
    notify_school_weekly_reports,
    week_start,
)
from apps.users.models.notifications import UserNotification, UserNotificationType
from tests.helpers.schools import (
    create_membership,
    create_school,
    create_user,
)

pytestmark = pytest.mark.django_db


def _manager(school, email="report-owner@example.com", permissions=None):
    return create_membership(
        create_user(email),
        school,
        permissions or OWNER_WORK_PERMISSIONS,
        position="Właścicielka",
        categories=["B"],
    )


def _enroll(school, email, started_at=None):
    return CourseEnrollment.objects.create(
        user=create_user(email),
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=started_at or timezone.localdate(),
        practice_done=1,
        practice_required=30,
    )


def _reports_for(user):
    return UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.SCHOOL_WEEKLY_REPORT,
    )


def test_a_manager_receives_one_report():
    school = create_school("OSK Raport")
    membership = _manager(school)
    _enroll(school, "report-student@example.com")

    assert notify_school_weekly_reports() == 1

    report = _reports_for(membership.user).get()
    assert "Nowe zapisy: 1" in report.message
    assert report.school_name == school.name


def test_a_second_run_in_the_same_week_sends_nothing():
    """The ticker re-runs every due task on restart, so once is never given."""
    school = create_school("OSK Raport")
    membership = _manager(school)

    assert notify_school_weekly_reports() == 1
    assert notify_school_weekly_reports() == 0
    assert _reports_for(membership.user).count() == 1


def test_an_instructor_speaks_for_a_room_and_gets_nothing():
    school = create_school("OSK Raport")
    instructor = create_membership(
        create_user("report-instructor@example.com"),
        school,
        INSTRUCTOR_WORK_PERMISSIONS,
        position="Instruktor",
        categories=["B"],
    )

    notify_school_weekly_reports()

    assert not _reports_for(instructor.user).exists()


def test_a_finance_only_membership_gets_no_report():
    """QA-SEC-003: ``canManageFinances`` alone used to read as ``is_manager``
    and receive the weekly report meant for whoever runs the school."""
    school = create_school("OSK Raport")
    finance_only = create_membership(
        create_user("report-finance-only@example.com"),
        school,
        {**EMPTY_WORK_PERMISSIONS, "canManageFinances": True},
        position="Księgowa",
    )

    notify_school_weekly_reports()

    assert not _reports_for(finance_only.user).exists()


def test_a_membership_with_only_the_explicit_permission_gets_the_report():
    school = create_school("OSK Raport")
    operations_only = create_membership(
        create_user("report-operations-only@example.com"),
        school,
        {**EMPTY_WORK_PERMISSIONS, "canManageSchoolOperations": True},
        position="Kierownik operacyjny",
    )
    _enroll(school, "report-operations-student@example.com")

    assert notify_school_weekly_reports() == 1
    assert _reports_for(operations_only.user).count() == 1


def test_a_revoked_managers_permissions_stay_but_the_report_stops():
    """QA-SEC-003 (F2): revoking a membership does not clear its stored
    ``permissions`` map, only its ``status``, so the population query has to
    check both. Without it, a fired manager who still carries
    ``canManageSchoolOperations`` would keep receiving the school's figures."""
    school = create_school("OSK Raport")
    membership = _manager(school, "report-revoked@example.com")
    membership.status = SchoolStaffMembershipStatus.REVOKED
    membership.save(update_fields=["status"])

    assert notify_school_weekly_reports() == 0
    assert not _reports_for(membership.user).exists()


def test_a_manager_without_finances_gets_the_report_without_the_money_line():
    """Same report, one line fewer - not a different report."""
    school = create_school("OSK Raport")
    permissions = {**OWNER_WORK_PERMISSIONS, "canViewFinances": False, "canManageFinances": False}
    membership = _manager(school, "report-nofinance@example.com", permissions)

    notify_school_weekly_reports()

    message = _reports_for(membership.user).get().message
    assert "Nowe zapisy" in message
    assert "Opłacone raty" not in message


def test_a_manager_with_finances_gets_the_money_line():
    school = create_school("OSK Raport")
    membership = _manager(school, "report-finance@example.com")

    notify_school_weekly_reports()

    assert "Opłacone raty" in _reports_for(membership.user).get().message


def test_each_manager_of_a_school_gets_their_own():
    school = create_school("OSK Raport")
    first = _manager(school, "report-owner-a@example.com")
    second = _manager(school, "report-owner-b@example.com")

    assert notify_school_weekly_reports() == 2
    assert _reports_for(first.user).count() == 1
    assert _reports_for(second.user).count() == 1


def test_the_report_counts_only_this_week():
    school = create_school("OSK Raport")
    membership = _manager(school)
    _enroll(school, "report-recent@example.com")
    _enroll(
        school, "report-old@example.com", started_at=week_start(timezone.now()) - timedelta(days=3)
    )

    notify_school_weekly_reports()

    assert "Nowe zapisy: 1" in _reports_for(membership.user).get().message


def test_week_start_is_monday():
    thursday = timezone.make_aware(
        timezone.datetime(2026, 8, 6, 12, 0),
        timezone.get_current_timezone(),
    )

    assert week_start(thursday) == date(2026, 8, 3)


def test_the_command_runs_the_service():
    school = create_school("OSK Raport")
    membership = _manager(school)

    call_command("notify_school_weekly_reports")

    assert _reports_for(membership.user).count() == 1
