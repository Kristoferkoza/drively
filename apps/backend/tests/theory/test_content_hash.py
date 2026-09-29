import pytest

from apps.theory.content_hash import build_question_content_hash


def make_kwargs(**overrides):
    kwargs = {
        "text": "Czy w tej sytuacji masz obowiązek zatrzymać pojazd?",
        "correct_answer": "YES",
        "explanation": "",
        "points": 3,
        "scope": "basic",
        "category": "road-rules",
        "media_url": "/media/theory/questions/AK_D05_06_org.mp4",
        "options": [
            {"key": "YES", "label": "Tak", "order": 0},
            {"key": "NO", "label": "Nie", "order": 1},
        ],
    }
    kwargs.update(overrides)
    return kwargs


def test_hash_is_stable_across_calls():
    assert build_question_content_hash(**make_kwargs()) == build_question_content_hash(
        **make_kwargs()
    )


def test_hash_is_thirty_two_hex_characters():
    value = build_question_content_hash(**make_kwargs())

    assert len(value) == 32
    assert set(value) <= set("0123456789abcdef")


def test_option_order_is_part_of_the_hash():
    reordered = [
        {"key": "NO", "label": "Nie", "order": 0},
        {"key": "YES", "label": "Tak", "order": 1},
    ]

    assert build_question_content_hash(**make_kwargs()) != build_question_content_hash(
        **make_kwargs(options=reordered)
    )


def test_option_input_order_does_not_matter_when_order_field_matches():
    shuffled = [
        {"key": "NO", "label": "Nie", "order": 1},
        {"key": "YES", "label": "Tak", "order": 0},
    ]

    assert build_question_content_hash(**make_kwargs()) == build_question_content_hash(
        **make_kwargs(options=shuffled)
    )


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("text", "Inne pytanie"),
        ("correct_answer", "NO"),
        ("explanation", "Nowe wyjaśnienie"),
        ("points", 2),
        ("scope", "specialist"),
        ("category", "right-of-way"),
        ("media_url", "/media/theory/questions/other.mp4"),
    ],
)
def test_every_user_visible_field_changes_the_hash(field, value):
    assert build_question_content_hash(**make_kwargs()) != build_question_content_hash(
        **make_kwargs(**{field: value})
    )


def test_option_label_change_changes_the_hash():
    relabelled = [
        {"key": "YES", "label": "Owszem", "order": 0},
        {"key": "NO", "label": "Nie", "order": 1},
    ]

    assert build_question_content_hash(**make_kwargs()) != build_question_content_hash(
        **make_kwargs(options=relabelled)
    )
