"""Versioned document templates: a required field set with teeth, a declared section order,
and a published version that is superseded rather than edited.
"""

import dataclasses

import pytest

from apps.schools.services.document_templates import (
    COMPLETION_CERTIFICATE,
    STUDENT_CONTRACT,
    TEMPLATES,
    THEORY_SCHEDULE,
    DocumentTemplate,
    TemplateFieldMissing,
    TemplateSection,
    assert_required_fields,
    describe_template,
    get_template,
    template_fingerprint,
)

# Pinned digests of every published version. A failure here is not a broken
# test: it means somebody edited a published template in place. The fix is to
# append the next version, not to update the number below.
PUBLISHED_FINGERPRINTS = {
    (COMPLETION_CERTIFICATE, 1): "e31178057ed3c051",
    (COMPLETION_CERTIFICATE, 2): "ca5238ee9eb1db8b",
    (STUDENT_CONTRACT, 1): "1525e074acbf464c",
    (STUDENT_CONTRACT, 2): "9a6d730c8c6b80b5",
    (THEORY_SCHEDULE, 1): "d086746a71a345c2",
}


def test_every_published_version_is_pinned_and_unedited():
    seen = {}
    for versions in TEMPLATES.values():
        for template in versions:
            seen[(template.key, template.version)] = template_fingerprint(template)

    assert seen == PUBLISHED_FINGERPRINTS, (
        "A published template changed. Add the next version instead of editing "
        "this one, then pin its fingerprint here."
    )


def test_versions_are_stored_oldest_first_so_the_newest_is_the_one_used():
    for key, versions in TEMPLATES.items():
        numbers = [template.version for template in versions]
        assert numbers == sorted(numbers), key
        assert get_template(key) is versions[-1]


def test_a_missing_required_field_stops_the_document_and_names_the_field():
    """A statutory field printed blank looks finished, which is worse."""
    template = get_template(COMPLETION_CERTIFICATE)

    with pytest.raises(TemplateFieldMissing) as error:
        assert_required_fields(
            template,
            {
                "number": "1/2026",
                "issuedAt": "2026-07-01",
                "school": {"name": ""},
                "student": {"fullName": "Jan Nowak"},
            },
        )

    assert "school.name" in str(error.value)


def test_a_blank_string_counts_as_missing_and_so_does_an_absent_branch():
    template = get_template(THEORY_SCHEDULE)

    with pytest.raises(TemplateFieldMissing):
        assert_required_fields(template, {"studentName": "Jan Nowak"})

    with pytest.raises(TemplateFieldMissing):
        assert_required_fields(template, {"studentName": "   ", "schoolName": "OSK"})


def test_a_complete_payload_passes_untouched():
    template = get_template(STUDENT_CONTRACT)

    assert_required_fields(
        template,
        {
            "school": {"name": "OSK Test"},
            "student": {"fullName": "Jan Nowak"},
            "course": {"category": "B"},
        },
    )


def test_the_described_template_carries_the_section_order():
    described = describe_template(get_template(STUDENT_CONTRACT))

    assert described["key"] == STUDENT_CONTRACT
    assert described["version"] == 2
    assert [section["key"] for section in described["sections"]] == [
        "parties",
        "scope",
        "price",
        "duties",
        "privacy",
        "conclusion",
        "signatures",
    ]


def test_the_printed_sentence_names_the_version_it_came_from():
    template = get_template(COMPLETION_CERTIFICATE)

    assert template.version_label.startswith(template.label)
    assert f"wersja szablonu {template.version}" in template.version_label


def test_the_fingerprint_moves_when_the_section_order_moves():
    """The guard has to notice a reorder, not just a reworded label."""
    original = get_template(THEORY_SCHEDULE)
    reordered = DocumentTemplate(
        key=original.key,
        version=original.version,
        label=original.label,
        required_fields=original.required_fields,
        sections=tuple(reversed(original.sections)),
    )

    assert template_fingerprint(reordered) != template_fingerprint(original)


def test_the_fingerprint_moves_when_a_required_field_is_dropped():
    original = get_template(STUDENT_CONTRACT)
    relaxed = DocumentTemplate(
        key=original.key,
        version=original.version,
        label=original.label,
        required_fields=original.required_fields[:-1],
        sections=original.sections,
    )

    assert template_fingerprint(relaxed) != template_fingerprint(original)


def test_an_unknown_template_key_fails_loudly():
    with pytest.raises(KeyError):
        get_template("nieistniejacy-szablon")


def test_sections_are_immutable_values():
    """A published section cannot be rewritten in place, only superseded."""
    section = TemplateSection("header", "Nagłówek")

    with pytest.raises(dataclasses.FrozenInstanceError):
        section.key = "inny"  # type: ignore[misc]
