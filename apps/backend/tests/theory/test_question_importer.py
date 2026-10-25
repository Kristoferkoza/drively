from zipfile import ZipFile

import pytest

from apps.theory.importers import (
    SpreadsheetQuestionRow,
    import_theory_questions,
    parse_question_row,
    parse_theory_question_spreadsheet,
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

    result = import_theory_questions(
        [imported_question], release_version="2026-07", deactivate_missing=True
    )

    assert result.created == 1
    assert result.updated == 0
    assert result.deactivated == 1
    assert Question.objects.get(pk=stale_question.pk).is_active is False

    question = Question.objects.get(external_id="99")
    assert question.is_active is True
    assert question.media_type == MediaType.IMAGE
    assert question.media_url == "https://cdn.example.com/theory/IMG_4251orgbm.jpg"
    assert list(question.license_categories.order_by("code").values_list("code", flat=True)) == [
        "B"
    ]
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

    result = import_theory_questions([updated_question], release_version="2026-07")

    assert result.created == 0
    assert result.updated == 1
    question.refresh_from_db()
    assert question.text == "Zaktualizowana treść pytania?"
    assert question.points == 2
    assert question.correct_answer == AnswerKey.YES
    assert list(question.license_categories.order_by("code").values_list("code", flat=True)) == [
        "B"
    ]
    assert QuestionOption.objects.filter(question=question).count() == 2


def test_import_persists_translations_and_reports_coverage():
    imported = parse_question_row(
        make_row(
            {
                "Numer pytania": "290",
                "Pytanie": "Jaka odleglosc?",
                "Odpowiedź A": "800 m.",
                "Odpowiedź B": "500 m.",
                "Odpowiedź C": "200 m.",
                "Poprawna odp": "B",
                "Zakres struktury": "SPECJALISTYCZNY",
                "Liczba punktów": "3",
                "Kategorie": "C",
                "Pytanie [EN]": "What distance?",
                "Odpowiedź A [EN]": "800 m.",
                "Odpowiedź B [EN]": "500 m.",
                "Odpowiedź C [EN]": "200 m.",
                "Pytanie [UA]": "Яка відстань?",
                "Odpowiedź A [UA]": "800 м.",
                "Odpowiedź B [UA]": "500 м.",
                "Odpowiedź C [UA]": "200 м.",
            }
        )
    )

    result = import_theory_questions([imported], release_version="2026-07")

    assert result.translation_counts == {"en": 1, "de": 0, "uk": 1}
    question = Question.objects.get(external_id="290")
    assert question.translations.get(language="en").text == "What distance?"
    assert question.translations.get(language="uk").text == "Яка відстань?"
    option_b = question.options.get(key="B")
    assert option_b.translations.get(language="en").label == "500 m."
    assert option_b.translations.get(language="uk").label == "500 м."


def test_reimport_updates_translations_without_duplicates():
    def build(text_en):
        return parse_question_row(
            make_row(
                {
                    "Numer pytania": "290",
                    "Pytanie": "Jaka odleglosc?",
                    "Odpowiedź A": "800 m.",
                    "Odpowiedź B": "500 m.",
                    "Odpowiedź C": "200 m.",
                    "Poprawna odp": "B",
                    "Zakres struktury": "SPECJALISTYCZNY",
                    "Liczba punktów": "3",
                    "Kategorie": "C",
                    "Pytanie [EN]": text_en,
                    "Odpowiedź A [EN]": "800 m.",
                    "Odpowiedź B [EN]": "500 m.",
                    "Odpowiedź C [EN]": "200 m.",
                }
            )
        )

    import_theory_questions([build("What distance?")], release_version="2026-07")
    import_theory_questions([build("What is the distance?")], release_version="2026-08")

    question = Question.objects.get(external_id="290")
    assert question.translations.filter(language="en").count() == 1
    assert question.translations.get(language="en").text == "What is the distance?"


SPREADSHEET_HEADERS = [
    "Numer pytania",
    "Pytanie",
    "Odpowiedź A",
    "Odpowiedź B",
    "Odpowiedź C",
    "Poprawna odp",
    "Media",
    "Zakres struktury",
    "Liczba punktów",
    "Kategorie",
]


def write_catalog_workbook(path, *, rows, headers=None, sheet_name="katalog"):
    headers = headers or SPREADSHEET_HEADERS

    def column_name(index):
        name = ""
        while index:
            index, remainder = divmod(index - 1, 26)
            name = chr(65 + remainder) + name
        return name

    def cell_xml(row_number, column_index, value):
        reference = f"{column_name(column_index)}{row_number}"
        if value is None:
            return f'<c r="{reference}"/>'
        return f'<c r="{reference}" t="inlineStr"><is><t>{value}</t></is></c>'

    def row_xml(row_number, values):
        cells = "".join(
            cell_xml(row_number, column_index, value)
            for column_index, value in enumerate(values, start=1)
        )
        return f'<row r="{row_number}">{cells}</row>'

    sheet_rows = [row_xml(1, headers)]
    for row_number, values in enumerate(rows, start=2):
        sheet_rows.append(row_xml(row_number, values))

    with ZipFile(path, "w") as workbook:
        workbook.writestr(
            "xl/workbook.xml",
            (
                '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
                'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
                f'<sheets><sheet name="{sheet_name}" sheetId="1" r:id="rId1"/>'
                "</sheets></workbook>"
            ),
        )
        workbook.writestr(
            "xl/_rels/workbook.xml.rels",
            (
                '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/'
                'relationships">'
                '<Relationship Id="rId1" '
                'Type="http://schemas.openxmlformats.org/officeDocument/2006/'
                'relationships/worksheet" Target="worksheets/sheet1.xml"/>'
                "</Relationships>"
            ),
        )
        workbook.writestr(
            "xl/worksheets/sheet1.xml",
            (
                '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
                f"<sheetData>{''.join(sheet_rows)}</sheetData>"
                "</worksheet>"
            ),
        )


def test_parse_spreadsheet_skips_empty_rows(tmp_path):
    workbook_path = tmp_path / "catalog.xlsx"
    write_catalog_workbook(
        workbook_path,
        rows=[
            ["1", "Czy wolno jechać?", "", "", "", "T", "", "PODSTAWOWY", "1", "B"],
            [None] * len(SPREADSHEET_HEADERS),
        ],
    )

    result = parse_theory_question_spreadsheet(workbook_path)

    assert len(result.questions) == 1
    assert result.skipped_rows == 1
    assert result.issues == []


def test_parse_spreadsheet_filters_by_license_category(tmp_path):
    workbook_path = tmp_path / "catalog.xlsx"
    write_catalog_workbook(
        workbook_path,
        rows=[
            ["1", "Czy wolno jechać?", "", "", "", "T", "", "PODSTAWOWY", "1", "B"],
            ["2", "Czy motorower ma światła?", "", "", "", "N", "", "PODSTAWOWY", "1", "AM"],
        ],
    )

    result = parse_theory_question_spreadsheet(workbook_path, license_category="B")

    assert [question.external_id for question in result.questions] == ["1"]
    assert result.skipped_rows == 1


def test_parse_spreadsheet_requires_headers(tmp_path):
    workbook_path = tmp_path / "catalog.xlsx"
    write_catalog_workbook(
        workbook_path,
        headers=[header for header in SPREADSHEET_HEADERS if header != "Kategorie"],
        rows=[],
    )

    with pytest.raises(ValueError, match="missing required headers: Kategorie"):
        parse_theory_question_spreadsheet(workbook_path)


def test_parse_spreadsheet_reports_unsupported_answer(tmp_path):
    workbook_path = tmp_path / "catalog.xlsx"
    write_catalog_workbook(
        workbook_path,
        rows=[
            ["1", "Czy wolno jechać?", "", "", "", "X", "", "PODSTAWOWY", "1", "B"],
        ],
    )

    result = parse_theory_question_spreadsheet(workbook_path)

    assert result.questions == []
    assert result.skipped_rows == 1
    assert result.issues[0].message == "Unsupported correct answer: X."


def test_parse_spreadsheet_builds_media_url_and_mime_type(tmp_path):
    workbook_path = tmp_path / "catalog.xlsx"
    write_catalog_workbook(
        workbook_path,
        rows=[
            [
                "1",
                "Czy znak ostrzega przed zakrętem?",
                "",
                "",
                "",
                "T",
                "znak ostrzegawczy.jpg",
                "PODSTAWOWY",
                "1",
                "B",
            ],
        ],
    )

    result = parse_theory_question_spreadsheet(
        workbook_path,
        media_base_url="https://cdn.example.com/theory/questions",
    )

    question = result.questions[0]
    assert question.media_type == MediaType.IMAGE
    assert question.media_mime_type == "image/jpeg"
    assert question.media_url == "https://cdn.example.com/theory/questions/znak%20ostrzegawczy.jpg"
    assert question.media_alt == "Materiał do pytania"


def test_parse_question_reads_translations_for_abc_question():
    question = parse_question_row(
        make_row(
            {
                "Numer pytania": "290",
                "Pytanie": "Jaka odleglosc nalezy zachowac?",
                "Odpowiedź A": "Nie mniejsza niz 800 metrow.",
                "Odpowiedź B": "Nie mniejsza niz 500 metrow.",
                "Odpowiedź C": "Nie mniejsza niz 200 metrow.",
                "Poprawna odp": "B",
                "Zakres struktury": "SPECJALISTYCZNY",
                "Liczba punktów": "3",
                "Kategorie": "C",
                "Pytanie [EN]": "What distance must be kept?",
                "Odpowiedź A [EN]": "No less than 800 metres.",
                "Odpowiedź B [EN]": "No less than 500 metres.",
                "Odpowiedź C [EN]": "No less than 200 metres.",
                "Pytanie [UA]": "Яку відстань потрібно зберігати?",
                "Odpowiedź A [UA]": "Не менше 800 метрів.",
                "Odpowiedź B [UA]": "Не менше 500 метрів.",
                "Odpowiedź C [UA]": "Не менше 200 метрів.",
            }
        )
    )

    assert question.translations["en"].text == "What distance must be kept?"
    assert question.translations["en"].options == {
        "A": "No less than 800 metres.",
        "B": "No less than 500 metres.",
        "C": "No less than 200 metres.",
    }
    assert question.translations["uk"].text == "Яку відстань потрібно зберігати?"
    # no [D] columns -> no de language
    assert "de" not in question.translations
    # category comes from PL, not from the translations
    assert question.category in QuestionCategory.values


def test_parse_yes_no_question_localizes_options_from_constants():
    question = parse_question_row(
        make_row(
            {
                "Numer pytania": "99",
                "Pytanie": "Czy masz obowiazek zatrzymac pojazd?",
                "Poprawna odp": "T",
                "Zakres struktury": "PODSTAWOWY",
                "Liczba punktów": "3",
                "Kategorie": "B",
                "Pytanie [EN]": "Are you obliged to stop?",
                "Pytanie [D]": "Bist du verpflichtet anzuhalten?",
                "Pytanie [UA]": "Чи зобов'язані Ви зупинитися?",
            }
        )
    )

    assert question.translations["en"].text == "Are you obliged to stop?"
    assert question.translations["en"].options == {AnswerKey.YES: "Yes", AnswerKey.NO: "No"}
    assert question.translations["de"].options == {AnswerKey.YES: "Ja", AnswerKey.NO: "Nein"}
    assert question.translations["uk"].options == {AnswerKey.YES: "Так", AnswerKey.NO: "Ні"}


def test_parse_without_translation_columns_yields_empty_translations():
    question = parse_question_row(
        make_row(
            {
                "Numer pytania": "1",
                "Pytanie": "Czy wolno jechac?",
                "Poprawna odp": "T",
                "Zakres struktury": "PODSTAWOWY",
                "Liczba punktów": "1",
                "Kategorie": "B",
            }
        )
    )

    assert question.translations == {}
