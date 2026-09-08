"""Office tasks the inbox cannot derive (L26-OPS-04)."""

from django.utils import timezone
from rest_framework.exceptions import ValidationError as DRFValidationError

from ..models import CourseEnrollment, OfficeTask, OfficeTaskStatus, SchoolStaffMembership
from ..presenters.users import get_user_display_name
from ..selectors.branch_scope import apply_branch_scope_or_unfiled
from .branches import resolve_creation_branch


def get_office_tasks(membership):
    """The tasks ``membership`` may read and close (QA-28): one queryset for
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
        raise DRFValidationError({"title": "Zadanie musi mieć tytuł."})

    assignee = None
    if assignee_uuid:
        assignee = SchoolStaffMembership.objects.filter(
            school=membership.school, user__uuid=assignee_uuid
        ).first()
        if assignee is None:
            raise DRFValidationError({"assigneeUuid": "Nie znaleziono pracownika w tej szkole."})

    enrollment = None
    if course_uuid:
        # Scoped to the school, so a task cannot quietly point at someone
        # else's student.
        enrollment = CourseEnrollment.objects.filter(
            school=membership.school, uuid=course_uuid
        ).first()
        if enrollment is None:
            raise DRFValidationError({"courseUuid": "Nie znaleziono kursanta w tej szkole."})

    return OfficeTask.objects.create(
        school=membership.school,
        # QA-44: filed where the creator says, not where they nominally sit.
        # `resolve_membership_home_branch` answers the school default once a
        # member has more than one branch, which for a branch-scoped office is
        # a branch outside their own reach: they could not then see the task
        # they had just created, and closing it answered 404. Same resolver as
        # the learner enrolment and the theory class (QA-30).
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
    task.status = OfficeTaskStatus.DONE if done else OfficeTaskStatus.OPEN
    task.completed_at = timezone.now() if done else None
    task.save(update_fields=["status", "completed_at", "updated_at"])
    return task
