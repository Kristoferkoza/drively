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
from apps.driver_zone.choices import LearnerDeclarationKind
from apps.driver_zone.models import (
    DriverZoneCompletedEducationalMaterial,
    DriverZoneLegalUpdateSubscription,
    DriverZoneReminder,
    DriverZoneSavedEducationalMaterial,
    LearnerDeclaration,
)
from apps.payments.models import PaymentComplaint
from apps.schools.models import (
    CandidateProfile,
    SchoolLead,
    SchoolLeadCity,
    SchoolLeadInstructorCount,
    SchoolReview,
    SchoolReviewStatus,
    SchoolStaffMembershipStatus,
    StudentLead,
)
from apps.schools.services.school_lead_retention import ANONYMIZED_CONTACT_NAME
from apps.theory.models import ExamSession, TheoryPracticeAnswer
from apps.users.models import (
    SocialAccount,
    SocialAuthProvider,
    UserLoginEvent,
    UserNotification,
    UserNotificationPreferences,
)
from apps.users.services.anonymization import (
    ANONYMIZED_DISPLAY_NAME,
    ERASURE,
    PERSONAL_COPIES,
    anonymize_user,
)
from tests.driver_zone.helpers import create_post
from tests.helpers.api import authenticated_client
from tests.helpers.schools import (
    create_enrollment,
    create_membership,
    create_school,
    get_category,
)
from tests.helpers.users import create_person
from tests.payments.helpers import create_paid_checkout
from tests.users.test_social_auth import (
    configure_social_auth,
    finish_google_callback,
    get_redirect_query,
    mock_google_profile,
    start_google_flow,
)
from tests.users.user_keys import keys_to_a_user, personal_copies

pytestmark = pytest.mark.django_db

User = get_user_model()

PASSWORD = "StrongPass123!"


def test_deleting_an_account_frees_the_address_for_the_same_person(settings):
    """After erasure the same address can register again,
    so leaving is not a one-way door.
    """
    settings.EMAIL_BACKEND = "django.core.mail.backends.locmem.EmailBackend"
    person = create_person("odchodzi@example.com")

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
    """The training register reads the name off the enrollment snapshot, so a real deletion must
    update it under PostgreSQL's policies, declaring the user it acts for.
    """
    person = create_person(email="rejestr@example.com")
    school = create_school("OSK Rejestr")
    enrollment = create_enrollment(
        user=person,
        school=school,
        category="B",
        course_label="Standardowy",
        status="ACTIVE",
        started_at=date(2026, 1, 10),
    )
    client = authenticated_client(person)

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
    person = create_person(email="strip@example.com")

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
    """A review's own name and avatar snapshot is cleared on deletion;
    the rating and comment are not personal data and stay.
    """
    person = create_person(email="recenzent@example.com")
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
def test_anonymisation_deletes_the_avatar_file_not_just_the_url(
    django_capture_on_commit_callbacks,
):
    """Clearing avatar_url only stops the link; the file under the public media URL
    is deleted too, once the anonymisation commits.
    """
    person = create_person(email="zdjecie@example.com")
    storage_path = f"{PROFILE_AVATAR_UPLOAD.folder}/{person.uuid}/anonimizacja-test.webp"
    default_storage.save(storage_path, ContentFile(b"fake-avatar-bytes"))
    person.avatar_url = f"/media/{storage_path}"
    person.save(update_fields=["avatar_url"])
    assert default_storage.exists(storage_path)

    with django_capture_on_commit_callbacks(execute=True):
        anonymize_user(person)

    assert not default_storage.exists(storage_path)


def test_anonymising_twice_changes_nothing():
    person = create_person(email="dwarazy@example.com")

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
    """A SocialAccount carries the provider's e-mail, name and avatar and has no regulatory purpose,
    so it is deleted outright.
    """
    person = create_person(email="polaczony@example.com")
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
    """A support report holds a contact e-mail and free text and would outlive the account
    (reporter is SET_NULL), so it is deleted too.
    """
    from apps.common.models import SupportReport, SupportSurface

    person = create_person(email="zglaszajacy@example.com")
    SupportReport.objects.create(
        surface=SupportSurface.WEB_APP,
        subject="Problem z płatnością",
        message="Płatność nie przeszła, mimo że karta została obciążona.",
        reporter=person,
    )

    anonymize_user(person)

    assert not SupportReport.objects.filter(reporter=person).exists()


def test_anonymisation_deletes_anonymous_reports_sent_from_the_persons_address():
    """The public page files a report with no reporter, only the address, so the account link alone misses it."""
    from apps.common.models import SupportReport, SupportSurface

    person = create_person(email="zglaszajacy@example.com")
    report = {
        "surface": SupportSurface.WEB_PUBLIC,
        "subject": "Brak odpowiedzi",
        "message": "Formularz nie działa.",
    }
    SupportReport.objects.create(contact_email="Zglaszajacy@Example.com", **report)
    other = SupportReport.objects.create(contact_email="ktos-inny@example.com", **report)

    anonymize_user(person)

    assert list(SupportReport.objects.values_list("pk", flat=True)) == [other.pk]


def test_deleting_an_account_frees_the_social_link_for_the_same_person(settings, monkeypatch):
    """The social counterpart of freeing the address: no surviving SocialAccount may keep the
    provider key claimed and send the next sign-in to inactive_account.
    """
    cache.clear()
    configure_social_auth(settings)
    person = create_person(email="wraca@example.com")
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


def test_every_key_to_a_user_has_an_erasure_decision():
    keys = keys_to_a_user()

    assert sorted(keys - set(ERASURE)) == [], "decide in ERASURE what deleting an account does"
    assert sorted(set(ERASURE) - keys) == [], "ERASURE names a key that is gone"


def test_every_copy_of_a_name_or_a_contact_has_an_erasure_decision_with_why():
    copies = personal_copies()

    assert sorted(copies - set(PERSONAL_COPIES)) == [], "decide the copy in PERSONAL_COPIES"
    assert (
        sorted(set(PERSONAL_COPIES) - copies) == []
    ), "PERSONAL_COPIES names a column that is gone"
    assert [column for column, (_, why) in PERSONAL_COPIES.items() if not why.strip()] == []


def test_deleting_an_account_erases_the_leads_sent_from_its_address_in_every_school():
    """A form fills no account, so the leads are found by the address, behind each school's policy."""
    person = create_person(email="pyta@example.com")
    category = get_category("B")
    asked = create_school("OSK Pytania")
    for school in (asked, create_school("OSK Inna")):
        StudentLead.objects.create(
            school=school, category=category, name="Anna", email="Pyta@Example.com"
        )
    stranger = StudentLead.objects.create(
        school=asked, category=category, name="Ola", email="ola@example.com"
    )
    enquiry = SchoolLead.objects.create(
        school_name="OSK Własna",
        city=SchoolLeadCity.WARSAW,
        contact_name="Anna Kowalska",
        phone="600100200",
        email="pyta@example.com",
        instructor_count=SchoolLeadInstructorCount.SOLO,
        contact_consent=True,
    )

    response = authenticated_client(person).delete(
        "/api/v1/auth/account/",
        {"confirmation": "USUŃ KONTO", "currentPassword": PASSWORD},
        format="json",
    )

    assert response.status_code == 204, response.content
    assert not StudentLead.objects.filter(email__iexact="pyta@example.com").exists()
    assert StudentLead.objects.filter(pk=stranger.pk).exists()
    enquiry.refresh_from_db()
    assert (enquiry.contact_name, enquiry.phone, enquiry.email) == (ANONYMIZED_CONTACT_NAME, "", "")
    assert enquiry.school_name == "OSK Własna"
    assert enquiry.anonymized_at is not None


def test_anonymisation_deletes_what_the_person_kept_in_the_driver_zone():
    person = create_person("strefa@example.com")
    post = create_post()
    LearnerDeclaration.objects.create(
        user=person,
        kind=LearnerDeclarationKind.MEDICAL_BOOKED,
        happened_on=date(2026, 9, 1),
        note="Przychodnia na Woli",
    )
    DriverZoneReminder.objects.create(user=person, title="OC samochodu", due_date=date(2027, 1, 1))
    DriverZoneLegalUpdateSubscription.objects.create(user=person, name="Zmiany w PKK")
    DriverZoneSavedEducationalMaterial.objects.create(user=person, post=post)
    DriverZoneCompletedEducationalMaterial.objects.create(user=person, post=post)

    anonymize_user(person)

    for model in (
        LearnerDeclaration,
        DriverZoneReminder,
        DriverZoneLegalUpdateSubscription,
        DriverZoneSavedEducationalMaterial,
        DriverZoneCompletedEducationalMaterial,
    ):
        assert not model.objects.filter(user=person).exists(), model.__name__


def test_anonymisation_keeps_the_persons_posts_without_their_name_or_contact_and_the_pkk_profile():
    person = create_person("autorka@example.com")
    post = create_post(
        author=person,
        author_name="Anna Kowalska",
        contact_email="autorka@example.com",
        contact_phone="+48 500 100 200",
    )
    CandidateProfile.objects.create(user=person, pkk_number="12345678901234567890")

    anonymize_user(person)

    post.refresh_from_db()
    assert post.author is None
    assert (post.author_name, post.contact_email, post.contact_phone) == ("", "", "")
    assert CandidateProfile.objects.get(user=person).pkk_number == "12345678901234567890"


def test_anonymisation_keeps_the_sign_in_times_without_the_address_or_the_device():
    person = create_person("logowania@example.com")
    other = create_person("ktos-inny@example.com")
    event = UserLoginEvent.objects.create(
        user=person,
        ip_address="192.0.2.10",
        user_agent="Mozilla/5.0",
        device="Chrome na Windows",
        location="Warszawa",
    )
    UserLoginEvent.objects.create(user=other, ip_address="198.51.100.20", device="Safari")

    anonymize_user(person)

    stripped = UserLoginEvent.objects.get(pk=event.pk)
    assert stripped.logged_at == event.logged_at
    assert (stripped.ip_address, stripped.user_agent, stripped.device, stripped.location) == (
        None,
        "",
        "",
        "",
    )
    untouched = UserLoginEvent.objects.get(user=other)
    assert (untouched.ip_address, untouched.device) == ("198.51.100.20", "Safari")


def test_anonymisation_deletes_the_notifications_and_keeps_the_rest_for_statistics(
    seeded_questions,
):
    person = create_person("skrzynka@example.com")
    other = create_person("ktos-inny@example.com")
    for user in (person, other):
        UserNotification.objects.create(user=user, title="Jazda jutro", message="O 8:00 na placu.")
    UserNotificationPreferences.objects.create(user=person)
    session = ExamSession.objects.create(user=person)
    question = seeded_questions.first()
    TheoryPracticeAnswer.objects.create(
        user=person,
        question=question,
        selected_answer=question.correct_answer,
        is_correct=True,
    )

    anonymize_user(person)

    assert not UserNotification.objects.filter(user=person).exists()
    assert UserNotification.objects.filter(user=other).count() == 1
    assert ExamSession.objects.get(pk=session.pk).user == person
    assert TheoryPracticeAnswer.objects.filter(user=person).count() == 1
    assert UserNotificationPreferences.objects.filter(user=person).exists()


def test_anonymisation_keeps_the_payment_complaint_without_the_contact_address():
    person = create_person("reklamacja@example.com")
    checkout = create_paid_checkout(person)
    complaint = PaymentComplaint.objects.create(
        user=person,
        checkout_session=checkout,
        subject="Brak dostępu",
        message="Po płatności nie widzę teorii.",
        contact_email="reklamacja@example.com",
    )

    anonymize_user(person)

    complaint.refresh_from_db()
    assert complaint.contact_email == ""
    assert complaint.subject == "Brak dostępu"


def test_deleting_an_instructor_account_clears_their_phone_on_the_trainees_enrollments():
    """The phone is copied onto the trainee's enrollment at assignment; deleting the instructor
    goes through the API so that PostgreSQL's school policies apply to the trainees' rows.
    """
    school = create_school("OSK Telefon")
    instructor = create_person("instruktor-telefon@example.com")
    colleague = create_person("kolega-telefon@example.com")
    teaches = create_membership(instructor, school, {"canTeachLessons": True})
    colleague_teaches = create_membership(colleague, school, {"canTeachLessons": True})
    # Ending a membership does not unassign its trainees, so a former school keeps the copy too.
    taught_before = create_membership(
        instructor,
        create_school("OSK Dawniej"),
        {"canTeachLessons": True},
        status=SchoolStaffMembershipStatus.REVOKED,
    )
    taught_elsewhere = create_enrollment(
        user=create_person("kursant-c@example.com"),
        school=taught_before.school,
        assigned_instructor=taught_before,
        instructor_name="Anna Kowalska",
        started_at=date(2026, 1, 10),
        instructor_phone="+48 500 100 200",
    )
    taught = create_enrollment(
        user=create_person("kursant-a@example.com"),
        school=school,
        assigned_instructor=teaches,
        instructor_name="Anna Kowalska",
        started_at=date(2026, 1, 10),
        instructor_phone="+48 500 100 200",
    )
    other = create_enrollment(
        user=create_person("kursant-b@example.com"),
        school=school,
        assigned_instructor=colleague_teaches,
        instructor_name="Anna Kowalska",
        started_at=date(2026, 1, 10),
        instructor_phone="+48 600 700 800",
    )

    response = authenticated_client(instructor).delete(
        "/api/v1/auth/account/",
        {"confirmation": "USUŃ KONTO", "currentPassword": PASSWORD},
        format="json",
    )

    assert response.status_code == 204, response.content
    for enrollment in (taught, taught_elsewhere, other):
        enrollment.refresh_from_db()
    assert (taught.instructor_name, taught.instructor_phone) == ("Anna Kowalska", "")
    assert taught_elsewhere.instructor_phone == ""
    assert other.instructor_phone == "+48 600 700 800"
