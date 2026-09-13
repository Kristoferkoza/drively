"""Pins every view that reads a school's rows without narrowing them further.

Filtering by school is the tenant floor, not the answer to "whose rows": a
member scoped to a branch or to their own work sees less than the school does,
and the object-scope engine is where that is decided. A view that filters by
school and stops there is either reading a model nobody owns (a price list, an
announcement) or making a deliberate exception, and both deserve to be written
down rather than rediscovered by the next audit.

Companion to ``test_scope_escape_call_sites.py``, which pins the other
direction: the reads allowed past the tenant floor itself.
"""

import ast
from pathlib import Path

SCHOOLS_ROOT = Path(__file__).resolve().parents[2] / "apps" / "schools"
API_ROOT = SCHOOLS_ROOT / "api"
SELECTORS_ROOT = SCHOOLS_ROOT / "selectors"

# The engine that answers "whose rows". A selector reaching one of these counts
# as narrowing too, which is how a view narrowing through a selector passes.
ENGINE = frozenset(
    {
        "apply_branch_scope",
        "apply_branch_scope_or_own",
        "apply_branch_scope_or_unfiled",
        "apply_instructor_lesson_scope",
        "apply_outstanding_documentation_scope",
        "apply_staff_scope",
        "apply_student_scope",
        "can_view_lesson_documentation",
        "enrollment_reach",
        "get_scoped_enrollment_ids",
        "instructor_within_branch_scope",
        "visible_enrollments",
        "visible_lessons",
        "visible_to",
        "within_branch_scope",
    }
)

# The school-wide reads, each with the reason it is one. A model with no branch
# and no owner has nothing to narrow by; the rest are rulings.
SCHOOL_WIDE_BY_DESIGN = {
    "announcements.py": {
        "get": "an announcement carries no branch and no author scope",
        "patch": "an announcement carries no branch and no author scope",
        "delete": "an announcement carries no branch and no author scope",
    },
    "branches.py": {
        "_branch_queryset": "the branch list is the school's own structure",
    },
    "join_requests.py": {
        "get": "a join request is made by somebody with no membership to scope by",
    },
    "pricing.py": {
        "get_queryset": "an offer carries no branch: one price list per school",
        "get_object": "an offer carries no branch: one price list per school",
        "delete": "an offer carries no branch: one price list per school",
        "post": "an offer carries no branch: one price list per school",
    },
    "reviews.py": {
        "get_school_review_queryset": (
            "a review reaches a branch through its enrollment, and the payload"
            " names none: a first name and an initial, a rating and a date"
        ),
    },
    "services.py": {
        "get_queryset": "the service catalogue carries no branch, unlike an order",
        "get_object": "the service catalogue carries no branch, unlike an order",
        "delete": "the service catalogue carries no branch, unlike an order",
        "post": "the service catalogue carries no branch, unlike an order",
    },
    "staff.py": {
        "get": "the access card offers every branch, because it posts people to them",
    },
    "students.py": {
        "_get_offer": "an offer carries no branch: one price list per school",
    },
    # The one entry that is safe because of a runtime check rather than a
    # model without a branch: the gate refuses a narrower reach outright, and
    # `test_training_register.py` pins that refusal at 403.
    "training_register.py": {
        "get": "art. 27 puts the register on the manager, and the gate is school-wide",
    },
}


def _called_names(node):
    return {
        getattr(inner.func, "id", "") or getattr(inner.func, "attr", "")
        for inner in ast.walk(node)
        if isinstance(inner, ast.Call)
    }


def _functions(path):
    tree = ast.parse(path.read_text(encoding="utf-8"))
    return {
        node.name: _called_names(node)
        for node in ast.walk(tree)
        if isinstance(node, ast.FunctionDef | ast.AsyncFunctionDef)
    }


def _selector_helpers():
    """Selectors that reach the engine, so a view calling one has narrowed.

    Grown from the selectors alone: a name collected from the whole package
    would let any same-named method anywhere pass for a scope decision.
    """

    bodies = {}
    for path in sorted(SELECTORS_ROOT.rglob("*.py")):
        bodies.update(_functions(path))

    helpers = set(ENGINE)
    while True:
        grown = {
            name for name, called in bodies.items() if name not in helpers and called & helpers
        }
        if not grown:
            return frozenset(helpers)
        helpers |= grown


SCOPE_HELPERS = _selector_helpers()


def _filters_by_school(node) -> bool:
    """Whether this call is ``...filter(school=...)`` or the ``school_id`` form."""

    if not isinstance(node, ast.Call):
        return False
    if getattr(node.func, "attr", "") not in {"filter", "exclude"}:
        return False
    return any(keyword.arg in {"school", "school_id"} for keyword in node.keywords)


def _unscoped():
    unscoped = {}
    for path in sorted(API_ROOT.rglob("*.py")):
        tree = ast.parse(path.read_text(encoding="utf-8"))
        # A module-level helper that narrows lends its decision to its callers,
        # the way `_get_staff_target` does for every staff-card action.
        local = {name for name, called in _functions(path).items() if called & SCOPE_HELPERS}
        plain = set()
        for node in ast.walk(tree):
            if not isinstance(node, ast.FunctionDef | ast.AsyncFunctionDef):
                continue
            if not any(_filters_by_school(inner) for inner in ast.walk(node)):
                continue
            if _called_names(node) & (SCOPE_HELPERS | local):
                continue
            plain.add(node.name)
        if plain:
            unscoped[path.name] = plain
    return unscoped


def test_every_school_wide_read_is_written_down():
    """A new one fails here until somebody says why it may stay school-wide."""

    allowed = {name: set(reasons) for name, reasons in SCHOOL_WIDE_BY_DESIGN.items()}
    assert _unscoped() == allowed


def test_the_list_names_no_view_that_started_narrowing():
    """A stale entry is a licence nobody uses, so it goes."""

    found = _unscoped()
    for module, functions in SCHOOL_WIDE_BY_DESIGN.items():
        assert module in found, f"{module} now narrows every read, drop the entry"
        assert set(functions) <= found[module], (
            f"{module} lists {sorted(set(functions) - found[module])}, "
            "which no longer reads school-wide"
        )


def test_every_exception_carries_a_reason():
    for module, functions in SCHOOL_WIDE_BY_DESIGN.items():
        for function, reason in functions.items():
            assert reason.strip(), f"{module}.{function} has no reason"
