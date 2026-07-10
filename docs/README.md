# Drively - dokumentacja projektowa

Jedno drzewo dokumentacji dla monorepo (powstalo po polaczeniu dawnych repo
`drively-frontend` i `drively-backend`). Cala dokumentacja mieszka tutaj, w
`docs/` - katalogi aplikacji (`apps/web`, `apps/backend`) trzymaja wylacznie kod.

## Co gdzie trzymamy

| Rodzaj dokumentu | Miejsce |
|---|---|
| Dokumentacja frontendu (konwencje, wzorce, domena web) | [`docs/web/`](web/README.md) |
| Dokumentacja backendu (warstwy, permissions, testy, domena) | [`docs/backend/`](backend/README.md) |
| Decyzje architektoniczne (ADR) | [`docs/decisions/`](decisions/) |
| Przekrojowe plany produktowe / techniczne | ten katalog (`docs/`) |

## Indeksy aplikacji

- [Dokumentacja frontendu](web/README.md)
- [Dokumentacja backendu](backend/README.md)

## Decyzje architektoniczne (ADR)

- [ADR 0001: Split school modules by domain](decisions/0001-school-modules.md) - podzial modulow szkoly wg domeny i warstwy (przekrojowy: dotyczy backendu i frontendu).

## Plany

- [Plan majorow zaleznosci](major-upgrades.md) - status i warunki bumpow: lucide i recharts scalone, eslint 10 oraz TS 7 zaparkowane.
- [Granice modulow Nx](nx-module-boundaries.md) - jak wlaczyc egzekwowanie granic przy pierwszej `libs/shared/*`.

## Znane uproszczenia

- Dokumentacja domenowa frontendu i backendu miejscami opisuje ten sam temat z dwoch stron (np. `driver-zone`, `payments`, `notifications`). Swiadomie **nie scalamy** jej w jedno - to komplementarne perspektywy (web: UI / trasy; backend: modele / serializery). Temat zdepriorytetyzowany.

## Konwencje

- Bez dlugich myslnikow (em / en dash) - zawsze zwykly `-` (spojnie z reszta dokumentacji produktu).
- Dokumenty datowane (plany, audyty) prefiksuj `YYYY-MM-DD-`.
