"""Keeps the consent gate reachable from every authenticated endpoint.

The gate lives in ``DEFAULT_PERMISSION_CLASSES``, which means a view that sets
``permission_classes`` at all replaces it, gate included. That is not a
hypothetical: 205 views used to restate ``(IsAuthenticated,)``, which was a
no-op the day it was written and became a hole the day the gate joined the
defaults.

So the rule is stated once, here, where breaking it fails rather than quietly
widening. Two halves: nobody restates the default, and the views that opt out
of the gate entirely are a list somebody chose rather than a list that grew.
"""

import ast
from pathlib import Path

SOURCE_ROOT = Path(__file__).resolve().parents[2] / "apps"

# Permission classes a view may set instead of the defaults, and why each one is
# allowed to skip the consent gate.
ALLOWED_OVERRIDES = {
    "AllowAny": "public endpoint, nobody is signed in to owe an acceptance",
    "IsAdminUser": "our own console; locking the team out of it on consent helps nobody",
    "IsPaymentAdmin": "same, the payments console is staff-only",
    "IsContentModerator": "same, the content-moderation queue is staff-only",
    "HasEditorialIngestKey": "machine-to-machine, there is no person to ask",
}

# Views that stay reachable while an acceptance is owed, because they are how it
# gets given. Anything else here would be a hole with a friendly name.
EXPECTED_EXEMPT_VIEWS = {
    "LegalAcceptanceView",
    "MeView",
    "LogoutView",
    "EmailVerifiedTokenRefreshView",
    "AccountDataExportView",
}

FORBIDDEN = "IsAuthenticated"


def _permission_names(node):
    """Names in a ``permission_classes`` assignment, or None when it has none."""
    for statement in node.body:
        if not isinstance(statement, ast.Assign):
            continue
        targets = [t.id for t in statement.targets if isinstance(t, ast.Name)]
        if "permission_classes" not in targets:
            continue
        value = statement.value
        if not isinstance(value, ast.Tuple | ast.List):
            return ["<not a literal>"]
        return [e.id for e in value.elts if isinstance(e, ast.Name)]
    return None


def _classes():
    for path in SOURCE_ROOT.rglob("*.py"):
        if "migrations" in path.parts:
            continue
        tree = ast.parse(path.read_text(encoding="utf-8"))
        for node in ast.walk(tree):
            if isinstance(node, ast.ClassDef):
                yield path.relative_to(SOURCE_ROOT).as_posix(), node


def test_no_view_restates_the_default_and_drops_the_gate():
    offenders = [
        f"{module}:{node.name}"
        for module, node in _classes()
        if (_permission_names(node) or []) == [FORBIDDEN]
    ]
    assert offenders == [], (
        "These views set permission_classes = (IsAuthenticated,), which is already "
        "the default and therefore replaces it, taking "
        "HasAcceptedCurrentLegalDocuments with it. Delete the line: "
        f"{offenders}"
    )


def test_every_permission_override_is_one_somebody_chose():
    unexpected = {}
    for module, node in _classes():
        names = _permission_names(node)
        if not names:
            continue
        unknown = [name for name in names if name not in ALLOWED_OVERRIDES]
        if unknown:
            unexpected[f"{module}:{node.name}"] = unknown
    assert unexpected == {}, (
        "A view replaced the default permissions with something this test does "
        "not know about, so the consent gate no longer applies to it. Add it to "
        f"ALLOWED_OVERRIDES with a reason, or drop the override: {unexpected}"
    )


def test_the_views_exempt_from_the_gate_are_the_expected_four():
    exempt = {
        node.name
        for _module, node in _classes()
        if any(
            isinstance(statement, ast.Assign)
            and any(
                isinstance(t, ast.Name) and t.id == "legal_acceptance_exempt"
                for t in statement.targets
            )
            for statement in node.body
        )
    }
    assert exempt == EXPECTED_EXEMPT_VIEWS
