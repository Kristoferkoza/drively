"""Once a week the school hears what its week looked like, without opening anything.

One report per recipient per week, guarded by a query rather than a flag because the scheduler re-runs due tasks on restart; money appears only for a reader with `finances:view`, and who speaks for the school is the same explicit permission the other gates check.
"""

from datetime import timedelta

from django.utils import timezone

from apps.common.db_scope import global_scope
from apps.common.panel_urls import school_analytics_url
from apps.users.models.notifications import (
    UserNotification,
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

from ..capabilities import has_capability
from ..models import (
    CourseEnrollment,
    DrivingLesson,
    DrivingLessonStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..permissions import has_school_permission

REPORT_TITLE = "Tygodniowy raport szkoły"
REPORT_ACTION_LABEL = "Otwórz analitykę"


def week_start(now) -> object:
    """Monday of the current week, in local time.

    A calendar week rather than seven days back, so two recipients describe the same week.
    """

    today = timezone.localtime(now).date()
    return today - timedelta(days=today.weekday())


def build_weekly_report(*, school, since, until, show_money: bool) -> dict:
    # A management command has no request and therefore no floor, so the read
    # says out loud that it crosses schools.
    with global_scope():
        return _build_weekly_report(school=school, since=since, until=until, show_money=show_money)


def _build_weekly_report(*, school, since, until, show_money: bool) -> dict:
    enrollments = CourseEnrollment.objects.filter(
        school=school,
        started_at__gte=since,
        started_at__lt=until,
    ).count()
    lessons = DrivingLesson.objects.filter(
        school=school,
        status=DrivingLessonStatus.COMPLETED,
        starts_at__date__gte=since,
        starts_at__date__lt=until,
    ).count()
    active = CourseEnrollment.objects.filter(
        school=school,
        status="ACTIVE",
        closed_at__isnull=True,
    ).count()

    report = {
        "newEnrollments": enrollments,
        "completedLessons": lessons,
        "activeStudents": active,
    }
    if show_money:
        from apps.schools.models import CourseInstallment

        report["paidInstallments"] = CourseInstallment.objects.filter(
            enrollment__school=school,
            paid_at__date__gte=since,
            paid_at__date__lt=until,
        ).count()
    return report


def build_report_message(report: dict) -> str:
    parts = [
        f"Nowe zapisy: {report['newEnrollments']}.",
        f"Zrealizowane jazdy: {report['completedLessons']}.",
        f"Aktywni kursanci: {report['activeStudents']}.",
    ]
    if "paidInstallments" in report:
        parts.append(f"Opłacone raty: {report['paidInstallments']}.")
    return " ".join(parts)


def has_report_for_week(*, user, since) -> bool:
    return UserNotification.objects.filter(
        user=user,
        type=UserNotificationType.SCHOOL_WEEKLY_REPORT,
        created_at__date__gte=since,
    ).exists()


def notify_school_weekly_reports(*, now=None) -> int:
    """Send one report per school manager for the current week. Returns how many."""

    now = now or timezone.now()
    since = week_start(now)
    until = since + timedelta(days=7)

    # A revoked membership keeps its `permissions` map, so without this filter
    # a fired manager would keep receiving the school's weekly figures.
    memberships = (
        SchoolStaffMembership.objects.filter(
            school__is_active=True,
            status=SchoolStaffMembershipStatus.ACTIVE,
        )
        .select_related("school", "user")
        .order_by("school_id", "id")
    )

    sent = 0
    for membership in memberships.iterator():
        if not has_school_permission(membership, "canManageSchoolOperations"):
            continue
        if has_report_for_week(user=membership.user, since=since):
            continue

        show_money = has_capability(membership, "finances:view")
        report = build_weekly_report(
            school=membership.school,
            since=since,
            until=until,
            show_money=show_money,
        )
        create_user_notification(
            user=membership.user,
            title=REPORT_TITLE,
            message=build_report_message(report),
            notification_type=UserNotificationType.SCHOOL_WEEKLY_REPORT,
            status=UserNotificationStatus.INFO,
            priority=UserNotificationPriority.LOW,
            school_name=membership.school.name,
            action_url=school_analytics_url(membership.school),
            action_label=REPORT_ACTION_LABEL,
        )
        sent += 1
    return sent
