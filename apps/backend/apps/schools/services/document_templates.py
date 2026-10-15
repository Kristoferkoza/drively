"""Versioned document templates: a value with a key, required fields and an order.

Immutable once published, with the fingerprint pinned by the test suite, so editing a published version in place fails and asks for the next one instead. No editor and no table, which would invite the per-row editing this prevents.
"""

import hashlib
import json
from dataclasses import dataclass, replace
from typing import Any

from .print_templates import LEGAL_REVIEW_NOTICE_V2, legal_review_label, working_layout_label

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


_COMPLETION_CERTIFICATE_V1 = DocumentTemplate(
    key=COMPLETION_CERTIFICATE,
    version=1,
    label=working_layout_label("zaświadczenie o ukończeniu szkolenia"),
    required_fields=("number", "issuedAt", "school.name", "student.fullName"),
    sections=(
        TemplateSection("header", "Nagłówek i numer zaświadczenia"),
        TemplateSection("school", "Ośrodek szkolenia"),
        TemplateSection("student", "Dane osoby szkolonej"),
        TemplateSection("training", "Zakres ukończonego szkolenia"),
        TemplateSection("legal", "Podstawa prawna i podpis"),
    ),
)

_STUDENT_CONTRACT_V1 = DocumentTemplate(
    key=STUDENT_CONTRACT,
    version=1,
    label=legal_review_label("umowa o szkolenie"),
    required_fields=("school.name", "student.fullName", "course.category"),
    sections=(
        TemplateSection("parties", "Strony umowy"),
        TemplateSection("scope", "Zakres szkolenia"),
        TemplateSection("price", "Cena i harmonogram płatności"),
        TemplateSection("duties", "Obowiązki stron"),
        TemplateSection("privacy", "Informacja o przetwarzaniu danych"),
        TemplateSection("signatures", "Podpisy"),
    ),
)

# Published versions, oldest first. A new version is appended; the entries above
# it are never edited.
TEMPLATES: dict[str, tuple[DocumentTemplate, ...]] = {
    COMPLETION_CERTIFICATE: (
        _COMPLETION_CERTIFICATE_V1,
        # Version 2 leaves room on paper for the stamp and a handwritten signature.
        replace(
            _COMPLETION_CERTIFICATE_V1,
            version=2,
            sections=(
                *_COMPLETION_CERTIFICATE_V1.sections[:-1],
                TemplateSection("legal", "Podstawa prawna"),
                TemplateSection("stamp", "Miejsce na pieczęć ośrodka"),
                TemplateSection("signature", "Miejsce na podpis kierownika ośrodka"),
            ),
        ),
    ),
    STUDENT_CONTRACT: (
        _STUDENT_CONTRACT_V1,
        # Version 2 says when and where the parties concluded it, above the signatures.
        replace(
            _STUDENT_CONTRACT_V1,
            version=2,
            label=legal_review_label("umowa o szkolenie", LEGAL_REVIEW_NOTICE_V2),
            sections=(
                *_STUDENT_CONTRACT_V1.sections[:-1],
                TemplateSection("conclusion", "Data i miejsce zawarcia umowy"),
                _STUDENT_CONTRACT_V1.sections[-1],
            ),
        ),
    ),
    THEORY_SCHEDULE: (
        DocumentTemplate(
            key=THEORY_SCHEDULE,
            version=1,
            label=working_layout_label("harmonogram zajęć teoretycznych"),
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
    value: Any = payload
    for part in path.split("."):
        if not isinstance(value, dict):
            return None
        value = value.get(part)
    return value


def assert_required_fields(template: DocumentTemplate, payload: dict) -> None:
    """Refuse to hand over a document with a required field left blank.

    A certificate printed with an empty name is not partial, it is wrong, and wrong in the way the person receiving it notices rather than we do.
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

    Pinned by the test suite, so exactly the changes that need a new version fail.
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
