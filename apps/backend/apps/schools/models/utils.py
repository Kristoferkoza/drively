import uuid
from pathlib import Path

from django.core.files.storage import FileSystemStorage
from django.utils.text import slugify

SCHOOL_JOIN_CODE_LENGTH = 10


# Nothing stores a file through these any more: the learner's document scans they
# served are gone. Migrations 0015 and 0098 still name them on a historical
# FileField, and Django calls a storage callable while rebuilding that field, so
# they stay importable until the migration history is squashed.
def private_document_storage():
    return FileSystemStorage()


def course_document_attachment_upload_path(instance, filename):
    return f"course-documents/{uuid.uuid4().hex}{Path(filename).suffix.lower()}"


def generate_school_join_code():
    return uuid.uuid4().hex[:SCHOOL_JOIN_CODE_LENGTH].upper()


# Keep migration serialization paths stable after splitting ``apps.schools.models``
# from a single module into a package.
generate_school_join_code.__module__ = "apps.schools.models"
course_document_attachment_upload_path.__module__ = "apps.schools.models"
private_document_storage.__module__ = "apps.schools.models"

# django.utils.text.slugify drops "L with stroke" (the letter has no NFKD
# decomposition and disappears during the ASCII conversion), so we map it manually.
POLISH_SLUG_TRANSLATION = str.maketrans({"Ł": "L", "ł": "l"})

DEFAULT_SCHOOL_SLUG = "szkola-jazdy"


def polish_slugify(value: str) -> str:
    return slugify(value.translate(POLISH_SLUG_TRANSLATION))


def generate_unique_school_slug(model_cls, name: str, *, exclude_pk=None) -> str:
    base = polish_slugify(name) or DEFAULT_SCHOOL_SLUG
    queryset = model_cls.objects.all()
    if exclude_pk is not None:
        queryset = queryset.exclude(pk=exclude_pk)

    candidate = base
    suffix = 2
    while queryset.filter(slug=candidate).exists():
        candidate = f"{base}-{suffix}"
        suffix += 1
    return candidate
