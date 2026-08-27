"""The object-scope engine (L26-ABAC-02).

One idiom, not a rule per module. Adding a module means calling this, not
writing another "own vs whole school" branch that drifts from the others, the
pattern already existed twice (lesson documentation, course chat) and diverging
copies of an authorization rule is how a school stops being isolated from
itself.

It sits **inside** tenant scope. Callers must have filtered by the membership's
school first: this narrows *within* a school, it never establishes which school
a row belongs to (IDENT-01 owns that, and nothing here may weaken it).

**Effective access is the maximum, never a subtraction.** A member who both
teaches and works the office desk of one branch sees their own lessons *and*
that branch's, the scopes add up. The sketch in the spec chains ``if/elif``,
which would silently take an instructor's own resources away the moment they
were also assigned to a branch; the normative rule next to it says
"addytywnie/most-permissive, nigdy odejmowanie", and that is what this
implements.

Three levels, from the widest:

* **``canManageSchoolOperations``** (QA-SEC-003, an explicit permission, not
  the derived ``is_owner``/``is_manager`` role badge), the whole school.
  Running the business is not a branch-local job.
* **office**, the whole school when ``all_branches``, otherwise the branches
  they are assigned to.
* **instructor**, their own resources, whatever branch those sit in.

Anything else reaches nothing. That is stricter than some call sites are today
(several return the full queryset when no branch matches), and deliberately so:
a scope helper that answers "everything" for a subject it cannot classify is
worse than no helper.
"""

from django.core.exceptions import FieldDoesNotExist
from django.db.models import Q

from ..permissions import get_role_attributes, has_school_permission


def has_school_wide_scope(membership) -> bool:
    """Whether the membership's role reaches the whole school, branches aside.

    The whole-school tier reads ``canManageSchoolOperations`` explicitly
    (QA-SEC-003), not the ``is_owner``/``is_manager`` role badges: those are
    derived labels that grant nothing on their own, and ``OWNER_WORK_PERMISSIONS``
    already carries this key so a real owner loses no reach.
    """
    if membership is None:
        return False
    if has_school_permission(membership, "canManageSchoolOperations"):
        return True
    return get_role_attributes(membership)["is_office"]


def _assert_field_resolves(queryset, path: str) -> None:
    """Fail with the model's name instead of Django's opaque FieldError.

    The branch filter only runs for an office member scoped to branches, so a
    model without the column reaches production and answers 500 to exactly
    those members - the narrowest audience there is, and the one least likely
    to appear in testing. This turns that into a message naming the model and
    the path, at the moment the call is written.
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
    """Whether `membership` may reach `instructor`'s own calendar (QA-SEC-002).

    Not `visible_to()`: the calendar never filters a queryset of event rows by
    branch (`build_school_calendar_range` scopes purely by which instructor
    ids it was handed), so the boundary has to be drawn on the instructor
    picked, not on a `branch` column a lesson or slot carries. Same ladder as
    `visible_to()` otherwise: ``canManageSchoolOperations`` (QA-SEC-003, an
    explicit permission, not the derived `is_owner`/`is_manager` role badge)
    reaches everyone; an office member scoped to specific branches
    (``all_branches=False``) reaches an instructor only when their own branch
    assignment overlaps (`SchoolStaffMembership.branches`, the same field the
    branch's "team" page lists staff by, `docs/features/school-settings.md`),
    or when either side is unrestricted (``all_branches=True`` "reaches
    everywhere"); anyone else reaches only themselves.
    """
    if membership is None or instructor is None:
        return False
    if membership.id == instructor.id:
        return True

    if has_school_permission(membership, "canManageSchoolOperations"):
        return True
    attributes = get_role_attributes(membership)
    if not attributes["is_office"]:
        return False

    if membership.all_branches or instructor.all_branches:
        return True
    caller_branch_ids = set(membership.branches.values_list("id", flat=True))
    if not caller_branch_ids:
        return False
    instructor_branch_ids = set(instructor.branches.values_list("id", flat=True))
    return bool(caller_branch_ids & instructor_branch_ids)


def visible_to(queryset, membership, *, owner_field, branch_field="branch", also_own=None):
    """Narrow an already school-scoped `queryset` to what `membership` may see.

    ``owner_field`` names the relation making a row "theirs": ``instructor`` on
    a lesson, ``assigned_instructor`` on an enrollment, ``lesson__instructor``
    across a join. It is required rather than guessed: a wrong default here
    silently widens access, and there is no name that is right for every model.

    ``also_own`` is an extra ``Q`` OR-ed into the instructor branch for models
    where one relation does not describe ownership, an enrollment is "theirs"
    when assigned to them *or* when they teach one of its lessons (a stand-in
    for a colleague). It stays a parameter rather than a second engine: the same
    role ladder must decide, or the copies drift.
    """
    if membership is None:
        return queryset.none()

    attributes = get_role_attributes(membership)
    scope = Q()
    matched = False

    # QA-SEC-003: whole-school reach is the explicit permission, not the
    # `is_owner`/`is_manager` role badges - see `has_school_wide_scope` above.
    if has_school_permission(membership, "canManageSchoolOperations"):
        return queryset

    if attributes["is_office"]:
        if getattr(membership, "all_branches", False):
            return queryset
        branch_ids = list(membership.branches.values_list("id", flat=True))
        if branch_ids:
            _assert_field_resolves(queryset, branch_field)
            scope |= Q(**{f"{branch_field}__in": branch_ids})
            matched = True

    if attributes["is_instructor"]:
        scope |= Q(**{owner_field: membership})
        if also_own is not None:
            scope |= also_own
        matched = True

    if not matched:
        # Fail closed. An office member scoped to zero branches means "none",
        # never "all", the explicit ``all_branches`` marker is what says all.
        return queryset.none()

    return queryset.filter(scope)
