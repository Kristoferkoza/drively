from html import escape

from django.conf import settings
from django.contrib.auth.tokens import default_token_generator
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode

from apps.users.services.email_delivery import send_account_email

BRAND_NAME = "Drively"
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


APP_LINK_LABEL = "Masz aplikację Drively? Otwórz ten link w telefonie:"


def build_app_link_block(app_url: str) -> str:
    """The second link, offered only when there is an app to open (L26-MOB-A01).

    Deliberately a quiet line rather than a second button. It is useful to one
    reader and noise to another, and the one it is useless to must not be given
    two equally loud choices where only one of them can work for them.
    """
    if not app_url:
        return ""

    safe_app_url = escape(app_url, quote=True)
    return f"""            <tr>
              <td style="padding:16px 32px 0 32px;">
                <p style="margin:0;font-size:13px;line-height:1.6;color:#6b7280;">{escape(APP_LINK_LABEL)}</p>
                <p style="margin:8px 0 0 0;font-size:13px;line-height:1.6;word-break:break-all;"><a href="{safe_app_url}" style="color:#2563eb;">{safe_app_url}</a></p>
              </td>
            </tr>
"""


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
    verification_url = f"{settings.FRONTEND_APP_URL}/potwierdz-email/{uid}/{token}"
    app_url = build_mobile_app_url(f"potwierdz-email/{uid}/{token}")
    send_transactional_email(
        subject="Potwierdź adres e-mail w Drively",
        recipient_email=user.email,
        title="Potwierdź adres e-mail",
        intro=(
            "Dziękujemy za rejestrację w Drively. Kliknij przycisk poniżej, "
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
    reset_url = f"{settings.FRONTEND_APP_URL}/reset-hasla/{uid}/{token}"
    app_url = build_mobile_app_url(f"reset-hasla/{uid}/{token}")
    send_transactional_email(
        subject="Reset hasła w Drively",
        recipient_email=user.email,
        title="Reset hasła",
        intro=(
            "Otrzymaliśmy prośbę o reset hasła w Drively. Kliknij przycisk "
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
    invitation_url = f"{settings.FRONTEND_APP_URL}/zaproszenie/{uid}/{token}"
    send_transactional_email(
        subject=f"{school_name} założyła Ci konto w Drively",
        recipient_email=user.email,
        title="Twoje konto w Drively",
        intro=(
            f"{school_name} zapisała Cię na kurs i założyła Ci konto w Drively. "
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
    login_url = f"{settings.FRONTEND_APP_URL}/logowanie"
    app_url = build_mobile_app_url("logowanie")
    send_transactional_email(
        subject="Konto Drively na tym adresie już istnieje",
        recipient_email=user.email,
        title="Masz już konto w Drively",
        intro=(
            "Ktoś (być może Ty) próbował założyć konto Drively na ten adres "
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


def build_text_email(
    *,
    title: str,
    intro: str,
    button_url: str,
    footer_note: str,
    app_url: str = "",
):
    lines = [BRAND_NAME, title, intro, button_url]
    if app_url:
        lines.append(f"{APP_LINK_LABEL}\n{app_url}")
    lines.append(footer_note)
    return "\n\n".join(lines)


def build_html_email(
    *,
    title: str,
    intro: str,
    button_label: str,
    button_url: str,
    footer_note: str,
    app_url: str = "",
):
    safe_title = escape(title)
    safe_intro = escape(intro)
    safe_button_label = escape(button_label)
    safe_button_url = escape(button_url, quote=True)
    safe_footer_note = escape(footer_note)
    app_link_block = build_app_link_block(app_url)

    return f"""\
<!doctype html>
<html lang="pl">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>{safe_title}</title>
  </head>
  <body style="margin:0;background:#f6f7fb;font-family:Arial,sans-serif;color:#172033;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f6f7fb;padding:32px 16px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e6e8ef;">
            <tr>
              <td style="padding:28px 32px 12px 32px;">
                <p style="margin:0 0 16px 0;font-size:14px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#2563eb;">{BRAND_NAME}</p>
                <h1 style="margin:0;font-size:24px;line-height:1.3;color:#111827;">{safe_title}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:12px 32px 0 32px;">
                <p style="margin:0;font-size:16px;line-height:1.6;color:#374151;">{safe_intro}</p>
              </td>
            </tr>
            <tr>
              <td style="padding:28px 32px 8px 32px;">
                <a href="{safe_button_url}" style="display:inline-block;background:#2563eb;color:#ffffff;text-decoration:none;font-weight:700;border-radius:10px;padding:14px 20px;font-size:15px;">{safe_button_label}</a>
              </td>
            </tr>
            <tr>
              <td style="padding:16px 32px 0 32px;">
                <p style="margin:0;font-size:13px;line-height:1.6;color:#6b7280;">Jeśli przycisk nie działa, skopiuj i otwórz ten adres w przeglądarce:</p>
                <p style="margin:8px 0 0 0;font-size:13px;line-height:1.6;word-break:break-all;color:#2563eb;">{safe_button_url}</p>
              </td>
            </tr>
{app_link_block}            <tr>
              <td style="padding:24px 32px 32px 32px;">
                <p style="margin:0;font-size:13px;line-height:1.6;color:#6b7280;">{safe_footer_note}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
"""
