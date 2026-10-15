"""One sentence, for every regulated document the backend composes.

The layouts mirror annexes to the driving-instruction regulation and none has
been through review by driving-school practitioners, so each sheet names its
template and says the layout is a draft. The word "zgodny" appears nowhere.

The web app keeps its own copy in
``apps/web/src/lib/print/template-version.ts``, because a string cannot live in
two runtimes at once, and
``scripts/claude/validate-print-template-parity.mjs`` fails on drift.
"""

# The long dash stays in these two sentences, against the house rule.
# `template_fingerprint` hashes the label and `PUBLISHED_FINGERPRINTS` pins the
# digest of every published version, so repunctuating v1 is the edit that test
# forbids, and calling it v2 would claim a layout change that never happened.
WORKING_LAYOUT_NOTICE = "układ roboczy v1 (2026-07) — oczekuje na potwierdzenie praktyków OSK"

# The training contract waits on a different desk. Collapsing the two would
# promise a legal review nobody has done.
LEGAL_REVIEW_NOTICE = (
    "wzór roboczy v1 (2026-07) — projekt do weryfikacji prawnej, nieoznaczony jako zgodny"
)

# Version 2 adds the date and place of conclusion and is still waiting on the same review.
LEGAL_REVIEW_NOTICE_V2 = (
    "wzór roboczy v2 (2026-10), projekt do weryfikacji prawnej, nieoznaczony jako zgodny"
)


def working_layout_label(template: str) -> str:
    return f"{template} · {WORKING_LAYOUT_NOTICE}"


def legal_review_label(template: str, notice: str = LEGAL_REVIEW_NOTICE) -> str:
    return f"{template} · {notice}"
