"""The seed never tells a user how the seed works: no fixture notes in text a reader sees.
`metadata={"source": "demo_seed"}` stays, since it is machine-readable and never shown.
"""

from __future__ import annotations

import ast
from pathlib import Path

SEED_ROOT = Path(__file__).resolve().parents[1] / "apps" / "common" / "demo_seed"

# Polish inflections of the word, plus the bare English noun as a sentence word.
SEED_WORDS = ("seedzie", "seedu", "seedem", "seedy", "seed ", "seed.", "seeda")

# Anything with a space and a Polish letter is prose meant for a person;
# "demo_seed" and "seed_demo_data" are identifiers and do not match.
POLISH_LETTERS = set("ąćęłńóśźżĄĆĘŁŃÓŚŹŻ")


def _docstring_ids(tree: ast.AST) -> set[int]:
    """Docstrings are notes to a maintainer, so the rule does not reach them."""
    ids: set[int] = set()

    for node in ast.walk(tree):
        if not isinstance(node, ast.Module | ast.ClassDef | ast.FunctionDef | ast.AsyncFunctionDef):
            continue
        first = node.body[0] if node.body else None
        if (
            isinstance(first, ast.Expr)
            and isinstance(first.value, ast.Constant)
            and isinstance(first.value.value, str)
        ):
            ids.add(id(first.value))

    return ids


def _prose_literals(path: Path) -> list[str]:
    """Every string literal in the file that reads like a Polish sentence."""
    tree = ast.parse(path.read_text(encoding="utf-8"))
    docstrings = _docstring_ids(tree)

    return [
        node.value
        for node in ast.walk(tree)
        if isinstance(node, ast.Constant)
        and isinstance(node.value, str)
        and id(node) not in docstrings
        and " " in node.value
        and POLISH_LETTERS & set(node.value)
    ]


def test_no_seed_self_reference_in_user_facing_copy() -> None:
    offenders: list[str] = []

    for path in sorted(SEED_ROOT.rglob("*.py")):
        for text in _prose_literals(path):
            lowered = text.lower()
            if any(word in lowered for word in SEED_WORDS):
                offenders.append(f"{path.relative_to(SEED_ROOT)}: {text[:90]}")

    assert offenders == [], "\n".join(offenders)
