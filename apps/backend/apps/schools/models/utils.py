import uuid
from pathlib import Path

from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.utils.text import slugify

SCHOOL_JOIN_CODE_LENGTH = 10


class PrivateFileSystemStorage(FileSystemStorage):
    """A store with no public address at all.

    Refusing ``url()`` is the point: ``base_url=None`` falls back to ``MEDIA_URL`` and keeps handing out a path anybody can download, so reaching for it here raises instead.
    """

    def url(self, name):
        raise ValueError(
            "Skan dokumentu kursanta nie ma publicznego adresu. Użyj widoku "
            "pobierania, który sprawdza uprawnienie "
            "(SchoolCourseDocumentAttachmentDetailView)."
        )


def private_document_storage():
    """Storage for files that may only leave through a permission check.

    Outside ``MEDIA_ROOT`` so no static handler can serve them by path, and a callable so migrations record the reference rather than a storage bound to one path.
    """

    return PrivateFileSystemStorage(location=settings.PRIVATE_MEDIA_ROOT)


def generate_school_join_code():
    return uuid.uuid4().hex[:SCHOOL_JOIN_CODE_LENGTH].upper()


def course_document_attachment_upload_path(instance, filename):
    suffix = Path(filename).suffix.lower()
    return f"course-documents/{instance.document.uuid}/{uuid.uuid4().hex}{suffix}"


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
