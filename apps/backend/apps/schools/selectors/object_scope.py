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

Three levels, read from ``SchoolStaffMembership.data_scope``:

* **``SCHOOL``**, every row the school owns.
* **``BRANCHES``**, the rows of the branches they are assigned to, **plus** their
  own, because the levels add up.
* **``OWN``**, their own resources, whatever branch those sit in.

The scope is a stored answer, not one inferred from the permission map. It used
to be the latter: ``is_owner``/``is_manager``/``is_office`` were computed from
which management keys a membership happened to hold, so granting somebody
"manage finances" silently handed them every student's contact details. What a
person may do and whose records they may do it to are two questions, and they
now have two answers.
"""

from django.core.exceptions import FieldDoesNotExist
from django.db.models import Q

from ..models.choices import SchoolStaffDataScope


def _scope_of(membership) -> str:
    """The membership's stored scope, defaulting to the narrowest."""
    return getattr(membership, "data_scope", SchoolStaffDataScope.OWN)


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
    `visible_to()` otherwise: ``SCHOOL`` reaches everyone, ``BRANCHES`` reaches
    an instructor whose branch assignment overlaps
    (`SchoolStaffMembership.branches`, the same field the branch's "team" page
    lists staff by, `docs/features/school-settings.md`) or who is assigned to no
    branch in particular, and ``OWN`` reaches only themselves.

    **This answers scope only.** Whether the caller may look at anyone else's
    calendar at all is a permission question their caller already asked:
    `resolve_calendar_teaching_instructor` requires
    `CALENDAR_ALL_INSTRUCTORS_PERMISSION_KEYS`, and the bookable-slot services
    require `canManageAvailability`. Both conjunctions matter: this function
    granting a wide scope is not on its own permission to use it.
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
    # An instructor assigned to no branch in particular belongs to the school at
    # large, so every branch office reaches them. This used to be read off the
    # instructor's ``all_branches`` flag, a second column that defaulted to
    # True and that nothing ever cleared; asking their branch assignment
    # directly says the same thing, and that flag is now gone.
    if not instructor_branch_ids:
        return True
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

    if _scope_of(membership) == SchoolStaffDataScope.SCHOOL:
        return queryset

    # Own rows are the floor of every narrower scope, not a separate branch of
    # the ladder. Adding them unconditionally is also what makes the engine fail
    # closed without a special case: a membership that owns nothing matches
    # nothing, instead of falling through to the whole school the way four call
    # sites used to when the role vocabulary failed to describe them.
    reach = Q(**{owner_field: membership})
    if also_own is not None:
        reach |= also_own

    if _scope_of(membership) == SchoolStaffDataScope.BRANCHES:
        branch_ids = list(membership.branches.values_list("id", flat=True))
        if branch_ids:
            _assert_field_resolves(queryset, branch_field)
            reach |= Q(**{f"{branch_field}__in": branch_ids})

    return queryset.filter(reach)
