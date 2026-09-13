from django.contrib.auth import get_user_model

from apps.users.models import SocialAccount, UserLoginEvent

RECENT_LOGIN_EVENT_COUNT = 10


def get_user_by_email(email: str):
    """The account registered on this address, or ``None``.

    Case-insensitive, because an address is the same address whatever case it was typed in, and a second account on the same mailbox is the bug this prevents.
    """

    return get_user_model().objects.filter(email__iexact=email).first()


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
