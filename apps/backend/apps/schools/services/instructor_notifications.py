"""Notifications for instructor assignment workflows."""

from apps.common.panel_urls import school_student_instructor_url, student_course_url
from apps.users.models import (
    UserNotificationPriority,
    UserNotificationStatus,
    UserNotificationType,
)
from apps.users.services.notifications import create_user_notification

from ..models import SchoolStaffMembership, SchoolStaffMembershipStatus
from ..permissions import has_school_permission
from ..presenters.users import get_user_display_name


def get_instructor_display_name(instructor):
    if instructor is None:
        return ""
    return get_user_display_name(instructor.user)


def get_student_course_action_url(enrollment):
    return student_course_url(enrollment)


def get_school_student_action_url(enrollment):
    return school_student_instructor_url(enrollment)


def get_student_display_name(enrollment):
    return get_user_display_name(enrollment.user)


def get_school_student_manager_users(school, *, extra_user=None):
    users = []
    seen_user_ids = set()
    for membership in SchoolStaffMembership.objects.filter(
        school=school,
        status=SchoolStaffMembershipStatus.ACTIVE,
    ).select_related("user"):
        if not has_school_permission(membership, "canManageStudents"):
            continue
        users.append(membership.user)
        seen_user_ids.add(membership.user_id)

    if extra_user is not None and extra_user.id not in seen_user_ids:
        users.append(extra_user)

    return users


def notify_student_about_instructor_assignment(enrollment, *, instructor):
    if instructor is None:
        return None

    instructor_name = get_instructor_display_name(instructor)
    return create_user_notification(
        user=enrollment.user,
        notification_type=UserNotificationType.INSTRUCTOR_ASSIGNED,
        title="Przypisano instruktora",
        message=(f"Szkoła {enrollment.school.name} przypisała Ci instruktora: {instructor_name}."),
        status=UserNotificationStatus.SUCCESS,
        priority=UserNotificationPriority.MEDIUM,
        school_name=enrollment.school.name,
        action_url=get_student_course_action_url(enrollment),
        action_label="Zobacz kurs",
    )


def notify_instructor_about_student_assignment(enrollment, *, instructor):
    if instructor is None:
        return None

    return create_user_notification(
        user=instructor.user,
        notification_type=UserNotificationType.NEW_STUDENT_ASSIGNED,
        title="Przypisano kursanta",
        message=(
            f"Do Twojej listy w {enrollment.school.name} przypisano kursanta "
            f"{get_student_display_name(enrollment)} (kat. {enrollment.category})."
        ),
        status=UserNotificationStatus.INFO,
        priority=UserNotificationPriority.MEDIUM,
        school_name=enrollment.school.name,
        action_url=get_school_student_action_url(enrollment),
        action_label="Zobacz kursanta",
    )


def notify_about_course_instructor_assignment(enrollment, *, instructor):
    notify_student_about_instructor_assignment(enrollment, instructor=instructor)
    notify_instructor_about_student_assignment(enrollment, instructor=instructor)


def notify_student_about_instructor_proposal(proposal):
    instructor_name = get_instructor_display_name(proposal.proposed_instructor)
    reason = proposal.get_reason_display().lower()
    message = (
        f"Szkoła {proposal.school.name} proponuje zmianę instruktora na "
        f"{instructor_name}. Powód: {reason}."
    )
    if proposal.message:
        message = f"{message} Wiadomość szkoły: {proposal.message}"

    return create_user_notification(
        user=proposal.enrollment.user,
        notification_type=UserNotificationType.INSTRUCTOR_PROPOSAL,
        title="Propozycja innego instruktora",
        message=message,
        status=UserNotificationStatus.INFO,
        priority=UserNotificationPriority.HIGH,
        school_name=proposal.school.name,
        action_url=get_student_course_action_url(proposal.enrollment),
        action_label="Odpowiedz na propozycję",
    )


def notify_school_about_instructor_proposal_response(
    proposal,
    *,
    accepted: bool,
    response_note: str = "",
):
    student_name = get_student_display_name(proposal.enrollment)
    instructor_name = get_instructor_display_name(proposal.proposed_instructor)
    decision = "zaakceptował" if accepted else "odrzucił"
    title = (
        "Kursant zaakceptował propozycję instruktora"
        if accepted
        else "Kursant odrzucił propozycję instruktora"
    )
    message = (
        f"Kursant {student_name} {decision} propozycję instruktora "
        f"{instructor_name} w {proposal.school.name}."
    )
    if response_note:
        message = f"{message} Notatka kursanta: {response_note}"

    status = UserNotificationStatus.SUCCESS if accepted else UserNotificationStatus.WARNING
    priority = UserNotificationPriority.MEDIUM if accepted else UserNotificationPriority.HIGH

    for user in get_school_student_manager_users(
        proposal.school,
        extra_user=proposal.created_by,
    ):
        create_user_notification(
            user=user,
            notification_type=UserNotificationType.INSTRUCTOR_PROPOSAL_RESPONSE,
            title=title,
            message=message,
            status=status,
            priority=priority,
            school_name=proposal.school.name,
            action_url=get_school_student_action_url(proposal.enrollment),
            action_label="Otwórz kartę kursanta",
        )
