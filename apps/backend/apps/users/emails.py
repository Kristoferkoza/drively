from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.tokens import PasswordResetTokenGenerator
from django.core.exceptions import ValidationError
from django.utils.encoding import force_bytes, force_str
from django.utils.http import urlsafe_base64_decode, urlsafe_base64_encode

from apps.common.brand import BRAND_NAME
from apps.common.frontend_urls import build_frontend_url
from apps.users.services.email_content import build_html_email, build_text_email
from apps.users.services.email_delivery import send_account_email

SUPPORT_NOTE = "Jeśli ta prośba nie pochodzi od Ciebie, zignoruj tę wiadomość."
# The one thing registration says back, identical whether the address was new or
# already had an account, so the endpoint never confirms who is registered here.
REGISTRATION_PENDING_DETAIL = (
    "Jeśli ten adres e-mail nie ma jeszcze konta, wysłaliśmy na niego wiadomość. "
    "Sprawdź skrzynkę, aby dokończyć rejestrację."
)


def _count_pl(count: int, one: str, few: str, many: str) -> str:
    if count == 1:
        return f"1 {one}"
    if count % 10 in (2, 3, 4) and count % 100 not in (12, 13, 14):
        return f"{count} {few}"
    return f"{count} {many}"


def describe_link_lifetime() -> str:
    """How long an e-mailed link works: every one is a `PasswordResetTokenGenerator` token, expired by this setting."""
    seconds = settings.PASSWORD_RESET_TIMEOUT
    days, rest = divmod(seconds, 24 * 3600)
    if days and not rest:
        return f"Link działa przez {_count_pl(days, 'dzień', 'dni', 'dni')}."
    return f"Link działa przez {_count_pl(seconds // 3600, 'godzinę', 'godziny', 'godzin')}."


def _link_tokens(purpose: str) -> PasswordResetTokenGenerator:
    # A salt per purpose, so a link mailed for one job is refused by every other endpoint.
    tokens = PasswordResetTokenGenerator()
    tokens.key_salt = f"apps.users.emails.{purpose}"
    return tokens


PASSWORD_RESET_TOKENS = _link_tokens("password_reset")
SCHOOL_INVITATION_TOKENS = _link_tokens("school_invitation")
EMAIL_VERIFICATION_TOKENS = _link_tokens("email_verification")


def build_credentials(user, tokens: PasswordResetTokenGenerator):
    return (
        urlsafe_base64_encode(force_bytes(user.pk)),
        tokens.make_token(user),
    )


def account_pk_from_uid(uid):
    # One account has many spellings ("MQ", "MDE", "MQ=="); this is the key the lookup reads.
    try:
        return get_user_model()._meta.pk.to_python(force_str(urlsafe_base64_decode(uid)))
    except (TypeError, ValueError, ValidationError):
        return None


def build_mobile_app_url(path: str) -> str:
    """The same destination reached without a browser.

    A custom scheme, opening the app from an https address needing verification files and a store-signed build, and empty when none is configured: a dead app link is worse than no line at all.
    """
    scheme = getattr(settings, "MOBILE_APP_SCHEME", "")
    if not scheme:
        return ""
    return f"{scheme}://{path.lstrip('/')}"


def send_email_verification_message(user):
    # One pair for both links: `make_token` embeds the current second, so two calls
    # could put different tokens in the web and the app link.
    uid, token = build_credentials(user, EMAIL_VERIFICATION_TOKENS)
    verification_url = build_frontend_url(f"/potwierdz-email/{uid}/{token}")
    app_url = build_mobile_app_url(f"potwierdz-email/{uid}/{token}")
    send_transactional_email(
        subject=f"Potwierdź adres e-mail w {BRAND_NAME}",
        recipient_email=user.email,
        title="Potwierdź adres e-mail",
        intro=(
            f"Dziękujemy za rejestrację w {BRAND_NAME}. Kliknij przycisk poniżej, "
            "aby potwierdzić adres e-mail i odblokować logowanie do aplikacji. "
            f"{describe_link_lifetime()}"
        ),
        button_label="Potwierdź e-mail",
        button_url=verification_url,
        footer_note=(
            "Dopóki nie potwierdzisz adresu e-mail, logowanie do aplikacji będzie zablokowane."
        ),
        app_url=app_url,
    )
    return verification_url


def send_password_reset_message(user):
    # The app has a form to set the new password in, so this
    # message may point at it. Until then it stayed web-only, because a link to
    # a screen that does not exist is a promise with nothing behind it.
    uid, token = build_credentials(user, PASSWORD_RESET_TOKENS)
    reset_url = build_frontend_url(f"/reset-hasla/{uid}/{token}")
    app_url = build_mobile_app_url(f"reset-hasla/{uid}/{token}")
    send_transactional_email(
        subject=f"Reset hasła w {BRAND_NAME}",
        recipient_email=user.email,
        title="Reset hasła",
        intro=(
            f"Otrzymaliśmy prośbę o reset hasła w {BRAND_NAME}. Kliknij przycisk "
            "poniżej, aby ustawić nowe hasło. "
            f"{describe_link_lifetime()}"
        ),
        button_label="Ustaw nowe hasło",
        button_url=reset_url,
        footer_note=SUPPORT_NOTE,
        app_url=app_url,
    )
    return reset_url


def send_school_invitation_message(user, *, school_name):
    """The way in for somebody a school entered rather than somebody who signed up.

    One link opens both locks, the person reading it at the address being verified, and the wording names the school first: "reset hasła" would reach somebody who never had one.
    """
    uid, token = build_credentials(user, SCHOOL_INVITATION_TOKENS)
    invitation_url = build_frontend_url(f"/zaproszenie/{uid}/{token}")
    send_transactional_email(
        subject=f"{school_name}: Twoje konto w {BRAND_NAME}",
        recipient_email=user.email,
        title=f"Twoje konto w {BRAND_NAME}",
        intro=(
            f"Zapisano Cię na kurs ({school_name}) i założono Ci konto w {BRAND_NAME}. "
            "Ustaw hasło, żeby zobaczyć swój harmonogram jazd, dokumenty i "
            "uzgodnione wpłaty. "
            f"{describe_link_lifetime()}"
        ),
        button_label="Ustaw hasło i wejdź",
        button_url=invitation_url,
        footer_note="Jeśli ta wiadomość nie jest przeznaczona dla Ciebie, zignoruj ją.",
        app_url=build_mobile_app_url(f"zaproszenie/{uid}/{token}"),
    )
    return invitation_url


def send_existing_account_notice(user):
    # Sent when somebody tries to register an address that already has an
    # account: the owner learns about it, and whoever is probing gets the same
    # 201 and never sees this message.
    login_url = build_frontend_url("/logowanie")
    app_url = build_mobile_app_url("logowanie")
    send_transactional_email(
        subject=f"Konto {BRAND_NAME} na tym adresie już istnieje",
        recipient_email=user.email,
        title=f"Masz już konto w {BRAND_NAME}",
        intro=(
            f"Ktoś (być może Ty) próbował założyć konto {BRAND_NAME} na ten adres "
            "e-mail. Konto już istnieje, więc nie utworzyliśmy nowego. Jeśli to "
            "Ty, zaloguj się. Nie pamiętasz hasła? Skorzystaj z "
            "opcji przypomnienia hasła na stronie logowania."
        ),
        button_label="Przejdź do logowania",
        button_url=login_url,
        footer_note=SUPPORT_NOTE,
        app_url=app_url,
    )
    return login_url


def send_transactional_email(
    *,
    subject: str,
    recipient_email: str,
    title: str,
    intro: str,
    button_label: str,
    button_url: str,
    footer_note: str,
    app_url: str = "",
):
    text_body = build_text_email(
        title=title,
        intro=intro,
        button_url=button_url,
        footer_note=footer_note,
        app_url=app_url,
    )
    html_body = build_html_email(
        title=title,
        intro=intro,
        button_label=button_label,
        button_url=button_url,
        footer_note=footer_note,
        app_url=app_url,
    )

    send_account_email(
        to=recipient_email,
        subject=subject,
        body=text_body,
        html=html_body,
    )
