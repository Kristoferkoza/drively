"""The object-scope engine: one idiom for "own vs branch vs whole school".

It narrows *inside* tenant scope (never establishes it), reads the stored ``SchoolStaffMembership.data_scope`` rather than inferring one from the permission map, and adds scopes up: ``SCHOOL`` is every row, ``BRANCHES`` the assigned branches plus their own, ``OWN`` only their own.
"""

from django.core.exceptions import FieldDoesNotExist
from django.db.models import Q

from ..models.choices import SchoolStaffDataScope


def _scope_of(membership) -> str:
    """The membership's stored scope, defaulting to the narrowest."""
    return getattr(membership, "data_scope", SchoolStaffDataScope.OWN)


def _assert_field_resolves(queryset, path: str) -> None:
    """Fail with the model's name instead of Django's opaque FieldError.

    The branch filter runs only for a branch-scoped office member, the narrowest audience there is and the least likely to appear in testing.
    """
    model = queryset.model
    root = path.split("__", 1)[0]
    try:
        model._meta.get_field(root)
    except FieldDoesNotExist as error:  # pragma: no cover - defensive
        raise FieldDoesNotExist(
            f"{model.__name__} has no field '{root}': object scope was asked to "
            f"narrow by '{path}'. Pass the relation that actually carries the "
            f"branch (for example 'lesson__branch')."
        ) from error


def instructor_within_branch_scope(membership, instructor) -> bool:
    """Whether `membership` may reach `instructor`'s own calendar.

    The same ladder as `visible_to()` but drawn on the instructor picked, because the calendar filters by instructor ids and never by a `branch` column; scope only, the permission to look at all is the caller's question.
    """
    if membership is None or instructor is None:
        return False
    if membership.id == instructor.id:
        return True

    scope = _scope_of(membership)
    if scope == SchoolStaffDataScope.SCHOOL:
        return True
    if scope != SchoolStaffDataScope.BRANCHES:
        return False

    caller_branch_ids = set(membership.branches.values_list("id", flat=True))
    if not caller_branch_ids:
        return False
    instructor_branch_ids = set(instructor.branches.values_list("id", flat=True))
    # An instructor assigned to no branch in particular belongs to the school
    # at large, so every branch office reaches them.
    if not instructor_branch_ids:
        return True
    return bool(caller_branch_ids & instructor_branch_ids)


def visible_to(queryset, membership, *, owner_field, branch_field="branch", also_own=None):
    """Narrow an already school-scoped `queryset` to what `membership` may see.

    ``owner_field`` is required rather than guessed because a wrong default silently widens access, and ``also_own`` is the extra ``Q`` for models where one relation does not describe ownership.
    """
    if membership is None:
        return queryset.none()

    if _scope_of(membership) == SchoolStaffDataScope.SCHOOL:
        return queryset

    # Own rows are the floor of every narrower scope, not a rung of the ladder.
    # Adding them unconditionally is also what makes the engine fail closed.
    reach = Q(**{owner_field: membership})
    if also_own is not None:
        reach |= also_own

    if _scope_of(membership) == SchoolStaffDataScope.BRANCHES:
        branch_ids = list(membership.branches.values_list("id", flat=True))
        if branch_ids:
            _assert_field_resolves(queryset, branch_field)
            reach |= Q(**{f"{branch_field}__in": branch_ids})

    return queryset.filter(reach)
