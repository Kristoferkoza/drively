# Polish copy catalogue

What an auditor flags in Polish text a person reads, on top of `DESIGN.md` §9.
Two classes: prose that sounds machine-written, and system vocabulary that
reached the screen. A word list finds candidates; the judgement is whether this
sentence, on this screen, tells this person what they need in their own words.

## Where copy lives

JSX text and every attribute a person reads (label, title, description,
placeholder, `aria-label`), toasts, empty states, confirmation dialogs, error
messages including the backend's `detail`, display labels of backend choices,
e-mail subjects and bodies, notification titles, the titles and descriptions
of indexed public pages (they show in search results), and seeded demo content
shown in the UI.

Not copy: comments, logs, test names, management-command output, and an
exception that is caught or replaced before it reaches a screen. Trace a string
to its screen before reporting it; when the path is unclear, report it with
`visible: unsure`.

## A. Prose that sounds machine-written

The Polish tells are formulas and rhythm far more than vocabulary. A sentence
that would fit any product on any screen is the strongest signal.

- **A1. Interchangeable formulas.** Examples:
  `w jednym miejscu`, `zebrane w jednym miejscu`,
  `wszystko, czego potrzebujesz`, `Twoja droga do`,
  `zacznij swoją przygodę`, `na wyciągnięcie ręki`, `kilka kliknięć`.
  Fix: name what this screen lets the person do, or drop the subtitle.
  Report a formula once, with every location.
- **A2. Promotion in a working view.** Examples:
  `Zyskaj`, `Odkryj`, `Przekonaj się`, `łatwo`, `szybko i wygodnie`,
  `bezproblemowo`, `płynnie`, `kompleksowy`, `intuicyjny`, `nowoczesny`,
  `innowacyjny`, `idealny`, `profesjonalny`, `bez wysiłku`.
  The panel and the learner's views state facts; persuasion belongs to the
  public marketing pages only, and even there A1, A3 and A4 apply.
- **A3. Constructions.** The contrast `nie tylko X, ale także Y`; the opener
  `Niezależnie od tego, czy`; the swap `To nie X, to Y`; a question the next
  words answer (`Efekt? ...`); stacked `Dzięki temu`; a triad of adjectives or
  adverbs (`szybko, wygodnie i bezpiecznie`); the openers `Oto`,
  `Pamiętaj, że`, `Warto wiedzieć`, `Co ważne`; the padding `po prostu`,
  `w prosty sposób`, `w łatwy sposób`; `pozwala na` and `umożliwia` where an
  imperative says it (`Umożliwia dodanie` becomes `Dodaj`).
- **A4. Calques from English interfaces.** `Pomyślnie zapisano` becomes
  `Zapisano`; `Upewnij się, że` becomes `Sprawdź, czy`; `Dokonaj płatności`
  becomes `Zapłać`; also `w celu`, `dedykowany`, `zakończona sukcesem`,
  `posiadać` where `mieć` fits, Title Case headings (`Panel Szkoły Jazdy`),
  and `Ups!` in an error.
- **A5. A hyphen standing in for a long dash.** A spaced hyphen between
  clauses keeps the rhythm the long-dash rule removes, for example
  `zajęcia i jazdy - jako kursant i jako instruktor - w jednym miejscu`.
  Use a comma, a colon, parentheses or a full stop. A range (`8–12`) and a
  lone `—` meaning no value are correct.
- **A6. Padding and false promises.** `Nie martw się`, `Spokojnie`, an
  exclamation mark in a working view, emoji in copy, an invented statistic,
  a promise of a result (`egzamin będzie formalnością`), and a claim of
  `zgodność`, `aktualność`, `bezpieczeństwo` or `zweryfikowany` without
  evidence and a date. Copy that promises what the product does not give is
  the most serious finding in this class.
- **A7. Gendered address.** `Jesteś gotowy?` or `Zalogowany jako` said to
  every user, and a past-tense verb after a person's name
  (`{imię} zarezerwował`). Use a form that fits everyone (`Możesz zaczynać`,
  `Rezerwacja jazdy: {imię}`).

## B. System vocabulary on screen

- **B1. System words, in every inflection.** Examples: `serwer`, `token`,
  `sesja` (meaning the sign-in), `rekord`, `slot`, `moduł`, `ID` and
  `identyfikator` (unless the person has to quote it, like a payment
  reference), `parametr`, `konfiguracja`, `synchronizacja`, `walidacja`,
  `dane wejściowe`, `endpoint`, `API`, `backend`, `cache`, `webhook`,
  `checkout`, `provider`, `payload`, `support`. Polish inflection defeats a
  word-boundary check: `serwerem` and `tokenu` pass a regular expression
  written for `serwer` and `token`.
- **B2. Raw values.** An HTTP status or `statusText`, an enum value
  (`SCHEDULED`, `pending`), a permission key, an English word, `null`,
  `undefined`, `NaN`, `[object Object]`, an ISO date, a UUID, a decimal point
  where Polish uses a comma (`0.0-1000.0`), and a plural that ignores the
  number (`5 odwołane jazdy`).
- **B3. An error that describes the system.** Per `DESIGN.md` §9 an error says
  what happened, what was kept and what to do next. A bare
  `Wystąpił nieoczekiwany błąd` says none of it.
- **B4. Implementation names.** `entitlement`, `settlement`, `provider event`
  and their literal Polish translations, a module name used as a heading
  (`DESIGN.md` §6: a heading names the result or the object), and one concept
  under several names across screens.

## C. Not findings

- The driving-school world's own words are the user's language: `kursant`,
  `jazda`, `PKK`, `OSK`, `kat. B`, `WORD`, `egzamin wewnętrzny`, `CEPiK`,
  `profil kandydata na kierowcę`. So are `PDF`, `SMS`, `e-mail`, `link`, `kod`.
- Wording in legal documents (regulations, privacy policy, refund policy) may be
  required by law; report only a technical leak there.
- Capitalised `Twój` and `Ty` is the product's convention; flag only an
  inconsistency within one screen.
- Strings a person never sees, listed under "Where copy lives".
- The `description` of a signed-in page (`privatePageMetadata`, `robots:
  noindex` in `apps/web/src/lib/seo/metadata.ts`): no search result and no
  screen shows it.
- A passive success toast (`Egzamin został dodany.`): correct Polish and the
  product's dominant form; the calque is `pomyślnie`, not the passive.
- A fix that adds a fact the code does not guarantee. A clause like
  `Nic nie zostało pobrane` or `Dane zostały w formularzu` belongs only where
  the code path proves it; elsewhere the next step alone
  (`Spróbuj ponownie za chwilę`).

A module switched off in the pilot (online payments, the marketplace flag)
keeps its findings one severity lower.

## Severity

- `P1`: a technical leak or misleading text on a frequent screen or on an error
  path a person meets (an HTTP code, an enum value, `token`), or copy that
  promises what the product does not give.
- `P2`: a formula repeated across screens, a calque, system vocabulary on a
  secondary screen, an error without a next step.
- `P3`: a single stylistic tic.
