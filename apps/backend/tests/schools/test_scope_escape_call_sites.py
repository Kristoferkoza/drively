"""Pins every place allowed to read past the tenant floor.

Three named ways out exist and each is narrow on purpose: ``scope_bootstrap``
for the read that establishes the school scope, ``public_scope`` for data a
school publishes itself, ``operator_scope`` for the platform-wide report. Each
is only worth having while its list stays short and deliberate, so the lists
live here as well as in the code: a new caller fails this test until someone
writes it down, which turns "a policy was in the way" into a decision.

Companion to ``test_tenant_floor_coverage.py``, which guards the other
direction: that new tenant-scoped tables gain a floor rather than skip it.
"""

import ast
from pathlib import Path

import pytest

SOURCE_ROOT = Path(__file__).resolve().parents[2] / "apps"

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


def _callers(path, helper):
    """Functions in one module that open a block of the given helper."""
    tree = ast.parse(path.read_text(encoding="utf-8"))
    callers = set()
    for node in ast.walk(tree):
        if not isinstance(node, ast.FunctionDef | ast.AsyncFunctionDef):
            continue
        for inner in ast.walk(node):
            if isinstance(inner, ast.Call) and getattr(inner.func, "id", "") == helper:
                callers.add(node.name)
    return callers


def _collect(helper):
    found = {}
    for path in SOURCE_ROOT.rglob("*.py"):
        # The module that defines it obviously mentions it.
        if path.relative_to(SOURCE_ROOT).as_posix() == "common/db_scope.py":
            continue
        callers = _callers(path, helper)
        if callers:
            found[path.relative_to(SOURCE_ROOT).as_posix()] = callers
    return found


@pytest.mark.parametrize("helper", sorted(ALLOWED_CALLERS))
def test_only_the_listed_modules_read_outside_the_policies(helper):
    assert _collect(helper) == ALLOWED_CALLERS[helper]


@pytest.mark.parametrize("helper", sorted(ALLOWED_CALLERS))
def test_the_list_names_no_module_that_stopped_using_it(helper):
    """A stale entry is a licence nobody is using, so it goes."""
    found = _collect(helper)
    for module, functions in ALLOWED_CALLERS[helper].items():
        assert module in found, f"{module} no longer opens {helper}, drop the entry"
        assert (
            functions <= found[module]
        ), f"{module} lists {sorted(functions - found[module])}, which no longer opens {helper}"
