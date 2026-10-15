"""The draft-layout notice, pinned word for word.

Three tests already asserted ``"układ roboczy" in ...``, which passes for any
sentence containing those two words. That is not the guarantee this text needs: it
is what a school hands to an inspector, and it exists to stop a draft layout from
passing for an approved form. The sentence was once on six documents and
missing from two, so the four copies that used to
live in three services now come from ``print_templates``; these assertions are what
make a change to that one place deliberate instead of incidental.
"""

from apps.schools.services.print_templates import (
    LEGAL_REVIEW_NOTICE,
    LEGAL_REVIEW_NOTICE_V2,
    WORKING_LAYOUT_NOTICE,
    legal_review_label,
    working_layout_label,
)

NOTICE = "układ roboczy v1 (2026-07) — oczekuje na potwierdzenie praktyków OSK"


def test_working_layout_notice_reads_exactly_as_the_product_prints_it():
    assert WORKING_LAYOUT_NOTICE == NOTICE


def test_the_contract_waits_on_a_lawyer_and_says_so_differently():
    assert LEGAL_REVIEW_NOTICE == (
        "wzór roboczy v1 (2026-07) — projekt do weryfikacji prawnej, " "nieoznaczony jako zgodny"
    )
    assert LEGAL_REVIEW_NOTICE != WORKING_LAYOUT_NOTICE
    assert legal_review_label("umowa o szkolenie") == (f"umowa o szkolenie · {LEGAL_REVIEW_NOTICE}")


def test_the_second_contract_version_is_still_a_draft_for_a_lawyer():
    assert LEGAL_REVIEW_NOTICE_V2 == (
        "wzór roboczy v2 (2026-10), projekt do weryfikacji prawnej, nieoznaczony jako zgodny"
    )
    assert legal_review_label("umowa o szkolenie", LEGAL_REVIEW_NOTICE_V2) == (
        f"umowa o szkolenie · {LEGAL_REVIEW_NOTICE_V2}"
    )


def test_every_document_label_keeps_its_template_and_its_notice():
    assert working_layout_label("zgłoszenie do starosty") == (f"zgłoszenie do starosty · {NOTICE}")
    assert working_layout_label("książka ewidencji osób szkolonych") == (
        f"książka ewidencji osób szkolonych · {NOTICE}"
    )
    assert working_layout_label("zaświadczenie o ukończeniu szkolenia") == (
        f"zaświadczenie o ukończeniu szkolenia · {NOTICE}"
    )
    assert working_layout_label("harmonogram zajęć teoretycznych") == (
        f"harmonogram zajęć teoretycznych · {NOTICE}"
    )


def test_no_notice_ever_calls_a_draft_layout_compliant():
    for notice in (WORKING_LAYOUT_NOTICE, LEGAL_REVIEW_NOTICE, LEGAL_REVIEW_NOTICE_V2):
        assert "nieoznaczony jako zgodny" in notice or "zgodny" not in notice


def test_the_four_services_take_the_sentence_from_one_place():
    from apps.schools.services.authority_report import REPORT_VERSION
    from apps.schools.services.document_templates import TEMPLATES
    from apps.schools.services.training_register import REGISTER_VERSION

    assert REPORT_VERSION.endswith(NOTICE)
    assert REGISTER_VERSION.endswith(NOTICE)

    labels = [variants[-1].label for variants in TEMPLATES.values() if variants]
    drafts = [label for label in labels if label.endswith(NOTICE)]
    legal = [label for label in labels if label.endswith(LEGAL_REVIEW_NOTICE_V2)]

    # Two layouts wait on practitioners, the contract waits on a lawyer, and no
    # template is left without a version line at all.
    assert len(drafts) == 2, labels
    assert len(legal) == 1, labels
    assert len(drafts) + len(legal) == len(labels), labels
