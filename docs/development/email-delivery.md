# E-mail delivery (L26-KOM-02, L26-KOM-06)

Everything the product sends leaves through one channel, configured by
`EMAIL_PROVIDER`, and there are two kinds of traffic on it:

- **Notifications.** Written to `UserNotificationDelivery`, one row per channel,
  and drained by the scheduled command below. Without a provider they are
  marked `skipped` with the reason: nothing is broken, nothing is silently lost,
  and "we never sent it" always has an answer.
- **Account mail.** Address verification and password reset. These _are_ the
  account, so a message that does not leave raises `EmailDeliveryError` and the
  API answers `503` with a Polish message instead of reporting success. A
  registration whose verification mail fails also rolls the account back, so the
  address stays free for the next attempt.

## Choosing the road out

| `EMAIL_PROVIDER` | What it uses                                                            | When to pick it                                                                        |
| ---------------- | ----------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `smtp` (default) | `django.core.mail`, that is `EMAIL_BACKEND` and the `EMAIL_HOST` family | Any provider with an SMTP relay, which is all of them. Console backend in development. |
| `resend`         | the REST adapter in `apps/users/services/email_delivery.py`             | Resend specifically, when the per-message provider id is worth a vendor client.        |

**The process refuses to start when the channel cannot send.**
`config/startup_checks.py` raises `ImproperlyConfigured` for a provider name
that is neither `smtp` nor `resend` **always**, `DEBUG` or not, so a typo in
`EMAIL_PROVIDER` stops a development server too. Outside `DEBUG` it also
raises for `EMAIL_PROVIDER=smtp` with a console/dummy/locmem backend or with an
empty `EMAIL_HOST`, and for `EMAIL_PROVIDER=resend` without `RESEND_API_KEY` or
without `RESEND_WEBHOOK_SECRET`. Every one of those used to look like a working
deployment that sent nothing, or that sent and never heard a bounce.

The provider decision behind the default is recorded in
`docs/decisions/2026-decyzje-projektowe.md` (Resend through the standard
library, no SDK).

## SMTP setup (`EMAIL_PROVIDER=smtp`)

Take the host, port and credentials from the provider's SMTP page and put them
in `apps/backend/.env`, never in the repository. That is the only env file the
backend reads: `config/settings.py` loads `BASE_DIR / ".env"` and
`docker-compose.yml` passes the same file. There is no root `.env`.

Two settings choose this road: `EMAIL_PROVIDER=smtp` and
`EMAIL_BACKEND=django.core.mail.backends.smtp.EmailBackend`. The rest are the
host, port, credentials and sender address, and every one of them is described
with its default in the e-mail table in
[`environment.md`](environment.md#e-mail), the only list of these variables.

The sending domain still needs SPF, DKIM and DMARC records (step 2 below);
that part is the same whichever road the message takes.

## Resend setup (`EMAIL_PROVIDER=resend`), step by step

1. **Create a Resend account** at <https://resend.com>. The free tier covers
   3 000 e-mails per month, which is well above what a single school sends.
2. **Verify the sending domain.** In Resend, open _Domains → Add Domain_, enter
   the domain you send from (for example `drively.pl`), and add the DNS records
   it shows (SPF, DKIM, and the return-path CNAME) at your DNS provider.
   Verification usually completes within minutes.
   _Skipping this step is possible for testing_. Resend allows sending from
   `onboarding@resend.dev` to your own address only.
3. **Create an API key**: _API Keys → Create API Key_, permission `Sending
access`. Copy it once; Resend will not show it again.
4. **Put the key in the environment**, never in the repository:

   ```bash
   # apps/backend/.env, this file is git-ignored and must stay that way
   EMAIL_PROVIDER=resend
   RESEND_API_KEY=re_xxxxxxxxxxxxxxxxxxxxxxxx
   RESEND_WEBHOOK_SECRET=whsec_xxxxxxxxxxxxxxxxxxxxxxxx
   NOTIFICATION_EMAIL_FROM=Drively <powiadomienia@twoja-domena.pl>
   ```

   `NOTIFICATION_EMAIL_FROM` applies to notifications only; account mail keeps
   `DEFAULT_FROM_EMAIL` as its sender. Both must sit on the same verified
   domain.

   `NOTIFICATION_EMAIL_FROM` must use the domain verified in step 2, otherwise
   the provider rejects the message.

5. **Restart the backend** so the new environment is read:
   `podman compose restart backend`.
6. **Send the queue once** and read the summary:

   ```bash
   podman compose run --rm backend python manage.py deliver_notification_emails
   ```

   The output reports how many messages were delivered, skipped and failed,
   how many this pass put back for a retry, how many rows the whole queue
   still holds for a later pass (the batch cap leaves due rows behind) and how
   many of those are waiting out a retry (`scheduled_at` in the future), so a
   pass with nothing failed and something left does not read as all clear.

7. **Do not schedule it.** The `scheduler` service already runs this command
   every five minutes through `run_scheduled_tasks`, so a second timer is not
   redundancy, it is double delivery: draining does not lock the row
   (no `select_for_update`, no `skip_locked`) and the status only reaches the
   database after the provider answers, so two unsynchronised clocks send the
   same batch twice. Confirm the service is up instead:

   ```bash
   # production, from the repository root
   podman compose -f compose.prod.yml ps scheduler
   # local development, from apps/backend
   podman compose ps scheduler
   ```

## Bounces, complaints and the suppression list (QA-MAIL-011)

`delivered` used to mean only "the provider accepted the message", never
"the mailbox exists and took it". A dead address, a full inbox or a spam
complaint were invisible: the row said `delivered`, nobody heard about the
bounce, and the next reminder went to the same dead address, spending the
sending domain's reputation for nothing. Two tables close that gap:

- **`EmailProviderEvent`** is the raw, append-only log of every webhook
  delivery Resend sends, one row per `(provider, provider_event_id)`. It
  exists for audit ("why is this address blocked, since when, from which
  event") and to make a Svix retry of the same delivery harmless: the second
  delivery finds its row already there and has no further effect.
- **`EmailSuppression`** is the derived, enforced state: one row per address,
  read before every send. It is **not scoped to a school** on purpose - a
  dead mailbox is a property of the address and of the sender's own
  reputation, not of the school-student relationship, so the same address
  stays suppressed for every school that might otherwise send to it.

**The webhook.** Resend posts to `POST /api/v1/auth/email-events/resend/`
(configure it in the Resend dashboard, _Webhooks → Add Endpoint_, subscribed
to `email.bounced`, `email.complained`, `email.delivery_delayed`,
`suppression.added` and `suppression.removed`). The request is signed through
Svix (`svix-id`, `svix-timestamp`, `svix-signature` headers), verified in
`apps/users/providers/resend.py` with the standard library only
(`hmac`/`hashlib`/`base64`, the same choice this module already made for the
REST adapter itself) against `RESEND_WEBHOOK_SECRET`. A signature that does
not check out gets `403` and nothing is saved; an unsigned or wrongly signed
request never resurrects data. Outside `DEBUG`, `config/startup_checks.py` refuses
to start with `EMAIL_PROVIDER=resend` and no `RESEND_WEBHOOK_SECRET`, for the
same reason it refuses to start without `RESEND_API_KEY`: silently, bounces
and complaints would never be attributed to anything.

**What each event does** (`apps/users/services/email_suppression.py`):

| Event                                 | Effect                                                                                                                                                    |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `email.bounced`                       | Suppresses the address immediately (`reason=hard_bounce`). Resend limits this event to permanent rejections; there is no separate "soft" `email.bounced`. |
| `email.complained`                    | Suppresses the address immediately (`reason=complaint`). A spam complaint is never treated more leniently than a bounce.                                  |
| `email.delivery_delayed`              | A temporary signal (full mailbox, transient server error), not a bounce by itself. Counted toward the threshold below.                                    |
| `suppression.added` (`origin=manual`) | Suppresses the address if it is not already tracked (`reason=manual`), so a manual addition in Resend's own dashboard is honoured here too.               |
| `suppression.removed`                 | Lifts an existing suppression (sets `released_at`). This is the only way besides Django admin to un-suppress an address.                                  |

**Soft failures escalate after three distinct messages.** Repeated
`email.delivery_delayed` events for **different** `provider_message_id`
values, without a confirmed `email.delivered` between them, within a 30-day
window, suppress the address the same way a hard bounce does
(`reason=repeated_soft_failure`). Retries of the _same_ message's own
delivery attempt do not count more than once - the count is of unresolved
messages, not of events. An address that eventually delivers resets the
streak. (Owner-confirmed starting point, 2026-08-27: the threshold and window
are not derived from real traffic yet and may need revisiting after the
first weeks of pilot use.)

**Enforcement.** `is_suppressed()` is checked immediately before every send:

- in the notification queue (`process_pending_email_deliveries`), a
  suppressed recipient is recorded `skipped` with a reason distinct from "no
  address" or "demo domain";
- in account mail (`send_account_email`), a suppressed recipient raises
  `EmailSuppressedError`, a subclass of `EmailDeliveryError`.

Registration treats `EmailSuppressedError` like any other delivery failure
and answers `503`, because the spec's owner-confirmed decision is that a
brand-new registration on a suppressed address deserves an early, readable
error rather than a silent loop. Password reset and e-mail verification
catch it _separately_ and answer with the same neutral response they already
give for an address with no account at all: answering `503` only when an
account exists would turn the suppression list into an account-existence
oracle, exactly what those two endpoints' neutral responses exist to prevent.

A hard bounce or a complaint blocks **forever**, with no retry limit, until
something releases it. A soft failure keeps being retried until it crosses
the threshold above.

**The SMTP road gets one cheap win, not the full mechanism.** SMTP has no
webhook to receive a DSN on, and building a parser for bounce mail (RFC 3464)
is a separate, much larger decision tied to whether a return-path mailbox
ever exists, and nobody has taken it - deliberately out of scope here. What SMTP does get: `SmtpEmailAdapter.send()` already catches
`SMTPRecipientsRefused`, a synchronous rejection from the same SMTP
conversation, and a **permanent** one (every refused recipient answered with
a 5xx, "550 no such user" being the common case) now also writes an
`EmailSuppression` (`source=smtp_inline`). A transient 4xx (greylisting, a
momentarily full mailbox) does not suppress: `SMTPRecipientsRefused` fires for
both, and an unauthenticated caller can trigger a 4xx against any address
through registration or password reset, so suppressing on it would let one
greylisted attempt block a real address forever. `SMTPSenderRefused` does not
suppress either: that is our own sender address being rejected, not the
recipient's, and suppressing the recipient for a configuration mistake would
be a bug. The suppression table itself is shared across both roads: an
address discovered dead through Resend's webhook stays suppressed if the
installation later switches to `EMAIL_PROVIDER=smtp`.

**What support sees.** Both tables are in Django admin
(`EmailProviderEvent`, `EmailSuppression`) for "why isn't this student
getting reminders", including the ability to lift a suppression by clearing
`released_at`. There is no school-panel or mobile surface for this in the
current scope; a dead address is invisible to school staff today the same
way delivery status always has been, and adding that visibility is a
separate, later change.

## Addresses that are never e-mailed

The demo seed creates dozens of accounts on `drively.com`, a domain nobody
reads. Sending to them would produce a burst of bounces, and a new sending
domain that starts with bounces has its reputation ruined before the first real
message goes out. Those recipients are therefore **skipped, not attempted**.

The list is `NOTIFICATION_EMAIL_BLOCKED_DOMAINS` (comma-separated). Clearing it
means real messages go to addresses nobody reads.

## What each delivery status means

| Status      | Meaning                                                                                                                                                                                                                   |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `pending`   | Waiting for the next run of the command. If `scheduled_at` is in the future it is waiting out a retry, and `error_message` says which attempt failed and why.                                                             |
| `delivered` | The provider accepted the message; `provider_message_id` holds Resend's id, or the `Message-ID` the message went out with over SMTP (Django's backend reports no provider id).                                            |
| `skipped`   | Nothing was attempted, and `error_message` says why (no key, no sender, recipient without an address). Not an error.                                                                                                      |
| `failed`    | Final. Either the provider rejected the message outright, or four attempts (over about an hour for a broken provider, over up to four days for a spent daily quota) all found it unreachable. `error_message` says which. |

## What the message carries

`build_notification_email` in `apps/users/services/email_content.py` builds
the text and HTML bodies with the same builders the account mail uses: the
brand line, the notification's title and message, the link it was created for
as a button (absolute address on `FRONTEND_APP_URL`, `action_label` as its
label, omitted when the row has no link) and a footer naming the preferences
screen that switches the channel off. That module imports nothing from the
transport, which is what lets the queue drain import it at module level while
`apps/users/emails.py` builds the account mail on top of the same adapters.
Both adapters mint the `Message-ID` themselves (`make_msgid` on
`message_id_domain`, the domain of the configured From address, computed once
per adapter): left to Django, the id would carry the container's hostname.
Resend receives it as a custom header; whether the provider keeps it or
rewrites it is the provider's business, and its own id is what the webhook
correlates on.

## Retrying a transient failure (L26-KOM-05)

"Not now" and "not ever" are different answers, and only the first is worth
asking again:

- **5xx** is the provider being briefly broken. The row stays `pending`, the
  attempt counter in `metadata.deliveryAttempts` goes up, and `scheduled_at`
  moves 5, then 15, then 45 minutes out. The fourth failure is final.
- **429** is the provider's daily quota being spent, not a brief hiccup, and it
  will not lift in 45 minutes. This gets its own, much longer wait instead of
  the short ladder above: 24 hours, long enough to land past the provider's
  daily reset regardless of what time of day that reset falls on (owner
  decision, 2026-08-23, `QA-MAIL-005`). It still counts against the same four
  attempts and the same `metadata.deliveryAttempts` counter, so a delivery
  stuck behind a persistent daily limit still reaches a final `failed` state
  rather than retrying forever.
- **Any other 4xx** is about this message: a sender outside the verified domain,
  an invalid address. Waiting does not fix it, so the row fails on the first
  attempt and says what to change.

A message between attempts stays `pending` on purpose. The queue answers "what
still has to go out", and a message waiting five minutes has not failed, it has
not finished. Both the count and the last provider error are on the row
throughout, so a message stuck in retries is never a message that vanished.

The ticker drains this queue every five minutes (`run_scheduled_tasks`), which
is why the first wait is not shorter: a delay the ticker cannot observe is not
a delay.

## Common rejections

**HTTP 403** almost always means one of two things:

- the sender address is not on a domain verified in step 2, or
- the account is still in testing mode, where the provider delivers **only to
  the address that owns the account**. Sending to anyone else is refused.

The delivery row now says this rather than just quoting the status code, because
the status code alone does not tell anyone what to change.

## Changing provider

`apps/users/services/email_delivery.py` talks to an `EmailAdapter`: something
that takes a message and returns an outcome. `SmtpEmailAdapter` goes through
`django.core.mail`, `ResendEmailAdapter` over a plain REST call, no SDK, no
extra dependency.

With `EMAIL_PROVIDER=smtp`, changing provider is **five environment variables
and no diff**, because every provider on the shortlist offers an SMTP relay.
That is the point of the default: the choice of vendor stays reversible while
the queue, the statuses and the command stay unchanged. A vendor whose REST API
buys something the relay does not (a per-message id, a webhook keyed to it) gets
its own adapter class and one branch in `get_email_adapter()`.

## Deliberately out of scope

- **SMS and push.** The delivery model has the channels, but nothing sends on
  them, so the preference screen no longer offers switches for them. A switch
  that promises a channel nobody drains is worse than no switch: the user
  believes they turned something on.
- **Retrying failed messages.** A failed row keeps its reason and waits for a
  human decision. Automatic retry without a backoff policy would hammer a
  provider that is already refusing us.
