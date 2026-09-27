"""Pins every place allowed to read past the tenant floor.

Three named ways out exist and each is narrow on purpose: ``scope_bootstrap``
for the read that establishes the school scope, ``public_scope`` for data a
school publishes itself, ``operator_scope`` for the platform-wide report. Each
is only worth having while its list stays short and deliberate, so the lists
live here as well as in the code: a new caller fails this test until someone
writes it down, which turns "a policy was in the way" into a decision.

A caller is found however it reaches a way out: an alias, a call through the
module, a reference that is not a call. The raw means (the private helper,
leaving the role, a role switch written as SQL) have no allowed caller outside
``db_scope.py`` at all.

Companion to ``test_tenant_floor_coverage.py``, which guards the other
direction: that new tenant-scoped tables gain a floor rather than skip it.
"""

import ast
import re
from collections import defaultdict
from pathlib import Path

import pytest

SOURCE_ROOT = Path(__file__).resolve().parents[2] / "apps"
DB_SCOPE = "common/db_scope.py"

# Reads of data the school publishes on purpose, keyed by the module relative to
# apps/ and the function that opens the block. Owner's ruling of 2026-08-18.
ALLOWED_CALLERS = {
    "public_scope": {
        "schools/selectors/course_offers.py": {"attach_taken_seats", "count_taken_seats"},
        "schools/serializers/enrollments/create.py": {"validate"},
    },
    "operator_scope": {
        "schools/selectors/leakage.py": {"build_leakage_report"},
        "schools/presenters/moderation.py": {"describe_content_report_target"},
    },
    "scope_bootstrap": {
        "schools/api/memberships.py": {"resolve_active_membership"},
        "schools/selectors/common.py": {"get_active_staff_memberships"},
        "schools/serializers/staff/join_requests.py": {"validate"},
    },
}

# No module but db_scope.py may name these at all, not even in an import.
RAW_NAMES = {"_outside_policies", "leave_restricted_role"}
GUARDED_NAMES = set(ALLOWED_CALLERS) | RAW_NAMES
ROLE_SWITCH = "role switch in SQL"
ROLE_SWITCH_SQL = re.compile(
    r"\b(?:RE)?SET\s+(?:(?:SESSION|LOCAL)\s+)?(?:ROLE|SESSION\s+AUTHORIZATION)\b",
    re.IGNORECASE,
)
MODULE_LEVEL = "<module>"


def _ways_out(source):
    """Every way past the policies one module takes, as {way: functions taking it}."""
    tree = ast.parse(source)
    names = {name: name for name in GUARDED_NAMES}
    for node in ast.walk(tree):
        if isinstance(node, ast.ImportFrom):
            for alias in node.names:
                if alias.name in GUARDED_NAMES and alias.asname:
                    names[alias.asname] = alias.name

    found = defaultdict(set)

    def visit(node, owner):
        if isinstance(node, ast.FunctionDef | ast.AsyncFunctionDef):
            owner = node.name
        way = None
        if isinstance(node, ast.Name):
            way = names.get(node.id)
        elif isinstance(node, ast.Attribute) and node.attr in GUARDED_NAMES:
            way = node.attr
        elif isinstance(node, ast.Constant) and isinstance(node.value, str):
            way = ROLE_SWITCH if ROLE_SWITCH_SQL.search(node.value) else None
        elif isinstance(node, ast.ImportFrom):
            for alias in node.names:
                if alias.name in RAW_NAMES:
                    found[alias.name].add(owner)
        if way:
            found[way].add(owner)
        for child in ast.iter_child_nodes(node):
            visit(child, owner)

    visit(tree, MODULE_LEVEL)
    return dict(found)


def _collect():
    found = defaultdict(dict)
    for path in SOURCE_ROOT.rglob("*.py"):
        module = path.relative_to(SOURCE_ROOT).as_posix()
        # The module that defines the ways out obviously mentions them, and a
        # migration runs as the owner, never inside a request.
        if module == DB_SCOPE or "/migrations/" in module:
            continue
        for way, functions in _ways_out(path.read_text(encoding="utf-8")).items():
            found[way][module] = functions
    return dict(found)


def test_only_the_listed_modules_read_outside_the_policies():
    assert _collect() == ALLOWED_CALLERS


@pytest.mark.parametrize("helper", sorted(ALLOWED_CALLERS))
def test_the_list_names_no_module_that_stopped_using_it(helper):
    """A stale entry is a licence nobody is using, so it goes."""
    found = _collect().get(helper, {})
    for module, functions in ALLOWED_CALLERS[helper].items():
        assert module in found, f"{module} no longer opens {helper}, drop the entry"
        assert (
            functions <= found[module]
        ), f"{module} lists {sorted(functions - found[module])}, which no longer opens {helper}"


def test_db_scope_opens_exactly_the_named_ways_out():
    inside = _ways_out((SOURCE_ROOT / DB_SCOPE).read_text(encoding="utf-8"))

    # A fourth public name would be a way out nobody listed above.
    assert inside["_outside_policies"] == set(ALLOWED_CALLERS)
    # The middleware's `__call__`, the one place a request leaves the role.
    assert inside["leave_restricted_role"] == {"__call__"}


@pytest.mark.parametrize(
    ("source", "expected"),
    [
        pytest.param(
            "from apps.common.db_scope import _outside_policies\n",
            {"_outside_policies": {MODULE_LEVEL}},
            id="private-helper-import",
        ),
        pytest.param(
            "from apps.common import db_scope\n"
            "def read():\n"
            "    with db_scope.scope_bootstrap():\n"
            "        pass\n",
            {"scope_bootstrap": {"read"}},
            id="call-through-module",
        ),
        pytest.param(
            "from apps.common.db_scope import public_scope as published\n"
            "def read():\n"
            "    with published():\n"
            "        pass\n",
            {"public_scope": {"read"}},
            id="import-alias",
        ),
        pytest.param(
            "from apps.common.db_scope import operator_scope\n"
            "def pick():\n"
            "    return operator_scope\n",
            {"operator_scope": {"pick"}},
            id="reference-without-call",
        ),
        pytest.param(
            "from apps.common.db_scope import leave_restricted_role\n"
            "def read():\n"
            "    leave_restricted_role()\n",
            {"leave_restricted_role": {MODULE_LEVEL, "read"}},
            id="leave-role-outside-middleware",
        ),
        pytest.param(
            "def read(cursor):\n" "    cursor.execute('reset role')\n",
            {ROLE_SWITCH: {"read"}},
            id="role-switch-in-sql",
        ),
        pytest.param(
            "def _outside_policies():\n"
            "    pass\n"
            "def side_door():\n"
            "    return _outside_policies()\n",
            {"_outside_policies": {"side_door"}},
            id="fourth-public-name",
        ),
    ],
)
def test_every_way_out_is_seen(source, expected):
    assert _ways_out(source) == expected
