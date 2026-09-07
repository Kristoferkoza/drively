"""What an outgoing e-mail says, independent of how it travels.

The adapters in ``email_delivery`` move a subject and a body; the senders in
``apps.users.emails`` decide when an account mail goes out. This module is the
part both need and neither may import from the other: the brand line, the two
body builders (text and HTML) and the notification composition (QA-10). It
imports settings and nothing from the transport, so the queue drain can call
``build_notification_email`` at module level without a cycle.
"""

from html import escape

from django.conf import settings

from apps.common.brand import BRAND_NAME

APP_LINK_LABEL = f"Masz aplikację {BRAND_NAME}? Otwórz ten link w telefonie:"
OPEN_IN_APP_LABEL = f"Otwórz w {BRAND_NAME}"
NOTIFICATION_FOOTER_NOTE = (
    "Ta wiadomość powstała, bo masz włączone powiadomienia e-mail. "
    "Zmienisz to w Profil > Preferencje:"
)


def build_frontend_url(path: str) -> str:
    """An absolute address on the web app for a path stored without its host."""
    return f"{settings.FRONTEND_APP_URL.rstrip('/')}/{path.lstrip('/')}"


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


def build_button_block(button_label: str, button_url: str) -> str:
    """The call to action, and the same address in plain text under it.

    Empty when the message has nowhere to send the reader: a notification that
    only informs ("your report was rejected") has no button, and a button with
    no address would be a promise with nothing behind it.
    """
    if not button_url:
        return ""

    safe_button_label = escape(button_label)
    safe_button_url = escape(button_url, quote=True)
    return f"""            <tr>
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
"""


def build_text_email(
    *,
    title: str,
    intro: str,
    footer_note: str,
    button_url: str = "",
    app_url: str = "",
):
    lines = [BRAND_NAME, title, intro]
    if button_url:
        lines.append(button_url)
    if app_url:
        lines.append(f"{APP_LINK_LABEL}\n{app_url}")
    lines.append(footer_note)
    return "\n\n".join(lines)


def build_html_email(
    *,
    title: str,
    intro: str,
    footer_note: str,
    button_label: str = "",
    button_url: str = "",
    app_url: str = "",
):
    safe_title = escape(title)
    safe_intro = escape(intro)
    safe_footer_note = escape(footer_note)
    button_block = build_button_block(button_label, button_url)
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
{button_block}{app_link_block}            <tr>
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


def build_notification_email(notification) -> tuple[str, str]:
    """Text and HTML bodies for one queued notification (QA-10).

    The inbox row already carries everything: the title, the message and the
    link the notification was created for. The e-mail used to send the first
    two and drop the third, so a learner reading "your lesson is scheduled" in
    a mail client had nowhere to click. Same builders as the account mail, so
    both look alike in one inbox; the footer names the screen that switches
    this channel off, which a message arriving unasked owes its reader.
    """
    button_url = build_frontend_url(notification.action_url) if notification.action_url else ""
    footer_note = f"{NOTIFICATION_FOOTER_NOTE} {build_frontend_url('/profil/preferencje')}"
    return (
        build_text_email(
            title=notification.title,
            intro=notification.message,
            footer_note=footer_note,
            button_url=button_url,
        ),
        build_html_email(
            title=notification.title,
            intro=notification.message,
            footer_note=footer_note,
            button_label=notification.action_label or OPEN_IN_APP_LABEL,
            button_url=button_url,
        ),
    )
