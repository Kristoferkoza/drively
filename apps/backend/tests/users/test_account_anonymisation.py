from datetime import date

import pytest
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.db import connection
from django.test import override_settings
from rest_framework.test import APIClient

from apps.common.image_uploads import PROFILE_AVATAR_UPLOAD
from apps.schools.models import CourseEnrollment, SchoolReview, SchoolReviewStatus
from apps.users.models import SocialAccount, SocialAuthProvider
from apps.users.services.anonymization import ANONYMIZED_DISPLAY_NAME, anonymize_user
from tests.helpers.schools import create_school, get_category
from tests.helpers.users import create_user
from tests.users.test_social_auth import (
    configure_social_auth,
    finish_google_callback,
    get_redirect_query,
    mock_google_profile,
    start_google_flow,
)

pytestmark = pytest.mark.django_db

User = get_user_model()

PASSWORD = "StrongPass123!"


def _create_person(email: str = "odchodzi@example.com"):
    return create_user(
        email=email,
        password=PASSWORD,
        first_name="Anna",
        last_name="Kowalska",
        phone="+48 500 100 200",
        birth_date=date(1998, 4, 12),
    )


def test_deleting_an_account_frees_the_address_for_the_same_person(settings):
    """The criterion of L26-OPER-04, stated as its own test.

    Deletion used to set is_active = False, and registration refused an address
    that already existed, so leaving was a one way door. This asserts the way
    back rather than the internals: after erasure the same address registers.
    """
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    person = _create_person()

    anonymize_user(person)

    response = APIClient().post(
        "/api/v1/auth/register/",
        {
            "email": "odchodzi@example.com",
            "password": PASSWORD,
            "firstName": "Anna",
            "lastName": "Kowalska",
            "birthDate": "1998-04-12",
            "phone": "+48 500 100 200",
            "confirmData": True,
            "acceptTerms": True,
            "acceptPrivacy": True,
        },
        format="json",
    )

    assert response.status_code == 201, response.content
    # A second, separate account: the first row survives because the school's
    # documentation points at it.
    assert User.objects.filter(email__iexact="odchodzi@example.com").count() == 1
    assert User.objects.count() == 2


@pytest.mark.skipif(
    connection.vendor != "postgresql",
    reason="Row level security does not exist on the SQLite fast lane.",
)
def test_deleting_the_account_through_the_api_keeps_the_name_on_the_register():
    """QA-06. The training register reads the name off the enrollment snapshot.

    Every other test here calls the service directly, which never enters the
    restricted role, and none of them asserts the snapshot at all, so the
    suite stayed green while a real deletion under PostgreSQL updated zero
    rows: the account request proves no school and, before the fix, declared
    no user either, and the policy on the enrollment table matched nothing.
    """
    person = _create_person(email="rejestr@example.com")
    school = create_school("OSK Rejestr")
    enrollment = CourseEnrollment.objects.create(
        user=person,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    client = APIClient()
    client.force_authenticate(user=person)

    response = client.delete(
        "/api/v1/auth/account/",
        {"confirmation": "USUŃ KONTO", "currentPassword": PASSWORD},
        format="json",
    )

    assert response.status_code == 204, response.content
    enrollment.refresh_from_db()
    assert enrollment.student_name == "Anna Kowalska"
    assert enrollment.student_birth_date == date(1998, 4, 12)
    person.refresh_from_db()
    assert person.last_name == ""


def test_anonymisation_strips_the_person_and_blocks_the_password():
    person = _create_person(email="strip@example.com")

    anonymize_user(person)
    person.refresh_from_db()

    assert person.anonymized_at is not None
    assert person.is_active is False
    assert person.email == f"usuniete-{person.uuid}@konto.invalid"
    assert person.last_name == ""
    assert person.phone == ""
    assert person.birth_date is None
    # An unusable password cannot be guessed by anybody checking for a blank one.
    assert person.check_password(PASSWORD) is False
    assert person.has_usable_password() is False


def test_anonymisation_strips_the_public_review_copy_but_keeps_the_review():
    """QA-STORE-004: a review keeps its own name/avatar snapshot, made at
    creation. Deleting the account must not leave a real name and photo public
    on the school's page, but the rating and comment are not personal data on
    their own and stay, per L26-OPER-04's marker-not-erasure rule."""
    person = _create_person(email="recenzent@example.com")
    school = create_school("OSK Anonimizacja")
    review = SchoolReview.objects.create(
        school=school,
        category=get_category("B"),
        author=person,
        author_name="Anna K.",
        author_avatar_url="https://cdn.example.com/anna.jpg",
        rating=5,
        comment="Świetna szkoła, polecam.",
        status=SchoolReviewStatus.PUBLIC,
    )

    anonymize_user(person)
    review.refresh_from_db()

    assert review.author_name == ANONYMIZED_DISPLAY_NAME
    assert review.author_avatar_url == ""
    assert review.rating == 5
    assert review.comment == "Świetna szkoła, polecam."
    assert review.status == SchoolReviewStatus.PUBLIC


@override_settings(MEDIA_ROOT="/tmp/drively-test-media-anonymisation")
def test_anonymisation_deletes_the_avatar_file_not_just_the_url():
    """QA-STORE-004: clearing avatar_url only stops the app linking to the
    photo. The file stayed under a public, unauthenticated media URL that
    search engines and CDNs may already have cached, so "deleting" an account
    left the photo of the person who left still downloadable."""
    storage_path = f"{PROFILE_AVATAR_UPLOAD.folder}/anonimizacja-test.webp"
    default_storage.save(storage_path, ContentFile(b"fake-avatar-bytes"))
    person = _create_person(email="zdjecie@example.com")
    person.avatar_url = f"/media/{storage_path}"
    person.save(update_fields=["avatar_url"])
    assert default_storage.exists(storage_path)

    anonymize_user(person)

    assert not default_storage.exists(storage_path)


def test_anonymising_twice_changes_nothing():
    person = _create_person(email="dwarazy@example.com")

    anonymize_user(person)
    person.refresh_from_db()
    first_email = person.email
    first_stamp = person.anonymized_at

    anonymize_user(person)
    person.refresh_from_db()

    # Idempotent on purpose: a retried request must not rewrite the address to a
    # second unroutable value, which would make the original unrecoverable in
    # support.
    assert person.email == first_email
    assert person.anonymized_at == first_stamp


def test_anonymisation_deletes_the_linked_social_account():
    """QA-STORE-007: a SocialAccount carries the provider's own email, name
    and avatar, none of which is masked by stripping the User row. It has no
    regulatory purpose like the enrollment snapshot does, so it must be gone
    entirely, not just have its user marked inactive."""
    person = _create_person(email="polaczony@example.com")
    SocialAccount.objects.create(
        user=person,
        provider=SocialAuthProvider.GOOGLE,
        provider_user_id="google-999",
        email="polaczony@example.com",
        display_name="Anna Kowalska",
        avatar_url="https://example.com/google-avatar.png",
    )

    anonymize_user(person)

    assert not SocialAccount.objects.filter(user=person).exists()


def test_anonymisation_deletes_the_persons_support_reports():
    """L26-OPER-05: a support report carries a real contact e-mail and free
    text the person wrote, and reporter is SET_NULL on delete, so a report
    left in place would outlive the account by its whole retention window
    with the address still attached. No regulatory purpose keeps it."""
    from apps.common.models import SupportReport, SupportSurface

    person = _create_person(email="zglaszajacy@example.com")
    SupportReport.objects.create(
        surface=SupportSurface.WEB_APP,
        subject="Problem z płatnością",
        message="Płatność nie przeszła, mimo że karta została obciążona.",
        reporter=person,
    )

    anonymize_user(person)

    assert not SupportReport.objects.filter(reporter=person).exists()


def test_deleting_an_account_frees_the_social_link_for_the_same_person(settings, monkeypatch):
    """The social counterpart of test_deleting_an_account_frees_the_address_
    for_the_same_person: before the fix, the surviving SocialAccount row kept
    its (provider, provider_user_id) key claimed, so the callback found it,
    saw the anonymized user's is_active == False and returned
    inactive_account instead of routing to onboarding."""
    cache.clear()
    configure_social_auth(settings)
    person = _create_person(email="wraca@example.com")
    SocialAccount.objects.create(
        user=person,
        provider=SocialAuthProvider.GOOGLE,
        provider_user_id="google-999",
        email="wraca@example.com",
    )

    anonymize_user(person)

    mock_google_profile(monkeypatch, email="wraca@example.com", provider_user_id="google-999")
    client = APIClient()
    state = start_google_flow(client)

    callback_response = finish_google_callback(client, state)

    assert callback_response.status_code == 302
    assert callback_response["Location"].startswith(
        "http://frontend.test/rejestracja/social/uzupelnij/start?token="
    )
    assert get_redirect_query(callback_response)["token"]
