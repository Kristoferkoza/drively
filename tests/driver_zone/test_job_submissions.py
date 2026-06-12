from datetime import timedelta

import pytest
from django.utils import timezone

from apps.driver_zone.choices import (
    DriverZoneEmployerVerificationStatus,
    DriverZoneJobContractType,
    DriverZoneJobExperienceLevel,
    DriverZoneJobOfferType,
    DriverZoneJobWorkMode,
    DriverZonePostKind,
    DriverZonePostStatus,
    DriverZoneSubmissionRejectionReason,
)
from apps.driver_zone.constants import DRIVER_ZONE_SUBMISSION_LIMITS
from apps.driver_zone.models import DriverZonePost
from tests.driver_zone.helpers import (
    authenticated_client,
    create_post,
    create_tag,
    create_user,
)

pytestmark = pytest.mark.django_db

NEW_AUTHOR_JOB_LIMITS = DRIVER_ZONE_SUBMISSION_LIMITS["NEW_AUTHOR"][
    DriverZonePostKind.JOB_OFFER.value
]


def test_user_can_submit_job_offer_for_moderation():
    tag = create_tag(slug="kurier", label="Kurier")
    user = create_user(email="job-author@example.com")
    client = authenticated_client(user)
    application_deadline = (timezone.now() + timedelta(days=7)).date()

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
            "employerDescription": "Firma demonstracyjna obsługująca weekendowe dostawy miejskie.",
            "employerWebsiteUrl": "https://example.com/weekend-delivery",
            "externalUrl": "https://example.com/praca/weekend-delivery",
            "contactEmail": "jobs@example.com",
            "city": "Warszawa",
            "licenseCategory": "B",
            "jobOfferType": DriverZoneJobOfferType.COURIER,
            "jobContractType": DriverZoneJobContractType.MANDATE_CONTRACT,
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
            "jobSalaryMin": None,
            "jobSalaryMax": None,
            "jobBenefits": "Elastyczny grafik, wdrożenie i samochód służbowy na zmianie.",
            "jobApplicationDeadline": application_deadline.isoformat(),
            "isRemoteRecruitment": True,
            "jobExperienceLevel": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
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
    assert post.employer_verification_status == DriverZoneEmployerVerificationStatus.UNVERIFIED
    assert post.employer_description == "Firma demonstracyjna obsługująca weekendowe dostawy miejskie."
    assert post.employer_website_url == "https://example.com/weekend-delivery"
    assert post.external_url == "https://example.com/praca/weekend-delivery"
    assert post.contact_email == "jobs@example.com"
    assert post.job_offer_type == DriverZoneJobOfferType.COURIER
    assert post.job_contract_type == DriverZoneJobContractType.MANDATE_CONTRACT
    assert post.job_requirements.startswith("Czynne prawo jazdy kat. B")
    assert post.job_responsibilities.startswith("Realizacja dostaw miejskich")
    assert post.job_work_mode == DriverZoneJobWorkMode.LOCAL
    assert post.job_work_system == "Weekendy, zmiany poranne albo popołudniowe"
    assert post.job_salary == "Nie podano"
    assert post.job_salary_min is None
    assert post.job_salary_max is None
    assert post.job_benefits == "Elastyczny grafik, wdrożenie i samochód służbowy na zmianie."
    assert post.job_application_deadline == application_deadline
    assert post.is_remote_recruitment is True
    assert post.job_experience_level == DriverZoneJobExperienceLevel.NO_EXPERIENCE
    assert response.data["employerVerificationStatus"] == DriverZoneEmployerVerificationStatus.UNVERIFIED
    assert response.data["employerVerificationStatusLabel"] == "Niezweryfikowana"
    assert response.data["employerDescription"] == "Firma demonstracyjna obsługująca weekendowe dostawy miejskie."
    assert response.data["employerWebsiteUrl"] == "https://example.com/weekend-delivery"
    assert response.data["jobOfferType"] == DriverZoneJobOfferType.COURIER
    assert response.data["jobOfferTypeLabel"] == "Kurier"
    assert response.data["jobContractType"] == DriverZoneJobContractType.MANDATE_CONTRACT
    assert response.data["jobContractTypeLabel"] == "Umowa zlecenie"
    assert response.data["jobWorkMode"] == DriverZoneJobWorkMode.LOCAL
    assert response.data["jobWorkModeLabel"] == "Lokalna"
    assert response.data["jobSalary"] == "Nie podano"
    assert response.data["jobSalaryMin"] is None
    assert response.data["jobSalaryMax"] is None
    assert response.data["jobBenefits"] == "Elastyczny grafik, wdrożenie i samochód służbowy na zmianie."
    assert response.data["jobApplicationDeadline"] == application_deadline.isoformat()
    assert response.data["isRemoteRecruitment"] is True
    assert response.data["jobExperienceLevel"] == DriverZoneJobExperienceLevel.NO_EXPERIENCE
    assert response.data["jobExperienceLevelLabel"] == "Bez doświadczenia"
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
            "jobContractType": DriverZoneJobContractType.MANDATE_CONTRACT,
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
            "jobSalaryMin": 6000,
            "jobSalaryMax": 7500,
            "jobExperienceLevel": DriverZoneJobExperienceLevel.EXPERIENCE_WELCOME,
        },
        format="json",
    )

    assert response.status_code == 400
    assert DriverZonePost.objects.filter(
        author=user,
        title="Kierowca kat. B do przewozów lokalnych",
    ).count() == 0


def _set_created_at(posts, created_at):
    DriverZonePost.objects.filter(id__in=[post.id for post in posts]).update(
        created_at=created_at,
    )


def test_job_offer_submission_rejects_daily_volume_limit():
    user = create_user(email="daily-limited-job-author@example.com")
    existing_posts = [
        create_post(
            author=user,
            kind=DriverZonePostKind.JOB_OFFER,
            status=DriverZonePostStatus.PENDING,
            published_at=None,
            title=f"Dzienne zgłoszenie {index}",
        )
        for index in range(NEW_AUTHOR_JOB_LIMITS["daily"])
    ]
    _set_created_at(existing_posts, timezone.now() - timedelta(hours=1))
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/driver-zone/job-offer-submissions/",
        {
            "title": "Kierowca kat. B ponad limit dzienny",
            "excerpt": "Oferta przekraczająca dzienny limit zgłoszeń ofert pracy.",
            "content": (
                "Firma szuka kierowcy, ale autor przekroczył dzienny limit "
                "zgłoszeń ofert pracy w Strefie kierowcy."
            ),
            "organizationName": "Daily Limit Demo",
            "contactEmail": "jobs@example.com",
            "city": "Warszawa",
            "licenseCategory": "B",
            "jobOfferType": DriverZoneJobOfferType.COURIER,
            "jobContractType": DriverZoneJobContractType.MANDATE_CONTRACT,
            "jobRequirements": "Prawo jazdy kat. B i punktualność.",
            "jobResponsibilities": "Realizacja dostaw miejskich.",
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobWorkSystem": "Zmiany dzienne",
            "jobSalary": "Nie podano",
            "jobExperienceLevel": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "dzienny limit" in response.data["nonFieldErrors"][0]
    assert not DriverZonePost.objects.filter(
        title="Kierowca kat. B ponad limit dzienny",
    ).exists()


def test_job_offer_submission_rejects_monthly_volume_limit():
    user = create_user(email="monthly-limited-job-author@example.com")
    existing_posts = [
        create_post(
            author=user,
            kind=DriverZonePostKind.JOB_OFFER,
            status=DriverZonePostStatus.REJECTED,
            published_at=None,
            title=f"Miesięczne zgłoszenie {index}",
        )
        for index in range(NEW_AUTHOR_JOB_LIMITS["monthly"])
    ]
    _set_created_at(existing_posts, timezone.now() - timedelta(days=2))
    client = authenticated_client(user)

    response = client.post(
        "/api/v1/driver-zone/job-offer-submissions/",
        {
            "title": "Kierowca kat. B ponad limit miesięczny",
            "excerpt": "Oferta przekraczająca miesięczny limit zgłoszeń ofert pracy.",
            "content": (
                "Firma szuka kierowcy, ale autor przekroczył miesięczny limit "
                "zgłoszeń ofert pracy w Strefie kierowcy."
            ),
            "organizationName": "Monthly Limit Demo",
            "contactEmail": "jobs@example.com",
            "city": "Kraków",
            "licenseCategory": "B",
            "jobOfferType": DriverZoneJobOfferType.DELIVERY_DRIVER,
            "jobContractType": DriverZoneJobContractType.EMPLOYMENT_CONTRACT,
            "jobRequirements": "Prawo jazdy kat. B i punktualność.",
            "jobResponsibilities": "Realizacja dostaw lokalnych.",
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobWorkSystem": "Zmiany dzienne",
            "jobSalary": "Nie podano",
            "jobExperienceLevel": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "miesięczny limit" in response.data["nonFieldErrors"][0]
    assert not DriverZonePost.objects.filter(
        title="Kierowca kat. B ponad limit miesięczny",
    ).exists()

def test_job_offer_submission_rejects_invalid_salary_range():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/job-offer-submissions/",
        {
            "title": "Kierowca kat. B do stałych dostaw",
            "excerpt": (
                "Oferta dla kierowcy z kategorią B przy stałych dostawach "
                "miejskich i jasnych warunkach wynagrodzenia."
            ),
            "content": (
                "Firma szuka kierowcy z kategorią B do stałych dostaw miejskich. "
                "Oferta zawiera wymagania, obowiązki oraz system pracy potrzebny "
                "do oceny ogłoszenia przed publikacją."
            ),
            "organizationName": "Invalid Salary Demo",
            "contactEmail": "jobs@example.com",
            "city": "Warszawa",
            "licenseCategory": "B",
            "jobOfferType": DriverZoneJobOfferType.DELIVERY_DRIVER,
            "jobContractType": DriverZoneJobContractType.EMPLOYMENT_CONTRACT,
            "jobRequirements": (
                "Prawo jazdy kat. B, punktualność i odpowiedzialność przy "
                "realizacji stałych dostaw miejskich."
            ),
            "jobResponsibilities": (
                "Realizacja dostaw, kontakt z klientami oraz dbanie o pojazd "
                "służbowy po zakończeniu zmiany."
            ),
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobWorkSystem": "Zmiany dzienne od poniedziałku do piątku",
            "jobSalary": "9 000-8 000 PLN brutto / mies.",
            "jobSalaryMin": 9000,
            "jobSalaryMax": 8000,
            "jobExperienceLevel": DriverZoneJobExperienceLevel.EXPERIENCE_WELCOME,
        },
        format="json",
    )

    assert response.status_code == 400
    assert (
        DriverZonePost.objects.filter(
            title="Kierowca kat. B do stałych dostaw"
        ).count()
        == 0
    )


def test_job_offer_submission_rejects_past_application_deadline():
    client = authenticated_client()
    past_deadline = (timezone.now() - timedelta(days=1)).date()

    response = client.post(
        "/api/v1/driver-zone/job-offer-submissions/",
        {
            "title": "Kierowca kat. B z zakończoną rekrutacją",
            "excerpt": (
                "Oferta dla kierowcy z kategorią B, która nie powinna przejść "
                "moderacji z terminem aplikowania z przeszłości."
            ),
            "content": (
                "Firma szuka kierowcy z kategorią B do pracy lokalnej, ale "
                "zgłoszenie zawiera nieaktualny termin aplikowania i powinno "
                "zostać odrzucone przez walidację formularza."
            ),
            "organizationName": "Past Deadline Demo",
            "contactEmail": "jobs@example.com",
            "city": "Warszawa",
            "licenseCategory": "B",
            "jobOfferType": DriverZoneJobOfferType.COURIER,
            "jobContractType": DriverZoneJobContractType.MANDATE_CONTRACT,
            "jobRequirements": (
                "Prawo jazdy kat. B, punktualność i gotowość do pracy "
                "przy lokalnych dostawach miejskich."
            ),
            "jobResponsibilities": (
                "Realizacja przewozów miejskich, kontakt z klientami i dbanie "
                "o pojazd po każdej zmianie."
            ),
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobWorkSystem": "Zmiany dzienne od poniedziałku do piątku",
            "jobSalary": "Nie podano",
            "jobApplicationDeadline": past_deadline.isoformat(),
            "jobExperienceLevel": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "jobApplicationDeadline" in response.data
    assert (
        DriverZonePost.objects.filter(
            title="Kierowca kat. B z zakończoną rekrutacją"
        ).count()
        == 0
    )


def test_job_offer_submission_rejects_shortened_application_links():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/job-offer-submissions/",
        {
            "title": "Kierowca kat. B do dostaw miejskich",
            "excerpt": "Oferta dla kierowców szukających lokalnej pracy w dostawach miejskich.",
            "content": "Firma szuka kierowcy do lokalnych dostaw miejskich z jasnym grafikiem i wdrożeniem stanowiskowym dla nowych osób.",
            "organizationName": "Demo Delivery",
            "externalUrl": "https://tinyurl.com/rekrutacja-demo",
            "city": "Warszawa",
            "licenseCategory": "B",
            "jobOfferType": DriverZoneJobOfferType.COURIER,
            "jobContractType": DriverZoneJobContractType.EMPLOYMENT_CONTRACT,
            "jobRequirements": "Prawo jazdy kat. B, punktualność i kultura osobista.",
            "jobResponsibilities": "Realizacja dostaw miejskich i dbanie o samochód służbowy.",
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobWorkSystem": "Zmiany dzienne",
            "jobSalary": "Nie podano",
            "jobExperienceLevel": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "externalUrl" in response.data
    assert DriverZonePost.objects.count() == 0


def test_job_offer_submission_rejects_illegal_document_promises():
    client = authenticated_client()

    response = client.post(
        "/api/v1/driver-zone/job-offer-submissions/",
        {
            "title": "Kierowca kat. B do dostaw miejskich",
            "excerpt": "Oferta dla kierowców szukających lokalnej pracy w dostawach miejskich.",
            "content": "Firma szuka kierowcy, a w ogłoszeniu nie można obiecywać usługi typu kup prawo jazdy ani obchodzenia egzaminu.",
            "organizationName": "Demo Delivery",
            "externalUrl": "https://example.com/rekrutacja",
            "city": "Warszawa",
            "licenseCategory": "B",
            "jobOfferType": DriverZoneJobOfferType.COURIER,
            "jobContractType": DriverZoneJobContractType.EMPLOYMENT_CONTRACT,
            "jobRequirements": "Prawo jazdy kat. B, punktualność i kultura osobista.",
            "jobResponsibilities": "Realizacja dostaw miejskich i dbanie o samochód służbowy.",
            "jobWorkMode": DriverZoneJobWorkMode.LOCAL,
            "jobWorkSystem": "Zmiany dzienne",
            "jobSalary": "Nie podano",
            "jobExperienceLevel": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
        },
        format="json",
    )

    assert response.status_code == 400
    assert "content" in response.data
    assert DriverZonePost.objects.count() == 0


def test_user_can_list_own_driver_zone_submissions_with_status_details():
    user = create_user(email="my-submissions@example.com")
    other_user = create_user(email="other-submitter@example.com")
    pending_post = create_post(
        author=user,
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        title="Materiał oczekujący na moderację",
    )
    rejected_post = create_post(
        author=user,
        status=DriverZonePostStatus.REJECTED,
        published_at=None,
        title="Odrzucony materiał z powodem",
        rejection_reason=DriverZoneSubmissionRejectionReason.LOW_QUALITY,
        moderation_note="Dopisz konkretny plan ćwiczeń dla kursanta.",
    )
    changes_requested_post = create_post(
        author=user,
        status=DriverZonePostStatus.CHANGES_REQUESTED,
        published_at=None,
        title="Materiał wymagający poprawek",
        moderation_note="Dopisz konkretne ćwiczenia po obejrzeniu materiału.",
    )
    published_post = create_post(
        author=user,
        status=DriverZonePostStatus.PUBLISHED,
        title="Opublikowany materiał autora",
    )
    create_post(
        author=other_user,
        status=DriverZonePostStatus.PENDING,
        published_at=None,
        title="Cudze zgłoszenie niewidoczne dla autora",
    )
    archived_post = create_post(
        author=user,
        status=DriverZonePostStatus.ARCHIVED,
        published_at=None,
        title="Zarchiwizowane zgłoszenie",
    )
    client = authenticated_client(user)

    response = client.get("/api/v1/driver-zone/my-submissions/")

    assert response.status_code == 200
    assert response.data["totalCount"] == 4
    item_uuids = {item["uuid"] for item in response.data["items"]}
    assert item_uuids == {
        str(pending_post.uuid),
        str(rejected_post.uuid),
        str(changes_requested_post.uuid),
        str(published_post.uuid),
    }
    assert str(archived_post.uuid) not in item_uuids

    rejected_item = next(
        item for item in response.data["items"] if item["uuid"] == str(rejected_post.uuid)
    )
    assert rejected_item["status"] == DriverZonePostStatus.REJECTED
    assert rejected_item["statusLabel"] == "Odrzucony"
    assert rejected_item["rejectionReason"] == DriverZoneSubmissionRejectionReason.LOW_QUALITY
    assert rejected_item["rejectionReasonLabel"] == "Niska jakość"
    assert rejected_item["moderationNote"] == "Dopisz konkretny plan ćwiczeń dla kursanta."

    changes_requested_item = next(
        item
        for item in response.data["items"]
        if item["uuid"] == str(changes_requested_post.uuid)
    )
    assert changes_requested_item["status"] == DriverZonePostStatus.CHANGES_REQUESTED
    assert changes_requested_item["statusLabel"] == "Wymaga poprawek"
    assert changes_requested_item["moderationNote"] == (
        "Dopisz konkretne ćwiczenia po obejrzeniu materiału."
    )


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
            "jobContractType": DriverZoneJobContractType.MANDATE_CONTRACT,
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
            "jobExperienceLevel": DriverZoneJobExperienceLevel.NO_EXPERIENCE,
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
