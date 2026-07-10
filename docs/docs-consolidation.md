# Plan konsolidacji dokumentacji (praca w toku)

## Problem

W czasach dwoch osobnych repo (`drively-frontend`, `drively-backend`)
dokumentacja domenowa byla kopiowana do obu repo, po czym sie rozjezdzala.
Po migracji do monorepo mamy dwa drzewa docs z realna duplikacja tych samych
tematow - raz od strony FE, raz od strony BE.

## Model docelowy

Dla kazdej zduplikowanej domeny: **jedna narracja domenowa / reguly biznesowe w
`docs/domain/<temat>.md`** (przekrojowo), a szczegol implementacyjny zostaje przy
aplikacji (`apps/web/docs/...`, `apps/backend/docs/...`) i linkuje do wspolnego
dokumentu. Cel: jedno zrodlo prawdy dla "co i dlaczego", per-app dla "jak
zrobione".

**To NIE jest zwykly `git mv`.** Kazda para trzyma inne detale pod wspolnym
tytulem (FE: trasy/serializacja UI; BE: serializery/serwisy). Scalanie robimy
per-domena, czytajac oba ciala i wydzielajac czesc wspolna - slepy merge
zgubilby polowe implementacyjna. Dlatego: **przyrostowo, jedna domena = jeden
PR.**

## Inwentarz duplikacji (do scalenia)

### Ta sama nazwa pliku w obu drzewach (najsilniejszy sygnal)
| Temat | Frontend | Backend |
|---|---|---|
| driver-zone (najwieksza duplikacja, ~38 KB po obu stronach) | `apps/web/docs/driver-zone.md` | `apps/backend/docs/driver-zone.md` |
| device-handoff | `apps/web/docs/device-handoff.md` | `apps/backend/docs/device-handoff.md` |
| payments | `apps/web/docs/payments.md` | `apps/backend/docs/payments.md` |
| notifications | `apps/web/docs/notifications.md` | `apps/backend/docs/notifications.md` |
| public-school-search | `apps/web/docs/public-school-search.md` | `apps/backend/docs/public-school-search.md` |
| school-lessons | `apps/web/docs/school-lessons.md` | `apps/backend/docs/school-lessons.md` |
| school-settings | `apps/web/docs/school-settings.md` | `apps/backend/docs/school-settings.md` |
| profile-preferences **[ZROBIONE - pilot 2026-07-10]** | `apps/web/docs/profile-preferences.md` | `apps/backend/docs/profile-preferences.md` |
| course-documents | `apps/web/docs/course-documents.md` | `apps/backend/docs/documents.md` |
| reviews (BE ma podwojnie) | `apps/web/docs/school-reviews.md` | `apps/backend/docs/school-reviews.md` + `reviews.md` |

### Ta sama domena, rozna nazwa (FE `school-X` <-> BE goly rzeczownik)
| Temat | Frontend | Backend |
|---|---|---|
| exams | `school-exams.md` | `exams.md` (+ `course-exams.md`) |
| availability | `school-availability.md` | `availability.md` |
| finances | `school-finances.md` | `finances.md` |
| vehicles | `school-vehicles.md` | `vehicles.md` |

### Backlogi
| Temat | Frontend | Backend |
|---|---|---|
| school-operations | `apps/web/docs/backlog/school-operations.md` | `apps/backend/docs/backlog/school-operations.md` |
| seed-and-demo-data | `apps/web/docs/backlog/seed-and-demo-data.md` | `apps/backend/docs/backlog/seed-and-demo-data.md` |
| driver-zone | `apps/web/docs/backlog/driver-zone.md` | `apps/backend/docs/backlog/driver-zone.md` |
| payments | `apps/web/docs/backlog/payments.md` | `apps/backend/docs/payments-backlog.md` |

## Przekrojowe do przeniesienia (nie duplikaty, po prostu nie sa app-specific)

- **ADR-y:** `apps/backend/docs/decisions/0001-school-modules.md` -> `docs/decisions/`. Jedyny dom ADR-ow, z natury przekrojowe. Bezpieczny, wartosciowy pierwszy ruch.
- **Architektura fe+be:** `apps/backend/docs/architecture.md` mowi wprost o "Django backend + Next.js frontend" - kandydat na `docs/architecture.md` (z per-app dodatkami linkujacymi tu).
- **Roadmapa / launch produktu:** `apps/web/docs/backlog/{platform-roadmap,warsaw-launch,research-driven-next-features,landing-and-discovery}.md`.

## NIE ruszamy (zostaje app-specific)
- Backend: `backend.md`, `environment.md`, `permissions.md`, `testing.md` (pytest), `payments-admin-*.md`, `theory-question-import.md`, `backlog/real-school-*.md` (15 plikow danych seed), `superpowers/plans/`.
- Frontend: `date-picker.md`, `time-input.md`, `static-table.md`, `forms-and-actions.md`, `conditional-rendering.md`, `school-panel-patterns.md`, `auth-flows.md`, caly `superpowers/` (plany, specs, audyty, `night-shift-log.md` jako archiwum).
- `architecture.md` / `testing.md` maja te same nazwy, ale sa **genuinnie per-app** - nie scalac.

## Luka do stworzenia (nie przeniesienia)
- **RODO / prawne:** nie istnieje dedykowany dokument privacy/regulamin/RODO nigdzie (tylko wzmianki w `auth-flows.md`, `payments.md`). Backlog ma strefe `PRAWO`. Utworzyc `docs/legal/` gdy ruszy temat go-live.

## Kolejnosc realizacji (przyrostowo)
1. ~~`docs/decisions/` - przenies ADR~~ **[ZROBIONE 2026-07-10]** - `0001-school-modules.md` przeniesiony do `docs/decisions/`, link w `apps/backend/docs/README.md` zaktualizowany i dodany do indeksu `docs/README.md` (backend `CLAUDE.md` nie linkowal ADR bezposrednio).
2. `driver-zone` - najwieksza i najczystsza duplikacja; dobry wzorzec scalania na reszte.
3. Backlogi (4 pary) - scalic w `docs/` lub wskazac jedno zrodlo; to najprostsze tresciowo.
4. Reszta par domenowych - jedna domena = jeden PR, po obejrzeniu obu cial.

Przy kazdym scaleniu: zaktualizuj oba indeksy README (`apps/web/docs`,
`apps/backend/docs`) i wszystkie linki krzyzowe do przeniesionego pliku.

## Wzorzec (pilot 2026-07-10)

`profile-preferences` zrobione jako pierwsze, na wzor dla reszty:
`docs/domain/<temat>.md` trzyma narracje przekrojowa (co to jest, zestaw pol,
kontrakt API, niezmienniki miedzy-aplikacyjne), a `apps/web/docs` i
`apps/backend/docs` zostaja przyciete do detalu implementacyjnego + link do
wspolnego dokumentu. Ta para potwierdzila zalozenie: pliki byly **komplementarne,
nie identyczne** (FE trzymal strone / optimistic nav / schemat Zod, BE model /
serializer / selektor), wiec slepy `git mv` albo blind-merge zgubilby polowe. Dla
duzych par (`driver-zone` 38 KB x2, `payments` 27+42 KB, `school-lessons`,
backlog `school-operations`) trzymamy sie tego samego, ale kazda = osobny PR.
