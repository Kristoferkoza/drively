"""The bulk document export carries its own budget (p50 763 ms against 148 ms for the student
list). Tests lower it to 1/min through ``throttle_rate``, which also stops the throttle clock,
because DRF reads ``THROTTLE_RATES`` at import time.
"""

import pytest
from django.core.cache import cache

from apps.schools.permissions import MANAGER_WORK_PERMISSIONS
from tests.helpers.api import authenticated_client
from tests.helpers.schools import create_membership, create_school, create_user
from tests.helpers.throttling import throttle_rate

pytestmark = pytest.mark.django_db

_low_rate = throttle_rate("document_bulk_export")


def _office(school, email):
    return create_membership(create_user(email), school, MANAGER_WORK_PERMISSIONS)


def _url(school):
    return f"/api/v1/schools/memberships/{school.uuid}/documents/bulk-export/"


@_low_rate
def test_bulk_document_export_is_rate_limited():
    cache.clear()
    school = create_school("OSK Eksport Limit")
    client = authenticated_client(_office(school, "bulk-export-office@example.com").user)
    url = _url(school)

    first = client.get(url)
    second = client.get(url)

    assert first.status_code == 200
    assert second.status_code == 429
    # Without Retry-After the panel has nothing to show but "unexpected error".
    assert "Retry-After" in second.headers


@_low_rate
def test_bulk_document_export_throttle_is_isolated_per_user():
    """One office member exhausting the budget must not stop a colleague."""
    cache.clear()
    school = create_school("OSK Eksport Limit Dwoje")
    busy = _office(school, "bulk-export-busy@example.com")
    other = _office(school, "bulk-export-other@example.com")
    url = _url(school)

    busy_client = authenticated_client(busy.user)
    assert busy_client.get(url).status_code == 200
    assert busy_client.get(url).status_code == 429

    assert authenticated_client(other.user).get(url).status_code == 200


@_low_rate
def test_bulk_document_export_keeps_the_global_burst_ceiling():
    """`throttle_classes` replaces the defaults, so the global class is listed too; asserted on
    the view, since reaching the global ceiling would need a second lowered rate.
    """
    from apps.common.throttling import AtomicUserRateThrottle, UserScopedRateThrottle
    from apps.schools.api.document_bulk_export import SchoolDocumentBulkExportView

    assert UserScopedRateThrottle in SchoolDocumentBulkExportView.throttle_classes
    assert AtomicUserRateThrottle in SchoolDocumentBulkExportView.throttle_classes


@throttle_rate("document_bulk_download")
def test_the_download_has_a_budget_of_its_own():
    """Spending the download budget leaves the preview answering, and back."""
    cache.clear()
    school = create_school("OSK Pobranie Limit")
    client = authenticated_client(_office(school, "bulk-download-office@example.com").user)
    download = f"{_url(school)}download/"

    assert client.get(download).status_code == 200
    second = client.get(download)
    assert second.status_code == 429
    assert "Retry-After" in second.headers
    assert client.get(_url(school)).status_code == 200


def test_the_download_keeps_the_global_burst_ceiling():
    from apps.common.throttling import AtomicUserRateThrottle, UserScopedRateThrottle
    from apps.schools.api.document_bulk_export import SchoolDocumentBulkDownloadView

    assert UserScopedRateThrottle in SchoolDocumentBulkDownloadView.throttle_classes
    assert AtomicUserRateThrottle in SchoolDocumentBulkDownloadView.throttle_classes
    assert SchoolDocumentBulkDownloadView.throttle_scope == "document_bulk_download"
