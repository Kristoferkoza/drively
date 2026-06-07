from datetime import timedelta

import pytest
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient

from apps.driver_zone.choices import (
    DriverZoneJobOfferType,
    DriverZoneJobWorkMode,
    DriverZonePostKind,
    DriverZonePostStatus,
)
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
        job_offer_type=DriverZoneJobOfferType.DELIVERY_DRIVER,
        job_work_mode=DriverZoneJobWorkMode.LOCAL,
        tags=[job_tag],
    )
    create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Kierowca C+E w transporcie międzynarodowym",
        city="Poznań",
        license_category="C+E",
        job_offer_type=DriverZoneJobOfferType.DRIVER_CATEGORY_CE,
        job_work_mode=DriverZoneJobWorkMode.INTERNATIONAL,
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
            "jobOfferType": DriverZoneJobOfferType.DELIVERY_DRIVER,
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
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
        job_offer_type=DriverZoneJobOfferType.DRIVER_CATEGORY_C,
        job_work_mode=DriverZoneJobWorkMode.NATIONAL,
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
        "jobOfferTypes": [
            {"value": "DRIVER_CATEGORY_C", "label": "Kierowca kat. C"}
        ],
        "jobWorkModes": [{"value": "NATIONAL", "label": "Krajowa"}],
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


def test_driver_zone_post_list_hides_expired_job_offers():
    active_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Aktywna oferta pracy dla kierowcy kat. B",
        expires_at=timezone.now() + timedelta(days=3),
    )
    expired_post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        title="Wygasła oferta pracy dla kierowcy kat. B",
        expires_at=timezone.now() - timedelta(days=1),
    )
    client = authenticated_client()

    response = client.get(
        "/api/v1/driver-zone/posts/",
        {"kind": DriverZonePostKind.JOB_OFFER},
    )

    assert response.status_code == 200
    assert response.data["totalCount"] == 1
    assert response.data["items"][0]["uuid"] == str(active_post.uuid)
    assert response.data["items"][0]["expiresAt"] is not None
    assert expired_post.title not in {item["title"] for item in response.data["items"]}


def test_driver_zone_post_detail_hides_expired_job_offer():
    post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        expires_at=timezone.now() - timedelta(days=1),
    )
    client = authenticated_client()

    response = client.get(f"/api/v1/driver-zone/posts/{post.uuid}/")

    assert response.status_code == 404


def test_job_offer_publish_sets_default_expiration_date():
    post = create_post(
        kind=DriverZonePostKind.JOB_OFFER,
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        expires_at=None,
    )
    published_at = timezone.now()

    post.publish(published_at=published_at)

    assert post.status == DriverZonePostStatus.PUBLISHED
    assert post.published_at == published_at
    assert post.expires_at == published_at + timedelta(days=30)


def test_user_can_submit_job_offer_for_moderation():
    tag = create_tag(slug="kurier", label="Kurier")
    user = create_user(email="job-author@example.com")
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/driver-zone/job-offer-submissions/",
        {
            "title": "Kierowca kat. B do dostaw weekendowych",
            "excerpt": (
                "Oferta dla kierowców z kategorią B, którzy chcą pracować "
                "przy dostawach miejskich w weekendy."
            ),
            "content": (
                "Firma szuka kierowcy do lokalnych dostaw miejskich. Wymagane "
                "jest czynne prawo jazdy kat. B, punktualność, kultura osobista "
                "oraz gotowość do pracy w soboty i niedziele."
            ),
            "organizationName": "Weekend Delivery Demo",
            "externalUrl": "https://example.com/praca/weekend-delivery",
            "contactEmail": "jobs@example.com",
            "city": "Warszawa",
            "licenseCategory": "B",
            "jobOfferType": DriverZoneJobOfferType.COURIER,
            "jobRequirements": (
                "Czynne prawo jazdy kat. B, punktualność i gotowość do pracy "
                "w weekendy przy lokalnych dostawach."
            ),
            "jobResponsibilities": (
                "Realizacja dostaw miejskich, kontakt z klientami oraz dbanie "
                "o samochód służbowy po zakończeniu zmiany."
            ),
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobWorkSystem": "Weekendy, zmiany poranne albo popołudniowe",
            "jobSalary": "Nie podano",
            "tags": [tag.slug],
        },
        format="json",
    )

    assert response.status_code == 201
    post = DriverZonePost.objects.get(uuid=response.data["uuid"])
    assert post.kind == DriverZonePostKind.JOB_OFFER
    assert post.status == DriverZonePostStatus.PENDING
    assert post.author == user
    assert post.organization_name == "Weekend Delivery Demo"
    assert post.external_url == "https://example.com/praca/weekend-delivery"
    assert post.contact_email == "jobs@example.com"
    assert post.job_offer_type == DriverZoneJobOfferType.COURIER
    assert post.job_requirements.startswith("Czynne prawo jazdy kat. B")
    assert post.job_responsibilities.startswith("Realizacja dostaw miejskich")
    assert post.job_work_mode == DriverZoneJobWorkMode.LOCAL
    assert post.job_work_system == "Weekendy, zmiany poranne albo popołudniowe"
    assert post.job_salary == "Nie podano"
    assert response.data["jobOfferType"] == DriverZoneJobOfferType.COURIER
    assert response.data["jobOfferTypeLabel"] == "Kurier"
    assert response.data["jobWorkMode"] == DriverZoneJobWorkMode.LOCAL
    assert response.data["jobWorkModeLabel"] == "Lokalna"
    assert response.data["jobSalary"] == "Nie podano"
    assert response.data["contactEmail"] == "jobs@example.com"
    assert post.published_at is None
    assert post.expires_at is None
    assert post.tags.get() == tag
    assert response.data["expiresAt"] is None


def test_job_offer_submission_is_rate_limited_per_author():
    user = create_user(email="limited-job-author@example.com")
    create_post(
        author=user,
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        created_at=timezone.now(),
    )
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/driver-zone/job-offer-submissions/",
        {
            "title": "Kierowca kat. B do przewozów lokalnych",
            "excerpt": (
                "Oferta dla kierowcy z kategorią B w przewozach lokalnych "
                "na terenie miasta."
            ),
            "content": (
                "Firma szuka kierowcy z kategorią B do codziennych przewozów "
                "lokalnych. Wymagane są punktualność, aktualne dokumenty "
                "oraz bezpieczny styl jazdy."
            ),
            "organizationName": "Local Transport Demo",
            "externalUrl": "https://example.com/praca/local-transport",
            "city": "Poznań",
            "licenseCategory": "B",
            "jobOfferType": DriverZoneJobOfferType.COURIER,
            "jobRequirements": (
                "Prawo jazdy kat. B, punktualność i aktualne dokumenty "
                "potrzebne do bezpiecznej pracy lokalnej."
            ),
            "jobResponsibilities": (
                "Codzienne przewozy lokalne, kontakt z klientem i rozliczanie "
                "zleceń po zakończonej trasie."
            ),
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobWorkSystem": "Codziennie w domu, zmiany dzienne",
            "jobSalary": "6 000-7 500 PLN brutto / mies.",
        },
        format="json",
    )

    assert response.status_code == 400
    assert DriverZonePost.objects.filter(
        author=user,
        title="Kierowca kat. B do przewozów lokalnych",
    ).count() == 0


def test_job_offer_submission_requires_recruitment_contact():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/job-offer-submissions/",
        {
            "title": "Kierowca kat. B do przewozów miejskich",
            "excerpt": (
                "Oferta dla kierowcy z kategorią B, który chce pracować przy "
                "lokalnych przewozach miejskich."
            ),
            "content": (
                "Firma szuka kierowcy z kategorią B do przewozów miejskich. "
                "Oferta opisuje konkretne warunki, wymagania oraz system pracy."
            ),
            "organizationName": "Contact Missing Demo",
            "city": "Warszawa",
            "licenseCategory": "B",
            "jobOfferType": DriverZoneJobOfferType.COURIER,
            "jobRequirements": (
                "Prawo jazdy kat. B, punktualność i aktualne dokumenty potrzebne "
                "do legalnej pracy jako kierowca."
            ),
            "jobResponsibilities": (
                "Realizacja przewozów miejskich, kontakt z klientami i dbanie "
                "o pojazd po każdej zmianie."
            ),
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobWorkSystem": "Zmiany dzienne od poniedziałku do piątku",
            "jobSalary": "Nie podano",
        },
        format="json",
    )

    assert response.status_code == 400
    assert (
        DriverZonePost.objects.filter(
            title="Kierowca kat. B do przewozów miejskich"
        ).count()
        == 0
    )
