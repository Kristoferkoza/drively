from django.db import transaction
from django.utils import timezone

from apps.common.db_scope import set_current_user
from apps.common.image_uploads import PROFILE_AVATAR_UPLOAD, delete_owned_media_url
from apps.users.models import SocialAccount, User

# What replaces the person's name once the account no longer describes anybody.
# It has to read as a state rather than as a name, because it appears in staff
# lists next to real people.
ANONYMIZED_DISPLAY_NAME = "Konto usunięte"


def _snapshot_identity(user: User) -> None:
    """Copies the name and the birth date onto the trainee's enrollments.

    The training register reads both off the account, and the regulation makes
    the school keep that book, so the copy is what lets the account be stripped
    without emptying a document the school may not lose. The enrollment already
    holds the instructor name for the same reason.
    """
    from apps.schools.models import CourseEnrollment
    from apps.schools.presenters.users import get_user_display_name

    # The enrollment table sits behind row level security, and this update
    # runs inside the account request, which has proved no school and, until
    # now, no user either. Under PostgreSQL the policy then matched no row and
    # the update was a silent zero: the account was stripped and the training
    # register lost the name it is required to keep (QA-06). Declaring whose
    # rows these are is what the learner-side selectors do before their first
    # read, and outside a request the call is a no-op.
    set_current_user(user.pk)
    display_name = get_user_display_name(user)
    CourseEnrollment.objects.filter(user=user).update(
        student_name=display_name,
        student_birth_date=user.birth_date,
    )


def _anonymize_reviews(user: User) -> None:
    """Strips the leaving person out of the public copy their review carries.

    QA-STORE-004: a review keeps its own snapshot of the author's name and
    avatar, made at creation for display without an extra join. Deleting the
    account never touched that copy, so a public school page kept showing a
    real name and photo for someone whose account promised the operation was
    irreversible. L26-OPER-04 already requires personal data replaced with
    markers on deletion; the rating and comment stay, matching that decision.
    """
    from apps.schools.models import SchoolReview

    SchoolReview.objects.filter(author=user).update(
        author_name=ANONYMIZED_DISPLAY_NAME,
        author_avatar_url="",
    )


def _delete_social_accounts(user: User) -> None:
    """Removes the person's linked social identities entirely.

    QA-STORE-007: unlike ``User``, a ``SocialAccount`` row carries no
    regulatory or audit purpose, only the raw email, display name and avatar
    URL the provider (Google/Apple) handed over at login, so it is deleted
    rather than masked. Leaving it in place both retained real PII past
    account deletion and kept its unique ``(provider, provider_user_id)``
    key claimed, which permanently blocked the same person from linking the
    same social account to a new signup (the callback found the surviving
    row, saw ``user.is_active == False`` and returned ``inactive_account``
    instead of reaching onboarding).
    """
    SocialAccount.objects.filter(user=user).delete()


def _delete_support_reports(user: User) -> None:
    """Removes the person's problem reports entirely (L26-OPER-05).

    Same reasoning as ``_delete_social_accounts``: a support report carries
    no regulatory or audit purpose, only a contact e-mail and free text the
    person wrote about themselves. ``reporter`` is ``SET_NULL`` on delete, so
    leaving the row in place would let it outlive the account for up to
    ``SUPPORT_REPORT_RETENTION_MONTHS`` with the real address still attached.
    """
    from apps.common.models import SupportReport

    SupportReport.objects.filter(reporter=user).delete()


@transaction.atomic
def anonymize_user(user: User) -> User:
    """Strips the person from the account and releases their email address.

    Deletion used to be a deactivation, and registration refused an address that
    already existed, so leaving was a one way door. The address is rewritten to a
    unique unroutable value, which frees the real one for the same person to sign
    up again, and the row stays because the school's documentation points at it.

    The password becomes unusable rather than blank: a blank one is a password
    somebody could guess the check for.
    """
    if user.anonymized_at:
        return user

    _snapshot_identity(user)
    _anonymize_reviews(user)
    _delete_social_accounts(user)
    _delete_support_reports(user)

    # QA-STORE-004: clearing the field only stops the app from linking to the
    # photo; the file itself stayed in storage under a public, unauthenticated
    # URL that search engines and CDN caches may already have. The upload and
    # replace paths already delete the old file the same way (`profile.py`'s
    # `ProfileAvatarView`); deletion has to, or the promise that it removes a
    # photo (Apple's account-deletion guidance) is only half kept.
    delete_owned_media_url(user.avatar_url, allowed_folder=PROFILE_AVATAR_UPLOAD.folder)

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
