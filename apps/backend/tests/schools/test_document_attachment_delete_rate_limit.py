"""SEC-02, mirrored for the destructive counterpart of upload (QA-WEB-030): a
compromised or scripted account should not be able to sweep through every
attachment of every student faster than a person would notice.

Same technique as ``test_document_upload_rate_limit.py``: the production rate
(``DEFAULT_THROTTLE_RATES["document_delete"]``) is generous, so these tests
patch the resolved throttle-rate table down to 1/min to make the limit
reachable in two requests.
"""

from unittest import mock

import pytest
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.throttling import SimpleRateThrottle

from apps.schools.models import CourseDocumentAttachment
from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_user
from tests.schools.test_document_uploads import create_document_fixture

pytestmark = pytest.mark.django_db

_PDF = b"%PDF-1.4 scan"

_low_rate = mock.patch.dict(SimpleRateThrottle.THROTTLE_RATES, {"document_delete": "1/min"})
_media_root = override_settings(MEDIA_ROOT="/tmp/drively-test-doc-delete-throttle")


def _attach(document, uploaded_by, *, filename="orzeczenie.pdf"):
    return CourseDocumentAttachment.objects.create(
        document=document,
        uploaded_by=uploaded_by,
        file=SimpleUploadedFile(filename, _PDF, content_type="application/pdf"),
        original_filename=filename,
        content_type="application/pdf",
        size=len(_PDF),
    )


def _url(school, document, attachment):
    return (
        f"/api/v1/schools/memberships/{school.slug}/documents/{document.uuid}"
        f"/attachments/{attachment.uuid}/"
    )


@_media_root
@_low_rate
def test_staff_attachment_delete_is_rate_limited(settings, tmp_path):
    settings.PRIVATE_MEDIA_ROOT = tmp_path
    cache.clear()
    _student, manager, school, _enrollment, document = create_document_fixture()
    first_attachment = _attach(document, manager, filename="a.pdf")
    second_attachment = _attach(document, manager, filename="b.pdf")
    client = authenticated_client(manager)

    first = client.delete(_url(school, document, first_attachment))
    second = client.delete(_url(school, document, second_attachment))

    assert first.status_code == 200
    assert second.status_code == 429


@_media_root
@_low_rate
def test_attachment_delete_throttle_is_isolated_per_user():
    cache.clear()
    _student, manager, school, _enrollment, document = create_document_fixture()
    other = create_user("doc-delete-throttle-other-manager@example.com")
    create_membership(other, school, MANAGER_WORK_PERMISSIONS)
    first_attachment = _attach(document, manager, filename="a.pdf")
    second_attachment = _attach(document, manager, filename="b.pdf")

    first_client = authenticated_client(manager)
    first_client.delete(_url(school, document, first_attachment))
    throttled = first_client.delete(_url(school, document, second_attachment))

    other_client = authenticated_client(other)
    third_attachment = _attach(document, manager, filename="c.pdf")
    other_delete = other_client.delete(_url(school, document, third_attachment))

    assert throttled.status_code == 429
    # A different staff member of the same school has their own budget.
    assert other_delete.status_code == 200
