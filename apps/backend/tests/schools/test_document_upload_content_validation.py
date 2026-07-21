"""SEC-02 slice 1: document uploads are validated by their real content, not
just the client-controlled extension and MIME header.

The magic-byte check blocks a file whose bytes are not one of the allowed
formats (PDF/JPG/PNG/WEBP) even when the name ends in ``.pdf`` and the browser
sends ``content_type: application/pdf`` — the classic content-type spoof.
"""

import pytest
from django.core.files.uploadedfile import SimpleUploadedFile

from apps.schools.serializers.documents.write import (
    CourseDocumentUploadSerializer,
    detect_document_content_type,
)

_PDF = b"%PDF-1.7\n%\xe2\xe3\xcf\xd3\n1 0 obj"
_JPEG = b"\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01"
_PNG = b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR"
_WEBP = b"RIFF\x24\x00\x00\x00WEBPVP8 "


@pytest.mark.parametrize(
    "header,expected",
    [
        (_PDF, "application/pdf"),
        (_JPEG, "image/jpeg"),
        (_PNG, "image/png"),
        (_WEBP, "image/webp"),
        (b"MZ\x90\x00", None),  # Windows executable
        (b"#!/bin/sh\n", None),  # shell script
        (b"", None),
        (b"RIFF\x00\x00\x00\x00AVI ", None),  # RIFF but not WEBP
    ],
)
def test_detect_document_content_type(header, expected):
    assert detect_document_content_type(header) == expected


def _upload(content, *, name="dokument.pdf", content_type="application/pdf"):
    file = SimpleUploadedFile(name, content, content_type=content_type)
    return CourseDocumentUploadSerializer(data={"file": file})


def test_upload_rejects_content_type_spoof():
    # Valid name + valid MIME header, but the bytes are plain text — rejected.
    serializer = _upload(b"To nie jest plik PDF, tylko zwykly tekst.")

    assert not serializer.is_valid()
    assert "file" in serializer.errors


def test_upload_rejects_executable_disguised_as_pdf():
    serializer = _upload(b"MZ\x90\x00\x03\x00\x00\x00 fake exe payload")

    assert not serializer.is_valid()
    assert "file" in serializer.errors


def test_upload_accepts_real_pdf():
    serializer = _upload(_PDF + b"\n" + b"0" * 100)

    assert serializer.is_valid(), serializer.errors


def test_upload_accepts_real_png():
    serializer = _upload(_PNG + b"\x00" * 100, name="skan.png", content_type="image/png")

    assert serializer.is_valid(), serializer.errors


def test_upload_leaves_file_pointer_at_start_for_save():
    """The magic-byte read must rewind so the stored file is not truncated."""
    serializer = _upload(_PDF + b"body")
    assert serializer.is_valid(), serializer.errors
    assert serializer.validated_data["file"].read().startswith(b"%PDF-")
