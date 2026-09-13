"""Views do not query the ORM themselves.

A view that builds its own queryset owns a scope decision nobody can find again: the same read then exists twice, and the second copy is the one that forgets to narrow.
"""

import ast
from pathlib import Path

APPS_ROOT = Path(__file__).resolve().parents[1] / "apps"

# The view layers already converted. A root joins this list when its app's
# queries live in selectors and services, never before: an entry here is a
# promise that nothing in it reads the database directly.
VIEW_ROOTS = (
    "schools/api",
    "users/api",
    "theory/views.py",
    "driver_zone/views",
    "common/support.py",
)

# Both spellings of the same thing. `Model.objects` is the obvious one;
# `get_object_or_404(Model, ...)` reads like a helper call and slips past a
# reviewer looking for `.objects`, while doing exactly as much querying.
LOOKUP_HELPERS = frozenset({"get_object_or_404", "get_list_or_404"})


def _python_files(root: Path):
    return [root] if root.is_file() else sorted(root.rglob("*.py"))


def _orm_reads(path):
    """The functions in one module that reach a model instead of a selector."""

    tree = ast.parse(path.read_text(encoding="utf-8"))
    found = set()
    for node in ast.walk(tree):
        if not isinstance(node, ast.FunctionDef | ast.AsyncFunctionDef):
            continue
        for inner in ast.walk(node):
            if isinstance(inner, ast.Attribute) and inner.attr == "objects":
                found.add(node.name)
            if not isinstance(inner, ast.Call) or not inner.args:
                continue
            called = getattr(inner.func, "id", "") or getattr(inner.func, "attr", "")
            first = inner.args[0]
            if called in LOOKUP_HELPERS and isinstance(first, ast.Name) and first.id[:1].isupper():
                found.add(node.name)
    return found


def test_no_view_reaches_the_orm_directly():
    """A query written here belongs in a selector, a write in a service."""

    offenders = {}
    for view_root in VIEW_ROOTS:
        root = APPS_ROOT / view_root
        assert root.exists(), f"{view_root} is listed but does not exist"
        for path in _python_files(root):
            reads = _orm_reads(path)
            if reads:
                offenders[path.relative_to(APPS_ROOT).as_posix()] = sorted(reads)
    assert offenders == {}
