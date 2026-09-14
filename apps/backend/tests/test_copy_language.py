"""Copy the backend produces is Polish, the seed's copy included (QA-23).

`apps/web/tests/ui-copy-language.test.ts` guards the web app's accessible
names and `apps/mobile/src/uiCopyLanguage.test.ts` the mobile app's
accessibility labels. The backend has no attribute to read, so this walks the
positions copy is written into: the keyword arguments that carry text a person
reads (`detail=`, `message=`, `title=`, `notes=`...), the same names used as
dictionary keys (which is how the seed writes), the message of an exception
that reaches the API, under its own name or an import alias, and
`default_error_messages`. "Demo provider settlement for school finance
presentation" went from `demo_seed/payments.py` straight into the finances
panel through exactly such a position.

The reading starts from the web guard's word list and differs where a whole
sentence differs from a two-word name: the list is longer by the verbs and
adjectives of a typical error message ("Enter a valid phone number." has no
function word), and a Polish function word is a vote, not a veto, because "You
do not have permission" has `do` in it. A diacritic still settles it. It is a
word list, not a language detector, and it stays quiet on one borrowed word
(PDF, SMS, WORD). Text outside a copy position stays English by the convention
(a log line, an assertion, `ImproperlyConfigured`, the argparse `help` of a
management command) and is not read here at all; a value built from a variable
is out of reach, the same way it is on web.
"""

from __future__ import annotations

import ast
import re
from collections.abc import Iterator
from pathlib import Path

BACKEND_APPS = Path(__file__).resolve().parents[1] / "apps"
SKIPPED_DIRS = {"migrations", "tests", "__pycache__"}

COPY_KEYWORDS = {
    "detail",
    "message",
    "title",
    "subject",
    "label",
    "description",
    "error",
    "help_text",
    "verbose_name",
    "note",
    "notes",
}
COPY_EXCEPTIONS = {
    "ValidationError",
    "PermissionDenied",
    "NotFound",
    "ParseError",
    "APIException",
    "EmailDeliveryError",
    "EmailSuppressedError",
}

ENGLISH = re.compile(
    r"\b(the|and|of|for|with|from|your|you|this|that|are|not|next|previous|choose|go"
    r"|week|month|day|year|preview|selected|today|close|open|save|cancel|delete|search"
    r"|loading|error|page|zoom|in|out|controls|expand|collapse|show|hide|toggle|edit|add"
    r"|remove|view|back|is|was|has|have|been|cannot|must|already|invalid|valid|required"
    r"|missing|please|only|an|it|when|after|before|does|could|should|would|because"
    r"|again|another|enter|provide|value|field|allowed|exceeds|least|maximum|minimum"
    r"|found|exists|expected|unable|failed|denied|forbidden|unknown|too|empty|blank)\b",
    re.IGNORECASE,
)

# `to`, `a`, `on`, `by` and `no` are missing from the English list on purpose:
# each is also a Polish word ("Kurs prawa jazdy kategorii A" is Polish), and
# one of them was enough to make the word list call a Polish sentence English.
POLISH_LETTERS = re.compile(r"[ąćęłńóśźż]", re.IGNORECASE)
POLISH_WORDS = re.compile(
    r"\b(i|w|z|na|do|jest|nie|się|lub|albo|oraz|dla|od|po|przez|tylko|bez|brak|ten|ta"
    r"|jak|masz|twoj\w*|dni|rok|tygodnie|zamkniete|zrobione)\b",
    re.IGNORECASE,
)


def reads_as_english(text: str) -> bool:
    """More English words than Polish ones, and not a single Polish letter."""
    if " " not in text or POLISH_LETTERS.search(text):
        return False
    return len(ENGLISH.findall(text)) > len(POLISH_WORDS.findall(text))


def _text(node: ast.AST) -> str | None:
    """The literal text of a string or an f-string, with the holes blanked."""
    if isinstance(node, ast.Constant) and isinstance(node.value, str):
        return node.value
    if isinstance(node, ast.JoinedStr):
        return "".join(
            part.value if isinstance(part, ast.Constant) and isinstance(part.value, str) else " "
            for part in node.values
        )
    return None


def _texts(node: ast.AST) -> Iterator[str]:
    """Every literal in a value: the string itself, a list of them, a dict's values."""
    if (text := _text(node)) is not None:
        yield text
    elif isinstance(node, ast.List | ast.Tuple):
        for element in node.elts:
            yield from _texts(element)
    elif isinstance(node, ast.Dict):
        for value in node.values:
            if value is not None:
                yield from _texts(value)


def _called_name(node: ast.Call) -> str:
    if isinstance(node.func, ast.Name):
        return node.func.id
    if isinstance(node.func, ast.Attribute):
        return node.func.attr
    return ""


def _exception_names(tree: ast.AST) -> set[str]:
    """The copy-carrying exceptions plus whatever this module imports them as."""
    names = set(COPY_EXCEPTIONS)
    for node in ast.walk(tree):
        if isinstance(node, ast.Import | ast.ImportFrom):
            for alias in node.names:
                if alias.asname and alias.name.rpartition(".")[2] in COPY_EXCEPTIONS:
                    names.add(alias.asname)
    return names


def copy_literals(source: str) -> Iterator[str]:
    """Every string literal sitting in a position a person will read it from."""
    tree = ast.parse(source)
    exception_names = _exception_names(tree)

    for node in ast.walk(tree):
        if isinstance(node, ast.Call):
            if _called_name(node) in exception_names and node.args:
                first = node.args[0]
                if isinstance(first, ast.Dict):
                    # A dict keyed by field names; a copy-named key is the
                    # Dict branch's below, so it is not read twice.
                    for key, value in zip(first.keys, first.values, strict=True):
                        if value is not None and not (
                            isinstance(key, ast.Constant) and key.value in COPY_KEYWORDS
                        ):
                            yield from _texts(value)
                else:
                    yield from _texts(first)
            for keyword in node.keywords:
                if keyword.arg in COPY_KEYWORDS:
                    yield from _texts(keyword.value)
        elif isinstance(node, ast.Dict):
            for key, value in zip(node.keys, node.values, strict=True):
                if (
                    isinstance(key, ast.Constant)
                    and key.value in COPY_KEYWORDS
                    and value is not None
                ):
                    yield from _texts(value)
        elif isinstance(node, ast.Assign):
            if any(
                isinstance(target, ast.Name) and target.id == "default_error_messages"
                for target in node.targets
            ):
                yield from _texts(node.value)


def _source_files() -> list[Path]:
    return sorted(
        path
        for path in BACKEND_APPS.rglob("*.py")
        if not SKIPPED_DIRS & set(path.relative_to(BACKEND_APPS).parts)
    )


def find_english_copy(path: Path) -> list[str]:
    relative = path.relative_to(BACKEND_APPS)
    return [
        f"{relative}: {text[:80]}"
        for text in copy_literals(path.read_text(encoding="utf-8"))
        if reads_as_english(text)
    ]


def test_backend_copy_is_polish() -> None:
    offenders = [line for path in _source_files() for line in find_english_copy(path)]

    assert offenders == [], "\n".join(offenders)


def test_reads_as_english_names_an_english_sentence_and_leaves_polish_alone() -> None:
    assert reads_as_english("Enter a valid phone number.") is True
    assert reads_as_english("Demo provider settlement for school finance presentation.") is True
    # A Polish function word that is also English ("do", "ten") is outvoted.
    assert reads_as_english("You do not have permission to change this lesson.") is True
    assert reads_as_english("Enter at least ten characters.") is True
    assert reads_as_english("Podaj poprawny numer telefonu.") is False
    # Polish without a single diacritic still has to survive, articles included.
    assert reads_as_english("Kurs prawa jazdy kategorii A.") is False
    assert reads_as_english("Konto na ten sam adres") is False
    # One borrowed word is not an English sentence.
    assert reads_as_english("PDF") is False


def test_the_scan_reads_keyword_arguments_dictionary_keys_and_exception_messages() -> None:
    source = "\n".join(
        [
            "from rest_framework.exceptions import ValidationError as DRFValidationError",
            'raise serializers.ValidationError("The date is in the past.")',
            'raise DRFValidationError({"startsAt": ["Termin jest w przeszłości.", "Choose another day."]})',
            'raise ValidationError({"detail": "Only one entry per day."})',
            'raise ImproperlyConfigured("EMAIL_PROVIDER is not one of the known providers.")',
            'notify(user, title=f"Payment of {amount} is overdue", message="Zaległość w opłacie.")',
            'rows = [{"notes": "Demo provider settlement for the presentation.", "label": "Rata"}]',
            'default_error_messages = {"invalid": "Enter a valid value."}',
            'parser.add_argument("--dry-run", help="Report what is due without deleting anything.")',
        ]
    )

    # `ast.walk` is breadth first, so the order is the tree's, not the file's.
    assert sorted(text for text in copy_literals(source) if reads_as_english(text)) == sorted(
        [
            "The date is in the past.",
            "Choose another day.",
            "Only one entry per day.",
            "Payment of   is overdue",
            "Demo provider settlement for the presentation.",
            "Enter a valid value.",
        ]
    )
