"""Views read the query string through a serializer, never by hand.

A parameter read with ``query_params.get`` in a view is a filter nobody can
find again: its name, its default and its normalisation live in the branch that
reads it, and the OpenAPI schema never learns it exists. Every list therefore
has one query serializer, and the api layer touches ``query_params`` only to
hand it to one.
"""

import ast
import re
from pathlib import Path

from tests.test_copy_language import POLISH_LETTERS, POLISH_WORDS
from tests.test_views_no_orm import VIEW_ROOTS, _python_files

APPS_ROOT = Path(__file__).resolve().parents[1] / "apps"

# The one shape that is allowed: `XQuerySerializer(data=request.query_params)`
# or the `read_query(XQuerySerializer, request)` helper wrapping it.
HAND_READS = frozenset({"get", "getlist", "__getitem__"})


def _hand_reads(path):
    found = set()
    for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
        if not isinstance(node, ast.Attribute) or node.attr != "query_params":
            continue
        parent = _parents.get(id(node))
        if isinstance(parent, ast.Attribute) and parent.attr in HAND_READS:
            found.add(f"{path.relative_to(APPS_ROOT).as_posix()}:{node.lineno}")
        if isinstance(parent, ast.Subscript):
            found.add(f"{path.relative_to(APPS_ROOT).as_posix()}:{node.lineno}")
    return found


_parents = {}


def _index_parents(tree):
    for parent in ast.walk(tree):
        for child in ast.iter_child_nodes(parent):
            _parents[id(child)] = parent


def test_no_view_reads_a_query_parameter_by_hand():
    offenders = set()
    for view_root in VIEW_ROOTS:
        for path in _python_files(APPS_ROOT / view_root):
            _index_parents(ast.parse(path.read_text(encoding="utf-8")))
            offenders |= _hand_reads(path)
    assert offenders == set()


# One name per filter, in the language of the code: `dni`, `rok` and `zamkniete`
# reached the clients as parameters, and `q` beside `query` meant two names for
# one thing. The Polish word list is the one the copy scan already keeps.
CAMEL_CASE = re.compile(r"^[a-z]+(?:[A-Z][a-z0-9]*)*$")


def _query_serializer_fields():
    for path in sorted(APPS_ROOT.rglob("*.py")):
        if "migrations" in path.parts:
            continue
        for node in ast.walk(ast.parse(path.read_text(encoding="utf-8"))):
            if not isinstance(node, ast.ClassDef) or not node.name.endswith("QuerySerializer"):
                continue
            for statement in node.body:
                if isinstance(statement, ast.Assign):
                    for target in statement.targets:
                        if isinstance(target, ast.Name):
                            yield f"{path.relative_to(APPS_ROOT).as_posix()}::{node.name}", target.id


def test_query_serializer_fields_are_english_camel_case():
    offenders = sorted(
        f"{owner}.{name}"
        for owner, name in _query_serializer_fields()
        if not CAMEL_CASE.match(name) or POLISH_LETTERS.search(name) or POLISH_WORDS.fullmatch(name)
    )
    assert offenders == []


def test_the_field_rule_reads_the_way_it_is_stated():
    good = ["search", "dueLevel", "includeClosed", "minPracticeHours"]
    bad = ["due_level", "zamkniete", "dni", "rok", "Query", "q2Enum"]
    assert [
        name
        for name in good + bad
        if not CAMEL_CASE.match(name) or POLISH_LETTERS.search(name) or POLISH_WORDS.fullmatch(name)
    ] == ["due_level", "zamkniete", "dni", "rok", "Query", "q2Enum"]
