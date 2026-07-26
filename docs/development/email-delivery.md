# Notification e-mail delivery (L26-KOM-02)

Notifications are written to `UserNotificationDelivery` with one row per channel.
The platform channel is read straight from the dashboard inbox; the **e-mail**
channel is drained by a scheduled command described here.

Until a provider key is configured the product **sends nothing and says so**:
every pending e-mail delivery is marked `skipped` with the reason. Nothing is
broken and nothing is silently lost — "we never sent it" always has an answer.

## Setup, step by step

1. **Create a Resend account** at <https://resend.com>. The free tier covers
   3 000 e-mails per month, which is well above what a single school sends.
2. **Verify the sending domain.** In Resend, open *Domains → Add Domain*, enter
   the domain you send from (for example `drively.pl`), and add the DNS records
   it shows (SPF, DKIM, and the return-path CNAME) at your DNS provider.
   Verification usually completes within minutes.
   *Skipping this step is possible for testing* — Resend allows sending from
   `onboarding@resend.dev` to your own address only.
3. **Create an API key**: *API Keys → Create API Key*, permission `Sending
   access`. Copy it once; Resend will not show it again.
4. **Put the key in the environment**, never in the repository:

   ```bash
   # root .env — this file is git-ignored and must stay that way
   RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxx
   NOTIFICATION_EMAIL_FROM=Drively <powiadomienia@twoja-domena.pl>
   ```

   `NOTIFICATION_EMAIL_FROM` must use the domain verified in step 2, otherwise
   the provider rejects the message.
5. **Restart the backend** so the new environment is read:
   `podman compose restart backend`.
6. **Send the queue once** and read the summary:

   ```bash
   podman compose run --rm backend python manage.py deliver_notification_emails
   ```

   The output reports how many messages were delivered, skipped and failed.
7. **Schedule it.** Any scheduler works — cron, a systemd timer, or the host's
   task scheduler. Every 5 minutes is a reasonable starting point:

   ```cron
   */5 * * * * cd /srv/drively/apps/backend && python manage.py deliver_notification_emails
   ```

## Addresses that are never e-mailed

The demo seed creates dozens of accounts on `drively.com` — a domain nobody
reads. Sending to them would produce a burst of bounces, and a new sending
domain that starts with bounces has its reputation ruined before the first real
message goes out. Those recipients are therefore **skipped, not attempted**.

The list is `NOTIFICATION_EMAIL_BLOCKED_DOMAINS` (comma-separated). Clearing it
means real messages go to addresses nobody reads.

## What each delivery status means

| Status | Meaning |
|---|---|
| `pending` | Waiting for the next run of the command. |
| `delivered` | The provider accepted the message; its id is in `provider_message_id`. |
| `skipped` | Nothing was attempted, and `error_message` says why (no key, no sender, recipient without an address). Not an error. |
| `failed` | The provider rejected the message or was unreachable. Safe to investigate and re-queue. |

## Common rejections

**HTTP 403** almost always means one of two things:

- the sender address is not on a domain verified in step 2, or
- the account is still in testing mode, where the provider delivers **only to
  the address that owns the account**. Sending to anyone else is refused.

The delivery row now says this rather than just quoting the status code, because
the status code alone does not tell anyone what to change.

## Changing provider

`apps/users/services/email_delivery.py` talks to an `EmailAdapter`: something
that takes a message and returns an outcome. `ResendEmailAdapter` is one
implementation over a plain REST call — no SDK, no extra dependency. Another
provider means another adapter class and one line in `get_email_adapter()`; the
queue, the statuses and the command stay unchanged.

## Deliberately out of scope

- **SMS and push.** The delivery model has the channels, but nothing sends on
  them, so the preference screen no longer offers switches for them. A switch
  that promises a channel nobody drains is worse than no switch: the user
  believes they turned something on.
- **Retrying failed messages.** A failed row keeps its reason and waits for a
  human decision. Automatic retry without a backoff policy would hammer a
  provider that is already refusing us.
