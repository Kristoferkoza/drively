from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from apps.common.db_scope import set_current_user
from apps.common.image_uploads import PROFILE_AVATAR_UPLOAD, delete_owned_media_url
from apps.common.models import fit_to_column
from apps.users.models import SocialAccount, User

# What replaces the person's name once the account no longer describes anybody.
# It has to read as a state rather than as a name, because it appears in staff
# lists next to real people.
ANONYMIZED_DISPLAY_NAME = "Konto usunięte"


def _snapshot_identity(user: User) -> None:
    """Copies the name and the birth date onto the trainee's enrollments.

    The register reads both off the account and the school may not lose that book, so the copy is what lets the account be stripped.
    """
    from apps.schools.models import CourseEnrollment
    from apps.schools.presenters.users import get_user_display_name

    # The enrollment table sits behind a policy and this request has proved no
    # school, so without declaring whose rows these are the update is a silent
    # zero and the register loses the name it is required to keep.
    set_current_user(user.pk)
    display_name = fit_to_column(CourseEnrollment, "student_name", get_user_display_name(user))
    CourseEnrollment.objects.filter(user=user).update(
        student_name=display_name,
        student_birth_date=user.birth_date,
    )


def _anonymize_reviews(user: User) -> None:
    """Strips the leaving person out of the public copy their review carries.

    A review carries its own snapshot of the author's name and avatar, so without this a public page keeps showing both; the rating and comment stay.
    """
    from apps.schools.models import SchoolReview

    SchoolReview.objects.filter(author=user).update(
        author_name=ANONYMIZED_DISPLAY_NAME,
        author_avatar_url="",
    )


def _delete_social_accounts(user: User) -> None:
    """Removes the person's linked social identities entirely.

    The row carries no regulatory purpose, only what the provider handed over at login, and leaving it kept its unique key claimed, which blocked the same person from ever linking that account to a new signup.
    """
    SocialAccount.objects.filter(user=user).delete()


def _delete_support_reports(user: User) -> None:
    """Removes the person's problem reports entirely.

    A report carries no regulatory purpose and ``reporter`` is ``SET_NULL``, so leaving the row lets it outlive the account with the real address attached. One filed from the public page has no reporter, only the address, so it is matched by that; the caller runs this before overwriting it.
    """
    from apps.common.models import SupportReport

    sent_by_person = Q(reporter=user)
    # A blank address would match every report that has none.
    if user.email:
        sent_by_person |= Q(contact_email__iexact=user.email)
    SupportReport.objects.filter(sent_by_person).delete()


@transaction.atomic
def anonymize_user(user: User) -> User:
    """Strips the person from the account and releases their email address.

    The address is rewritten to a unique unroutable value, which frees the real one for the same person to sign up again while the row stays for the school's documentation, and the password becomes unusable rather than blank.
    """
    if user.anonymized_at:
        return user

    _snapshot_identity(user)
    _anonymize_reviews(user)
    _delete_social_accounts(user)
    _delete_support_reports(user)

    # Clearing the field only stops the app linking to the photo, which stays
    # in storage under a public URL caches may already hold: the upload and
    # replace paths delete the old file the same way.
    delete_owned_media_url(
        user.avatar_url, allowed_folder=PROFILE_AVATAR_UPLOAD.folder, owner_uuid=user.uuid
    )

    now = timezone.now()
    user.email = f"usuniete-{user.uuid}@konto.invalid"
    user.first_name = ANONYMIZED_DISPLAY_NAME
    user.last_name = ""
    user.phone = ""
    user.birth_date = None
    user.avatar_url = ""
    user.is_active = False
    user.anonymized_at = now
    user.set_unusable_password()
    user.save(
        update_fields=[
            "email",
            "first_name",
            "last_name",
            "phone",
            "birth_date",
            "avatar_url",
            "is_active",
            "anonymized_at",
            "password",
        ],
    )

    return user
