"""The school panel's views do not query the ORM themselves.

A view that builds its own queryset owns a scope decision nobody can find again: the same read then exists twice, and the second copy is the one that forgets to narrow.
"""

import ast
from pathlib import Path

API_ROOT = Path(__file__).resolve().parents[2] / "apps" / "schools" / "api"

# Both spellings of the same thing. `Model.objects` is the obvious one;
# `get_object_or_404(Model, ...)` reads like a helper call and slips past a
# reviewer looking for `.objects`, while doing exactly as much querying.
LOOKUP_HELPERS = frozenset({"get_object_or_404", "get_list_or_404"})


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

    offenders = {
        path.relative_to(API_ROOT).as_posix(): sorted(_orm_reads(path))
        for path in sorted(API_ROOT.rglob("*.py"))
        if _orm_reads(path)
    }
    assert offenders == {}
