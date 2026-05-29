import pytest

from apps.theory.importers import (
    SpreadsheetQuestionRow,
    import_theory_questions,
    parse_question_row,
)
from apps.theory.models import (
    AnswerKey,
    LicenseCategory,
    MediaType,
    Question,
    QuestionCategory,
    QuestionOption,
    QuestionScope,
)

pytestmark = pytest.mark.django_db


def make_row(values):
    return SpreadsheetQuestionRow(sheet_name="katalog", row_number=2, values=values)


def test_parse_basic_question_from_official_catalog_row():
    question = parse_question_row(
        make_row(
            {
                "Numer pytania": "99",
                "Pytanie": "Czy w tej sytuacji masz obowiązek zatrzymać pojazd?",
                "Odpowiedź A": "",
                "Odpowiedź B": "",
                "Odpowiedź C": "",
                "Poprawna odp": "T",
                "Media": "AK_D05_06_org.wmv",
                "Zakres struktury": "PODSTAWOWY",
                "Liczba punktów": "3",
                "Kategorie": "A,B,C,D",
            }
        ),
        media_base_url="https://cdn.example.com/theory",
    )

    assert question.external_id == "99"
    assert question.scope == QuestionScope.BASIC
    assert question.points == 3
    assert question.correct_answer == AnswerKey.YES
    assert question.license_categories == ["A", "B", "C", "D"]
    assert question.options == [
        {"key": AnswerKey.YES, "label": "Tak", "order": 0},
        {"key": AnswerKey.NO, "label": "Nie", "order": 1},
    ]
    assert question.media_type == MediaType.VIDEO
    assert question.media_mime_type == "video/x-ms-wmv"
    assert question.media_url == "https://cdn.example.com/theory/AK_D05_06_org.wmv"


def test_parse_specialist_question_from_official_catalog_row():
    question = parse_question_row(
        make_row(
            {
                "Numer pytania": "290",
                "Pytanie": (
                    "Jaką odległość należy zachować między jadącymi kolumnami "
                    "samochodów ciężarowych?"
                ),
                "Odpowiedź A": "Nie mniejszą niż 800 metrów.",
                "Odpowiedź B": "Nie mniejszą niż 500 metrów.",
                "Odpowiedź C": "Nie mniejszą niż 200 metrów.",
                "Poprawna odp": "B",
                "Media": "",
                "Zakres struktury": "SPECJALISTYCZNY",
                "Liczba punktów": "3",
                "Kategorie": "C",
            }
        )
    )

    assert question.scope == QuestionScope.SPECIALIST
    assert question.correct_answer == AnswerKey.B
    assert question.license_categories == ["C"]
    assert [option["key"] for option in question.options] == [AnswerKey.A, AnswerKey.B, AnswerKey.C]
    assert question.category in QuestionCategory.values


def test_import_theory_questions_upserts_options_and_deactivates_missing_question():
    stale_question = Question.objects.create(
        external_id="old-question",
        scope=QuestionScope.BASIC,
        points=1,
        text="Old question",
        correct_answer=AnswerKey.YES,
        category=QuestionCategory.ROAD_RULES,
        is_active=True,
    )
    imported_question = parse_question_row(
        make_row(
            {
                "Numer pytania": "99",
                "Pytanie": "Czy w tej sytuacji masz obowiązek zatrzymać pojazd?",
                "Odpowiedź A": "",
                "Odpowiedź B": "",
                "Odpowiedź C": "",
                "Poprawna odp": "N",
                "Media": "IMG_4251orgbm.jpg",
                "Zakres struktury": "PODSTAWOWY",
                "Liczba punktów": "1",
                "Kategorie": "B",
            }
        ),
        media_base_url="https://cdn.example.com/theory",
    )

    result = import_theory_questions([imported_question], deactivate_missing=True)

    assert result.created == 1
    assert result.updated == 0
    assert result.deactivated == 1
    assert Question.objects.get(pk=stale_question.pk).is_active is False

    question = Question.objects.get(external_id="99")
    assert question.is_active is True
    assert question.media_type == MediaType.IMAGE
    assert question.media_url == "https://cdn.example.com/theory/IMG_4251orgbm.jpg"
    assert list(question.license_categories.order_by("code").values_list("code", flat=True)) == ["B"]
    assert LicenseCategory.objects.filter(code="B", is_active=True).exists()
    assert list(question.options.order_by("order").values_list("key", "label")) == [
        (AnswerKey.YES, "Tak"),
        (AnswerKey.NO, "Nie"),
    ]

    updated_question = parse_question_row(
        make_row(
            {
                "Numer pytania": "99",
                "Pytanie": "Zaktualizowana treść pytania?",
                "Odpowiedź A": "",
                "Odpowiedź B": "",
                "Odpowiedź C": "",
                "Poprawna odp": "T",
                "Media": "",
                "Zakres struktury": "PODSTAWOWY",
                "Liczba punktów": "2",
                "Kategorie": "B",
            }
        )
    )

    result = import_theory_questions([updated_question])

    assert result.created == 0
    assert result.updated == 1
    question.refresh_from_db()
    assert question.text == "Zaktualizowana treść pytania?"
    assert question.points == 2
    assert question.correct_answer == AnswerKey.YES
    assert list(question.license_categories.order_by("code").values_list("code", flat=True)) == ["B"]
    assert QuestionOption.objects.filter(question=question).count() == 2
