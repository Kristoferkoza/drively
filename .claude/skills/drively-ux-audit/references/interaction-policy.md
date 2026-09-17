# Interaction policy

The audit runs against the local development database, which the run reseeds.
That makes most actions safe to try and some still not: an action that leaves
the machine, or that breaks the persona the next chunk signs in as, costs more
than the finding it could produce. The packet says which tiers a chunk may use.

## Tiers

**T0, read (every chunk).** Navigate, switch tabs, sort, filter, search, page,
open every dialog, sheet, popover and menu, and close it without confirming.
Submitting an empty or invalid form to read the validation is T0.

**T1, reversible (every chunk).** Create, edit or toggle only on records the
audit made itself, named `UX-AUDYT <run>` (a title, a note, a vehicle name), and
undo or delete them before the chunk ends. Editing a persona's own profile fields
that are not identity (photo, preferences, notification choices) counts here if
you set them back.

**T2, irreversible (mutating chunks only).** Confirm cancel, reject, delete,
close, archive, issue, settle and similar actions to judge the state after them.
- One instance per action type per chunk; a second one teaches nothing new.
- On background synthetic records, never on a record a demo persona depends on
  (the persona's own course, lesson, proposal or instructor assignment), unless
  the packet is a handoff that names it.
- Report every one under `MUTATIONS`, and `MUTATED: yes`, so the orchestrator
  reseeds before the next chunk.

**T3, forbidden (always).**
- An e-mail address outside the demo domain, anywhere: invitations, password
  reset, registration, contact fields. Use `ux-audyt-<run>@` plus
  `DEMO_EMAIL_DOMAIN` when a form needs one.
- Sending an invitation or a message when you cannot see that the recipient
  address is in the demo domain.
- Changing a demo persona's password, e-mail, consents, or deleting the account.
- Social sign-in, starting or continuing a payment, following any redirect to
  another host.
- Changing the school slug or anything that renames the school for every
  persona after you.
- Real personal data of any kind; invent obviously fictitious values.

When the run's preflight found real e-mail or payment delivery, every action
that sends an e-mail or opens a payment is T3 for the whole run, whatever the
packet says. The orchestrator writes that into each packet.

## Browser session per chunk

1. `browser_close` first, so no cookie survives from the previous persona.
2. Resize to the packet's viewport.
3. Sign in through `/logowanie` (skip for `anonymous`). Always `localhost`,
   never `127.0.0.1`: the app does not hydrate from the other origin.
4. Prove hydration: a client control responds. If not, stop with
   `STATUS: env-error` and no candidates.
5. A redirect to `/limit-zapytan` stops the chunk with `STATUS: RATE_LIMITED`;
   the orchestrator restarts the redis container and reruns the chunk.
6. `browser_close` at the end.

## Native browser dialogs

A native `confirm()` or `alert()` blocks the page. Answer it with
`browser_handle_dialog` right away, following the tier rules above: dismiss it
in T0 and T1, accept it only in T2.
