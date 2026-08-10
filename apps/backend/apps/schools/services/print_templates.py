"""One sentence, for every regulated document the backend composes.

Drively renders layouts that mirror annexes to the driving-instruction regulation,
and none of them has been through review by driving school (OSK) practitioners.
Until that gate closes a sheet must not pass for an approved form, so each one
names its template and says the layout is a draft. The word "zgodny" ("compliant")
deliberately appears nowhere (L26-DOC-03).

The sentence used to be written out in four places here and once more in the web
app. The review of 2026-08-08 found it on six documents and missing from two, which
is what four copies buy you. The web side keeps its own copy in
``apps/web/src/lib/print/template-version.ts`` because a string cannot live in two
runtimes at once; ``scripts/claude/validate-print-template-parity.mjs`` fails when
the two drift apart.
"""

# The long dash stays in these two sentences, against the house rule that replaces
# it everywhere else (owner's decision, 2026-08-09).
#
# `template_fingerprint` hashes the label, and `PUBLISHED_FINGERPRINTS` in
# tests/schools/test_document_templates.py pins the digest of every published
# version. The test's own instruction is to append the next version rather than
# edit this one, so repunctuating v1 is precisely the edit it forbids. Bumping to
# v2 would be worse than the dash: the number tells a school that the layout
# changed, and it has not. So the sweep of 2026-08-09 stopped here, and here only.
WORKING_LAYOUT_NOTICE = "układ roboczy v1 (2026-07) — oczekuje na potwierdzenie praktyków OSK"

# The training contract waits on a different desk, so it says something different.
# Kept apart on purpose: collapsing the two would promise a lawyer's review that
# nobody has done, and reading them side by side is the only way to see that the
# difference is a decision rather than drift.
LEGAL_REVIEW_NOTICE = (
    "wzór roboczy v1 (2026-07) — projekt do weryfikacji prawnej, nieoznaczony jako zgodny"
)


def working_layout_label(template: str) -> str:
    """``<template> · <notice>``, assembled the same way on every sheet."""
    return f"{template} · {WORKING_LAYOUT_NOTICE}"


def legal_review_label(template: str) -> str:
    """The same shape for the one document waiting on legal review."""
    return f"{template} · {LEGAL_REVIEW_NOTICE}"
