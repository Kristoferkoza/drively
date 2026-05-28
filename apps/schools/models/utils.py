import uuid
from pathlib import Path


SCHOOL_JOIN_CODE_LENGTH = 10


def generate_school_join_code():
    return uuid.uuid4().hex[:SCHOOL_JOIN_CODE_LENGTH].upper()


def course_document_attachment_upload_path(instance, filename):
    suffix = Path(filename).suffix.lower()
    return f"course-documents/{instance.document.uuid}/{uuid.uuid4().hex}{suffix}"


# Keep migration serialization paths stable after splitting ``apps.schools.models``
# from a single module into a package.
generate_school_join_code.__module__ = "apps.schools.models"
course_document_attachment_upload_path.__module__ = "apps.schools.models"
