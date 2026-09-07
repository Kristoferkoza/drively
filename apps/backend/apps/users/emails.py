from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode

from apps.common.brand import BRAND_NAME
from apps.users.services.email_content import (
    build_frontend_url,
    build_html_email,
    build_text_email,
)
from apps.users.services.email_delivery import send_account_email

SUPPORT_NOTE = "Jeśli to nie Ty wysłałeś tę prośbę, zignoruj tę wiadomość."
# What the API says when the mail channel is down. The alternative was a
# success response for a message that never left, which is the failure mode
# L26-KOM-06 exists to remove.
EMAIL_UNAVAILABLE_DETAIL = (
    "Nie udało się wysłać wiadomości na podany adres. Spróbuj ponownie za kilka minut."
)
# The one thing registration says back, identical whether the address was new or
# already had an account, so the endpoint never confirms who is registered here.
REGISTRATION_PENDING_DETAIL = (
    "Jeśli ten adres e-mail nie ma jeszcze konta, wysłaliśmy na niego wiadomość. "
    "Sprawdź skrzynkę, aby dokończyć rejestrację."
)


def build_credentials(user):
    return (
        urlsafe_base64_encode(force_bytes(user.pk)),
        default_token_generator.make_token(user),
    )


def build_mobile_app_url(path: str) -> str:
    """The same destination reached without a browser (L26-MOB-A01).

    A custom scheme rather than a https link: opening the app from an https
    address needs App Links and Universal Links, which need verification files
    on the domain and a store-signed build. Those are the owner's steps, and
    until they are taken this is what actually removes the browser from the
    journey for somebody who already has the app.

    Empty when no scheme is configured, and the caller then sends the web link
    alone. A dead app link in a message read by somebody without the app is
    worse than no line at all.
    """
    scheme = getattr(settings, "MOBILE_APP_SCHEME", "")
    if not scheme:
        return ""
    return f"{scheme}://{path.lstrip('/')}"


def send_email_verification_message(user):
    # One pair for both links. `make_token` embeds a day counter, so two calls
    # would usually agree and would disagree exactly at midnight - a bug that
    # happens to nobody until it happens to somebody at 00:00.
    uid, token = build_credentials(user)
    verification_url = build_frontend_url(f"/potwierdz-email/{uid}/{token}")
    app_url = build_mobile_app_url(f"potwierdz-email/{uid}/{token}")
    send_transactional_email(
        subject=f"Potwierdź adres e-mail w {BRAND_NAME}",
        recipient_email=user.email,
        title="Potwierdź adres e-mail",
        intro=(
            f"Dziękujemy za rejestrację w {BRAND_NAME}. Kliknij przycisk poniżej, "
            "aby potwierdzić adres e-mail i odblokować logowanie do aplikacji."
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
    # Since L26-MOB-A02 the app has a form to set the new password in, so this
    # message may point at it. Until then it stayed web-only, because a link to
    # a screen that does not exist is a promise with nothing behind it.
    uid, token = build_credentials(user)
    reset_url = build_frontend_url(f"/reset-hasla/{uid}/{token}")
    app_url = build_mobile_app_url(f"reset-hasla/{uid}/{token}")
    send_transactional_email(
        subject=f"Reset hasła w {BRAND_NAME}",
        recipient_email=user.email,
        title="Reset hasła",
        intro=(
            f"Otrzymaliśmy prośbę o reset hasła w {BRAND_NAME}. Kliknij przycisk "
            "poniżej, aby ustawić nowe hasło."
        ),
        button_label="Ustaw nowe hasło",
        button_url=reset_url,
        footer_note=SUPPORT_NOTE,
        app_url=app_url,
    )
    return reset_url


def send_school_invitation_message(user, *, school_name):
    """The way in for somebody a school entered rather than somebody who signed up.

    PANEL-03. Two locks stand between such an account and its owner, no usable
    password and no verified address, and this link opens both: the person is
    reading it at the address being verified, which is the proof the
    verification mail asks for anyway.

    The wording carries as much as the mechanism. "Reset hasła" would reach
    somebody who never had one and never asked, so this names the school first.
    """
    uid, token = build_credentials(user)
    invitation_url = build_frontend_url(f"/zaproszenie/{uid}/{token}")
    send_transactional_email(
        subject=f"{school_name} założyła Ci konto w {BRAND_NAME}",
        recipient_email=user.email,
        title=f"Twoje konto w {BRAND_NAME}",
        intro=(
            f"{school_name} zapisała Cię na kurs i założyła Ci konto w {BRAND_NAME}. "
            "Ustaw hasło, żeby zobaczyć swój harmonogram jazd, dokumenty i "
            "uzgodnione wpłaty."
        ),
        button_label="Ustaw hasło i wejdź",
        button_url=invitation_url,
        footer_note=SUPPORT_NOTE,
        app_url=build_mobile_app_url(f"zaproszenie/{uid}/{token}"),
    )
    return invitation_url


def send_existing_account_notice(user):
    # Sent when someone tries to register an address that already has an account.
    # The real owner learns about the attempt and is pointed at logging in; an
    # attacker probing the address gets the same 201 and never sees this message,
    # so it cannot be used to enumerate accounts.
    login_url = build_frontend_url("/logowanie")
    app_url = build_mobile_app_url("logowanie")
    send_transactional_email(
        subject=f"Konto {BRAND_NAME} na tym adresie już istnieje",
        recipient_email=user.email,
        title=f"Masz już konto w {BRAND_NAME}",
        intro=(
            f"Ktoś (być może Ty) próbował założyć konto {BRAND_NAME} na ten adres "
            "e-mail. Konto już istnieje, więc nie utworzyliśmy nowego. Jeśli to "
            "byłeś Ty, po prostu zaloguj się. Nie pamiętasz hasła? Skorzystaj z "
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
