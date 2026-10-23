from django.contrib.auth import get_user_model

from apps.users.models import SocialAccount, UserLoginEvent

RECENT_LOGIN_EVENT_COUNT = 10


def get_user_by_email(email: str):
    """The account registered on this address, or ``None``.

    Exact on the stored lower-case form, as the sign-in: iexact folds U+017F into "s", the per-address mail limit does not, and the unique constraint still refuses that spelling as a second account.
    """

    model = get_user_model()
    return model.objects.filter(email=model.objects.normalize_email(email)).first()


def get_social_account(provider: str, provider_user_id: str):
    """The account already linked to this identity at the provider, or ``None``."""

    return (
        SocialAccount.objects.select_related("user")
        .filter(provider=provider, provider_user_id=provider_user_id)
        .first()
    )


def get_recent_login_events(user):
    """The logins the security screen lists, newest first."""

    return UserLoginEvent.objects.filter(user=user).order_by("-logged_at", "-id")[
        :RECENT_LOGIN_EVENT_COUNT
    ]
