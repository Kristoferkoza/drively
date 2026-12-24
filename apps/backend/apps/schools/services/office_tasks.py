"""Office tasks the inbox cannot derive."""

from django.utils import timezone
from rest_framework.exceptions import ValidationError as DRFValidationError

from ..models import (
    CourseEnrollment,
    OfficeTask,
    OfficeTaskStatus,
    SchoolStaffMembership,
    SchoolStaffMembershipStatus,
)
from ..presenters.users import get_user_display_name
from ..selectors.branch_scope import apply_branch_scope_or_unfiled
from ..selectors.students import apply_student_scope
from .branches import resolve_creation_branch


def get_office_tasks(membership):
    """The tasks ``membership`` may read and close: one queryset for
    the list and the single-task route, so a task outside the reach is not
    found rather than merely refused."""
    return apply_branch_scope_or_unfiled(
        OfficeTask.objects.filter(school=membership.school), membership
    )


def build_office_task_list(membership, *, include_done=False) -> dict:
    tasks = get_office_tasks(membership).select_related("assigned_to__user", "enrollment__user")
    if not include_done:
        tasks = tasks.filter(status=OfficeTaskStatus.OPEN)

    today = timezone.localdate()
    rows = []
    for task in tasks:
        assignee = task.assigned_to.user if task.assigned_to else None
        student = task.enrollment.user if task.enrollment else None
        rows.append(
            {
                "uuid": task.uuid,
                "title": task.title,
                "note": task.note,
                "dueOn": task.due_on,
                "status": task.status,
                "isOverdue": (
                    task.status == OfficeTaskStatus.OPEN
                    and task.due_on is not None
                    and task.due_on < today
                ),
                "assigneeName": (get_user_display_name(assignee) if assignee else ""),
                "studentName": (get_user_display_name(student) if student else ""),
                "studentCourseUuid": task.enrollment.uuid if task.enrollment else None,
                "completedAt": task.completed_at,
            }
        )

    return {
        "tasks": rows,
        "openCount": sum(1 for row in rows if row["status"] == OfficeTaskStatus.OPEN),
        "overdueCount": sum(1 for row in rows if row["isOverdue"]),
    }


def create_office_task(
    membership,
    *,
    title,
    note="",
    due_on=None,
    assignee_uuid=None,
    course_uuid=None,
    branch_uuid=None,
):
    if not title.strip():
        raise DRFValidationError({"title": "Napisz, co trzeba zrobić."}, code="title_required")

    assignee = None
    if assignee_uuid:
        assignee = SchoolStaffMembership.objects.filter(
            school=membership.school,
            user__uuid=assignee_uuid,
            status=SchoolStaffMembershipStatus.ACTIVE,
        ).first()
        if assignee is None:
            raise DRFValidationError(
                {"assigneeUuid": "Nie znaleziono pracownika w tej szkole."},
                code="staff_member_not_found",
            )

    enrollment = None
    if course_uuid:
        # The creator's own reach, because the answer names the student.
        enrollment = (
            apply_student_scope(
                CourseEnrollment.objects.filter(school=membership.school), membership
            )
            .filter(uuid=course_uuid)
            .first()
        )
        if enrollment is None:
            raise DRFValidationError(
                {"courseUuid": "Nie znaleziono kursanta w tej szkole."}, code="student_not_found"
            )

    return OfficeTask.objects.create(
        school=membership.school,
        # Filed where the creator says, because the home-branch resolver falls
        # back to the school default and a branch-scoped office then could not
        # see the task it had just created, and closing it answered 404.
        branch=resolve_creation_branch(membership, branch_uuid),
        title=title.strip(),
        note=note or "",
        due_on=due_on,
        assigned_to=assignee,
        enrollment=enrollment,
        created_by=membership.user,
    )


def set_office_task_done(task, *, done=True):
    """Closing and reopening are the same action with a different argument."""
    status = OfficeTaskStatus.DONE if done else OfficeTaskStatus.OPEN
    # Closing a closed task again keeps the first completion time.
    if task.status == status:
        return task
    task.status = status
    task.completed_at = timezone.now() if done else None
    task.save(update_fields=["status", "completed_at", "updated_at"])
    return task
