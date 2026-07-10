# Drively - dokumentacja projektowa

Wspolny katalog dokumentacji dla monorepo. Powstal po polaczeniu dawnych repo
`drively-frontend` i `drively-backend` w jedno - wczesniej dokumentacja
przekrojowa (domena, architektura, decyzje) byla kopiowana do obu repo i sie
rozjezdzala. Ten katalog jest jednym miejscem na tresci dotyczace **calego
produktu**, a nie pojedynczej aplikacji.

## Co gdzie trzymamy

| Rodzaj dokumentu | Miejsce |
|---|---|
| Przekrojowe: domena / reguly biznesowe, architektura fe+be, ADR-y, roadmapa produktu, slownik pojec, RODO / prawne | **`docs/` (ten katalog)** |
| Specyfika frontendu: konwencje komponentow, wzorce formularzy, flow auth po stronie web, plany / specs UI | `apps/web/docs/` |
| Specyfika backendu: warstwy i reguly importow, permissions, testy pytest, dane seed | `apps/backend/docs/` |

Zasada: **narracja domenowa / regula biznesowa = przekrojowa (tu); szczegol
implementacyjny konkretnej aplikacji = przy tej aplikacji.** Dokument "jak dziala
domena X" trafia tu; "jak X jest zaimplementowane w web / backend" zostaje przy
appce. `apps/backend/docs/README.md` pozostaje indeksem domenowym backendu,
`apps/web/docs/README.md` - indeksem frontendu.

## Spis

- [Plan konsolidacji dokumentacji](docs-consolidation.md) - inwentarz duplikacji fe<->be i strategia scalania (praca w toku, robimy przyrostowo).
- [Plan majorow zaleznosci](major-upgrades.md) - sekwencja osobnych, zweryfikowanych PR-ow: lucide -> eslint -> recharts -> typescript.
- [Granice modulow Nx](nx-module-boundaries.md) - jak wlaczyc egzekwowanie granic przy pierwszej `libs/shared/*`.

## Decyzje architektoniczne (ADR)

- [ADR 0001: Split school modules by domain](decisions/0001-school-modules.md) - podzial modulow szkoly wg domeny i warstwy (przekrojowy: dotyczy backendu i frontendu).

## Domena (przekrojowo)

Wspolna narracja domenowa; szczegol implementacyjny zostaje przy aplikacjach i linkuje tu.

- [Profile preferences](domain/profile-preferences.md) - preferencje powiadomien i UI uzytkownika: zestaw pol, kontrakt API i regula przekrojowa (widocznosc sekcji nauki).

## Konwencje

- Bez dlugich myslnikow (em / en dash) - zawsze zwykly `-` (spojnie z reszta dokumentacji produktu).
- Dokumenty datowane (plany, audyty) prefiksuj `YYYY-MM-DD-`.
