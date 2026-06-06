from datetime import timedelta

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.driver_zone.choices import DriverZonePostKind, DriverZonePostStatus
from apps.driver_zone.models import DriverZonePost, DriverZoneTag

pytestmark = pytest.mark.django_db


def create_user(email="driver-zone@example.com"):
    return get_user_model().objects.create_user(
        email=email,
        password="StrongPass123!",
        first_name="Jan",
        last_name="Kierowca",
    )


def create_tag(slug="egzamin", label="Egzamin"):
    return DriverZoneTag.objects.create(slug=slug, label=label)


def create_post(**overrides):
    tags = overrides.pop("tags", [])
    defaults = {
        "kind": DriverZonePostKind.EDUCATIONAL_MATERIAL,
        "status": DriverZonePostStatus.PUBLISHED,
        "title": "Jak przygotować się do pierwszej jazdy?",
        "excerpt": "Krótki poradnik dla kursanta przed pierwszą lekcją praktyczną.",
        "content": "Sprawdź dokumenty, zaplanuj trasę do szkoły i przygotuj pytania dla instruktora.",
        "author_name": "Adam Instruktor",
        "organization_name": "Instruktor niezależny",
        "license_category": "B",
        "published_at": timezone.now(),
    }
    defaults.update(overrides)
    post = DriverZonePost.objects.create(**defaults)
    if tags:
        post.tags.set(tags)
    return post


def authenticated_client(user=None):
    client = APIClient()
    client.force_authenticate(user=user or create_user())
    return client


def test_user_can_read_published_driver_zone_post_detail():
    tag = create_tag(slug="manewry", label="Manewry")
    post = create_post(tags=[tag])
    client = authenticated_client()

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 200
    assert response.data["uuid"] == str(post.uuid)
    assert response.data["title"] == post.title
    assert response.data["kind"] == DriverZonePostKind.EDUCATIONAL_MATERIAL
    assert response.data["authorName"] == "Adam Instruktor"
    assert response.data["licenseCategory"] == "B"
    assert response.data["tags"] == [{"value": "manewry", "label": "Manewry"}]


def test_driver_zone_post_detail_hides_unpublished_posts():
    post = create_post(status=DriverZonePostStatus.PENDING, published_at=None)
    client = authenticated_client()

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 404


def test_driver_zone_post_detail_hides_future_published_posts():
    post = create_post(published_at=timezone.now() + timedelta(days=1))
    client = authenticated_client()

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 404


def test_driver_zone_post_list_filters_by_search_license_category_city_and_tag():
    exam_tag = create_tag(slug="egzamin", label="Egzamin")
    job_tag = create_tag(slug="praca", label="Praca")
    matching_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kierowca kat. B do dostaw miejskich",
        city="Warszawa",
        license_category="B",
        tags=[job_tag],
    )
    create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kierowca C+E w transporcie międzynarodowym",
        city="Poznań",
        license_category="C+E",
        tags=[job_tag],
    )
    create_post(
        title="Jak przygotować się do egzaminu praktycznego",
        license_category="B",
        tags=[exam_tag],
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {
            "kind": DriverZonePostKind.JOB_OFFER,
            "search": "dostaw",
            "licenseCategory": "B",
            "city": "Warszawa",
            "tag": "praca",
        },
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(matching_post.uuid)


def test_driver_zone_post_filters_are_scoped_to_kind():
    material_tag = create_tag(slug="manewry", label="Manewry")
    job_tag = create_tag(slug="praca", label="Praca")
    create_post(tags=[material_tag], license_category="B")
    create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kierowca kat. C w firmie transportowej",
        city="Gdańsk",
        license_category="C",
        tags=[job_tag],
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/post-filters/",
        {"kind": DriverZonePostKind.JOB_OFFER},
    )

    assert response.status_code == 200
    assert response.data == {
        "licenseCategories": [{"value": "C", "label": "C"}],
        "cities": [{"value": "Gdańsk", "label": "Gdańsk"}],
        "tags": [{"value": "praca", "label": "Praca"}],
    }


def test_user_can_submit_educational_material_for_moderation():
    tag = create_tag(slug="manewry", label="Manewry")
    user = create_user(email="material-author@example.com")
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Jak ćwiczyć parkowanie równoległe po kursie?",
            "excerpt": "Praktyczny materiał dla kursantów, którzy chcą uporządkować manewry przed egzaminem.",
            "content": "Materiał pokazuje, jak przygotować stanowisko, obserwować otoczenie i ćwiczyć parkowanie równoległe bez utrwalania złych nawyków przed egzaminem praktycznym.",
            "authorName": "Adam Instruktor",
            "organizationName": "Materiały dla kursantów",
            "externalUrl": "https://example.com/parkowanie",
            "city": "Warszawa",
            "licenseCategory": "B",
            "tags": [tag.slug],
        },
        format="json",
    )

    assert response.status_code == 201
    post = DriverZonePost.objects.get(uuid=response.data["uuid"])
    assert post.kind == DriverZonePostKind.EDUCATIONAL_MATERIAL
    assert post.status == DriverZonePostStatus.PENDING
    assert post.author == user
    assert post.published_at is None
    assert post.tags.get() == tag
    assert response.data["publishedAt"] is None


def test_material_submission_is_rate_limited_per_author():
    user = create_user(email="limited-author@example.com")
    create_post(
        author=user,
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        created_at=timezone.now(),
    )
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Jak ćwiczyć obserwację na skrzyżowaniach?",
            "excerpt": "Krótki poradnik dla kursantów, którzy chcą poprawić obserwację przed egzaminem.",
            "content": "Materiał opisuje, jak ćwiczyć obserwację lusterek, martwych pól oraz pierwszeństwa na skrzyżowaniach podczas samodzielnej powtórki materiału.",
        },
        format="json",
    )

    assert response.status_code == 400
    assert DriverZonePost.objects.filter(
        author=user,
        title="Jak ćwiczyć obserwację na skrzyżowaniach?",
    ).count() == 0


def test_material_submission_requires_meaningful_content():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Abc",
            "excerpt": "Za krótko",
            "content": "Za krótko",
        },
        format="json",
    )

    assert response.status_code == 400
    assert DriverZonePost.objects.count() == 0


def test_material_submission_rejects_unknown_tags():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/educational-material-submissions/",
        {
            "title": "Jak ćwiczyć zmianę pasa ruchu?",
            "excerpt": "Poradnik dla kursantów, którzy chcą lepiej rozumieć zmianę pasa ruchu.",
            "content": "Materiał opisuje obserwację lusterek, sygnalizowanie manewru i ocenę odległości podczas zmiany pasa ruchu w ruchu miejskim.",
            "tags": ["nieistniejacy-tag"],
        },
        format="json",
    )

    assert response.status_code == 400
    assert DriverZonePost.objects.count() == 0
