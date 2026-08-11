from django.db import transaction
from django.utils import timezone

from apps.users.models import User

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

    display_name = get_user_display_name(user)
    CourseEnrollment.objects.filter(user=user).update(
        student_name=display_name,
        student_birth_date=user.birth_date,
    )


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
