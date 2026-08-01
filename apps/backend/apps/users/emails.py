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


def build_email_verification_url(user):
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    return f"{settings.FRONTEND_APP_URL}/potwierdz-email/{uid}/{token}"


def build_password_reset_url(user):
    uid = urlsafe_base64_encode(force_bytes(user.pk))
    token = default_token_generator.make_token(user)
    return f"{settings.FRONTEND_APP_URL}/reset-hasla/{uid}/{token}"


def send_email_verification_message(user):
    verification_url = build_email_verification_url(user)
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
    )
    return verification_url


def send_password_reset_message(user):
    reset_url = build_password_reset_url(user)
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
    )
    return reset_url


def send_transactional_email(
    *,
    subject: str,
    recipient_email: str,
    title: str,
    intro: str,
    button_label: str,
    button_url: str,
    footer_note: str,
):
    text_body = build_text_email(
        title=title,
        intro=intro,
        button_url=button_url,
        footer_note=footer_note,
    )
    html_body = build_html_email(
        title=title,
        intro=intro,
        button_label=button_label,
        button_url=button_url,
        footer_note=footer_note,
    )

    send_account_email(
        to=recipient_email,
        subject=subject,
        body=text_body,
        html=html_body,
    )


def build_text_email(*, title: str, intro: str, button_url: str, footer_note: str):
    return "\n\n".join(
        [
            BRAND_NAME,
            title,
            intro,
            button_url,
            footer_note,
        ]
    )


def build_html_email(
    *,
    title: str,
    intro: str,
    button_label: str,
    button_url: str,
    footer_note: str,
):
    safe_title = escape(title)
    safe_intro = escape(intro)
    safe_button_label = escape(button_label)
    safe_button_url = escape(button_url, quote=True)
    safe_footer_note = escape(footer_note)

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
            <tr>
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
