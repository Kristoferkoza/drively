"""Views do not query the ORM themselves.

A view that builds its own queryset owns a scope decision nobody can find again: the same read then exists twice, and the second copy is the one that forgets to narrow.
"""

import ast
from pathlib import Path

APPS_ROOT = Path(__file__).resolve().parents[1] / "apps"

# One rule rather than a list: every app keeps its views in an `api/` package,
# and nothing in one reads the database directly.
VIEW_ROOTS = tuple(
    sorted(path.relative_to(APPS_ROOT).as_posix() for path in APPS_ROOT.glob("*/api"))
)

# Both spellings of the same thing. `Model.objects` is the obvious one;
# `get_object_or_404(Model, ...)` reads like a helper call and slips past a
# reviewer looking for `.objects`, while doing exactly as much querying.
LOOKUP_HELPERS = frozenset({"get_object_or_404", "get_list_or_404"})


def _python_files(root: Path):
    return [root] if root.is_file() else sorted(root.rglob("*.py"))


def _is_orm_read(node) -> bool:
    """Whether this node queries a model, in either spelling."""

    if isinstance(node, ast.Attribute) and node.attr == "objects":
        return True
    if not isinstance(node, ast.Call) or not node.args:
        return False
    called = getattr(node.func, "id", "") or getattr(node.func, "attr", "")
    first = node.args[0]
    return called in LOOKUP_HELPERS and isinstance(first, ast.Name) and first.id[:1].isupper()


def _orm_reads(path):
    """The functions and classes in one module that reach a model directly.

    Classes count as well as functions: a queryset = Model.objects... on a generic view is the same query, written where a reader scanning method bodies will not see it.
    """

    found = set()

    def walk(node, label):
        for child in ast.iter_child_nodes(node):
            child_label = label
            if isinstance(child, ast.FunctionDef | ast.AsyncFunctionDef | ast.ClassDef):
                child_label = child.name
            if _is_orm_read(child):
                found.add(child_label)
            walk(child, child_label)

    walk(ast.parse(path.read_text(encoding="utf-8")), "<module>")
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


def test_every_view_module_lives_in_an_api_package():
    """`views.py`, `views/` and `*_views/` are the shapes the one name replaced."""

    assert len(VIEW_ROOTS) >= 6, VIEW_ROOTS
    strays = sorted(
        path.relative_to(APPS_ROOT).as_posix()
        for path in APPS_ROOT.glob("*/*")
        if path.name == "views.py" or path.name == "views" or path.name.endswith("_views")
    )
    assert strays == []
