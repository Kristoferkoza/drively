"""Versioned document templates (L26-DOC-09).

Until now "the template" of a printed document was a sentence: three modules
each kept a `TEMPLATE_VERSION` string, pasted into the payload. That is enough
to print a line and not enough to answer any of the questions a template has to
answer. Which fields must a document state before it may be handed over? In what
order do its sections run? And, the one that costs the most later: was this
document produced by the same template as that one, or did somebody edit the
string in between?

So a template is a value here, not a caption:

* it has a **key and a version number**, and both travel in the payload, so a
  reader can tell two documents apart without comparing prose;
* it declares its **required fields**, and `assert_required_fields` refuses to
  build a document that would print one of them blank. A statutory field that
  renders as an empty line is worse than a failure, because it looks finished;
* it declares its **sections in order**, so the running order of a legal document
  is data the code can check rather than the accident of how a function was
  written;
* it is **immutable once published**. Changing the wording, the field set or the
  section order of a published version is not an edit, it is a new version.
  `template_fingerprint` makes that rule enforceable: the test suite pins the
  fingerprint of every published version, so editing one in place fails with a
  message saying to add the next version instead.

There is deliberately no editor and no database table. The spec asks for a few
controlled templates kept in code first, and a table would invite exactly the
per-row editing this module exists to prevent.
"""

import hashlib
import json
from dataclasses import dataclass

COMPLETION_CERTIFICATE = "completionCertificate"
STUDENT_CONTRACT = "studentContract"
THEORY_SCHEDULE = "theorySchedule"


class TemplateFieldMissing(Exception):
    """A document was built without a field its template requires."""


@dataclass(frozen=True)
class TemplateSection:
    key: str
    label: str


@dataclass(frozen=True)
class DocumentTemplate:
    key: str
    version: int
    # The sentence the document prints. It says plainly that the layout is a
    # working draft, which is a claim the product must keep making until a
    # lawyer says otherwise.
    label: str
    required_fields: tuple[str, ...]
    sections: tuple[TemplateSection, ...]

    @property
    def version_label(self) -> str:
        return f"{self.label} · wersja szablonu {self.version}"


# Published versions, oldest first. A new version is appended; the entries above
# it are never edited.
TEMPLATES: dict[str, tuple[DocumentTemplate, ...]] = {
    COMPLETION_CERTIFICATE: (
        DocumentTemplate(
            key=COMPLETION_CERTIFICATE,
            version=1,
            label=(
                "zaświadczenie o ukończeniu szkolenia · układ roboczy v1 (2026-07) — "
                "oczekuje na potwierdzenie praktyków OSK"
            ),
            required_fields=("number", "issuedAt", "school.name", "student.fullName"),
            sections=(
                TemplateSection("header", "Nagłówek i numer zaświadczenia"),
                TemplateSection("school", "Ośrodek szkolenia"),
                TemplateSection("student", "Dane osoby szkolonej"),
                TemplateSection("training", "Zakres ukończonego szkolenia"),
                TemplateSection("legal", "Podstawa prawna i podpis"),
            ),
        ),
    ),
    STUDENT_CONTRACT: (
        DocumentTemplate(
            key=STUDENT_CONTRACT,
            version=1,
            label=(
                "umowa o szkolenie · wzór roboczy v1 (2026-07) — "
                "projekt do weryfikacji prawnej, nieoznaczony jako zgodny"
            ),
            required_fields=("school.name", "student.fullName", "course.category"),
            sections=(
                TemplateSection("parties", "Strony umowy"),
                TemplateSection("scope", "Zakres szkolenia"),
                TemplateSection("price", "Cena i harmonogram płatności"),
                TemplateSection("duties", "Obowiązki stron"),
                TemplateSection("privacy", "Informacja o przetwarzaniu danych"),
                TemplateSection("signatures", "Podpisy"),
            ),
        ),
    ),
    THEORY_SCHEDULE: (
        DocumentTemplate(
            key=THEORY_SCHEDULE,
            version=1,
            label=(
                "harmonogram zajęć teoretycznych · układ roboczy v1 (2026-07) — "
                "oczekuje na potwierdzenie praktyków OSK"
            ),
            required_fields=("studentName", "schoolName"),
            sections=(
                TemplateSection("header", "Kursant i ośrodek"),
                TemplateSection("entries", "Zajęcia i obecność"),
                TemplateSection("summary", "Podsumowanie frekwencji"),
            ),
        ),
    ),
}


def get_template(key: str) -> DocumentTemplate:
    """The version a document generated today is built from: the newest one."""
    versions = TEMPLATES.get(key)
    if not versions:
        raise KeyError(f"unknown document template: {key}")
    return versions[-1]


def _read_path(payload: dict, path: str):
    value = payload
    for part in path.split("."):
        if not isinstance(value, dict):
            return None
        value = value.get(part)
    return value


def assert_required_fields(template: DocumentTemplate, payload: dict) -> None:
    """Refuse to hand over a document with a required field left blank.

    Blank and missing are the same failure here. A certificate printed with an
    empty name is not a partial document, it is a wrong one, and it is wrong in
    the way that gets noticed by whoever receives it rather than by us.
    """
    for path in template.required_fields:
        value = _read_path(payload, path)
        if value is None or (isinstance(value, str) and not value.strip()):
            raise TemplateFieldMissing(
                f'{template.key} v{template.version}: brak wymaganego pola "{path}".'
            )


def describe_template(template: DocumentTemplate) -> dict:
    return {
        "key": template.key,
        "version": template.version,
        "label": template.label,
        "sections": [{"key": section.key, "label": section.label} for section in template.sections],
    }


def template_fingerprint(template: DocumentTemplate) -> str:
    """A stable digest of everything a published version promises.

    Pinned by the test suite. It changes only when the wording, the required
    fields or the section order change, which are precisely the changes that
    must arrive as a new version rather than as an edit.
    """
    payload = json.dumps(
        {
            "key": template.key,
            "version": template.version,
            "label": template.label,
            "requiredFields": list(template.required_fields),
            "sections": [[section.key, section.label] for section in template.sections],
        },
        ensure_ascii=False,
        sort_keys=True,
    )
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()[:16]
