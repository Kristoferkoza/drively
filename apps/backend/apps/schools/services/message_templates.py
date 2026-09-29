"""Message templates a school can edit, because the message goes out under its name.

No free interpolation: a closed list of placeholders per type, refused at save time, so a typo fails as the manager writes it rather than at three in the morning. Rendering never raises, because a message missing a word beats one that never went out.
"""

import re

from rest_framework.exceptions import ValidationError as DRFValidationError

from ..models import SchoolMessageTemplate, SchoolMessageTemplateKind

PLACEHOLDER_PATTERN = re.compile(r"\{([a-zA-Z_]+)\}")

# What each message type may talk about. Closed on purpose.
ALLOWED_PLACEHOLDERS = {
    SchoolMessageTemplateKind.LESSON_REMINDER: (
        "imie",
        "data",
        "godzina",
        "instruktor",
        "szkola",
    ),
}

DEFAULT_TEMPLATES: dict[str, tuple[str, str]] = {
    SchoolMessageTemplateKind.LESSON_REMINDER: (
        "Przypomnienie o jeździe",
        "Twoja jazda odbędzie się {data} o {godzina} z instruktorem {instruktor}.",
    ),
}


def allowed_placeholders(kind) -> tuple[str, ...]:
    return ALLOWED_PLACEHOLDERS.get(kind, ())


def validate_template_body(kind, body: str) -> None:
    allowed = set(allowed_placeholders(kind))
    used = set(PLACEHOLDER_PATTERN.findall(body))
    unknown = sorted(used - allowed)
    if unknown:
        raise DRFValidationError(
            {
                "body": (
                    "Nieznane zmienne: "
                    + ", ".join(f"{{{name}}}" for name in unknown)
                    + ". Dozwolone: "
                    + ", ".join(f"{{{name}}}" for name in sorted(allowed))
                    + "."
                )
            },
            code="unknown_template_variables",
        )


def render_template(body: str, values: dict) -> str:
    """Fill the placeholders. Unknown or missing ones render empty."""

    def replace(match):
        return str(values.get(match.group(1), "") or "")

    return PLACEHOLDER_PATTERN.sub(replace, body).strip()


def get_template(school, kind):
    """The school's own wording, or ours when it has not written one."""
    template = SchoolMessageTemplate.objects.filter(school=school, kind=kind).first()
    if template is not None:
        return template.title, template.body
    return DEFAULT_TEMPLATES[kind]


def upsert_template(school, *, kind, title, body):
    if kind not in dict(SchoolMessageTemplateKind.choices):
        raise DRFValidationError({"kind": "Nieznany typ komunikatu."}, code="unknown_template_kind")
    if not title.strip() or not body.strip():
        raise DRFValidationError(
            {"body": "Szablon musi mieć tytuł i treść."}, code="template_incomplete"
        )
    validate_template_body(kind, body)

    template, _ = SchoolMessageTemplate.objects.update_or_create(
        school=school,
        kind=kind,
        defaults={"title": title.strip(), "body": body.strip()},
    )
    return template


def build_template_list(school) -> dict:
    stored = {
        template.kind: template for template in SchoolMessageTemplate.objects.filter(school=school)
    }
    rows = []
    for kind, label in SchoolMessageTemplateKind.choices:
        template = stored.get(kind)
        default_title, default_body = DEFAULT_TEMPLATES[kind]
        rows.append(
            {
                "kind": kind,
                "kindLabel": label,
                "title": template.title if template else default_title,
                "body": template.body if template else default_body,
                # Said out loud, so the panel can show "using the default"
                # instead of pretending the school wrote this.
                "isCustom": template is not None,
                "placeholders": list(allowed_placeholders(kind)),
            }
        )
    return {"templates": rows}
