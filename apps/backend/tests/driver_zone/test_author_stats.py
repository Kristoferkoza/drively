"""`attach_author_published_materials_count` batches the author's published-materials count
into at most two queries per page, one per author-identity shape.
"""

import pytest
from django.db import connection
from django.test.utils import CaptureQueriesContext

from apps.driver_zone.choices import DriverZonePostKind, DriverZonePostStatus
from apps.driver_zone.selectors.posts import attach_author_published_materials_count
from tests.driver_zone.helpers import (
    authenticated_client,
    create_moderator,
    create_post,
    create_user,
)

pytestmark = pytest.mark.django_db


def test_counts_by_author_id_when_the_post_has_an_account():
    author = create_user("author-counted@example.com")
    first = create_post(author=author, author_name="", organization_name="")
    second = create_post(author=author, author_name="", organization_name="")
    other_author = create_user("author-other@example.com")
    create_post(author=other_author, author_name="", organization_name="")

    attach_author_published_materials_count([first, second])

    assert first.author_published_materials_count == 2
    assert second.author_published_materials_count == 2


def test_counts_guest_authors_by_name_and_organization_pair():
    first = create_post(author_name="Ola Gość", organization_name="OSK Wolność")
    second = create_post(author_name="Ola Gość", organization_name="OSK Wolność")
    # Same name, different organisation: a different guest identity.
    create_post(author_name="Ola Gość", organization_name="Inna Szkoła")

    attach_author_published_materials_count([first, second])

    assert first.author_published_materials_count == 2
    assert second.author_published_materials_count == 2


def test_only_counts_published_educational_materials():
    author = create_user("author-drafts@example.com")
    published = create_post(author=author, author_name="", organization_name="")
    create_post(
        author=author,
        author_name="",
        organization_name="",
        status=DriverZonePostStatus.PENDING,
    )
    create_post(
        author=author,
        author_name="",
        organization_name="",
        kind=DriverZonePostKind.LEGAL_UPDATE,
    )

    attach_author_published_materials_count([published])

    assert published.author_published_materials_count == 1


def test_a_non_material_post_is_left_at_zero_without_querying():
    legal_update = create_post(kind=DriverZonePostKind.LEGAL_UPDATE)

    with CaptureQueriesContext(connection) as captured:
        attach_author_published_materials_count([legal_update])

    assert len(captured.captured_queries) == 0
    assert getattr(legal_update, "author_published_materials_count", 0) == 0


def test_a_page_of_materials_costs_at_most_two_queries_not_one_per_row():
    accounted = create_user("author-batch@example.com")
    posts = [create_post(author=accounted, author_name="", organization_name="") for _ in range(3)]
    posts += [
        create_post(author_name="Gość Wsadowy", organization_name="OSK Wsadowa") for _ in range(3)
    ]

    with CaptureQueriesContext(connection) as captured:
        attach_author_published_materials_count(posts)

    assert len(captured.captured_queries) == 2
    assert all(post.author_published_materials_count == 3 for post in posts)


def test_material_list_does_not_query_per_row_for_the_author_count():
    """The card's own evidence: query count grew with the page size,
    driven entirely by this one field."""
    for index in range(3):
        create_post(
            title=f"Materiał {index}",
            author_name=f"Autor {index}",
            organization_name=f"OSK {index}",
        )
    client = authenticated_client()

    with CaptureQueriesContext(connection) as first:
        response = client.get(
            "/api/v1/driver-zone/posts/",
            {"kind": DriverZonePostKind.EDUCATIONAL_MATERIAL, "limit": 3},
        )
    assert response.status_code == 200
    assert response.data["totalCount"] == 3

    for index in range(3, 6):
        create_post(
            title=f"Materiał {index}",
            author_name=f"Autor {index}",
            organization_name=f"OSK {index}",
        )

    with CaptureQueriesContext(connection) as second:
        response = client.get(
            "/api/v1/driver-zone/posts/",
            {"kind": DriverZonePostKind.EDUCATIONAL_MATERIAL, "limit": 6},
        )
    assert response.status_code == 200
    assert response.data["totalCount"] == 6

    assert len(second.captured_queries) <= len(first.captured_queries), (
        f"lista materiałów wzięła {len(first.captured_queries)} zapytań na 3 wiersze i "
        f"{len(second.captured_queries)} na 6. Rosnąca liczba to N+1 w liczniku dorobku autora."
    )


def test_list_and_detail_give_a_guest_author_the_same_count():
    # An account's post signed with the guest's name pair is not the guest's.
    namesake = create_user("author-namesake@example.com")
    create_post(author=namesake, author_name="Ola Gość", organization_name="OSK Wolność")
    post = create_post(author_name="Ola Gość", organization_name="OSK Wolność")
    client = authenticated_client()

    listed = client.get(
        "/api/v1/driver-zone/posts/",
        {"kind": DriverZonePostKind.EDUCATIONAL_MATERIAL},
    )
    detail = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    listed_count = next(
        item["authorPublishedMaterialsCount"]
        for item in listed.data["items"]
        if item["uuid"] == str(post.uuid)
    )
    assert listed_count == detail.data["authorPublishedMaterialsCount"] == 1


def test_the_moderation_queue_and_a_revision_give_the_same_count():
    author = create_user("author-revised@example.com")
    create_post(author=author, author_name="", organization_name="")
    pending = create_post(
        author=author,
        author_name="",
        organization_name="",
        status=DriverZonePostStatus.PENDING,
        published_at=None,
    )
    staff = authenticated_client(create_moderator("author-count-moderator@example.com"))

    queue = staff.get("/api/v1/driver-zone/moderation/submissions/")
    revision = staff.patch(
        f"/api/v1/driver-zone/moderation/submissions/{pending.uuid}/revise/",
        {"title": "Poprawiony tytuł materiału"},
        format="json",
    )

    queued_count = next(
        item["authorPublishedMaterialsCount"]
        for item in queue.data["items"]
        if item["uuid"] == str(pending.uuid)
    )
    assert revision.status_code == 200
    assert queued_count == revision.data["authorPublishedMaterialsCount"] == 1
