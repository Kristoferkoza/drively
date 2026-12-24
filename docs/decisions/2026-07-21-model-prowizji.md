# ADR: model prowizji i przepływ pieniędzy w marketplace

Data: 2026-07-21. Status: **przyjęte**.

> Marketplace, checkout i prowizja są w kodzie, ale domyślnie wyłączone flagą
> (`PRODUCT.md` §13). Płatności działają na dostawcy demonstracyjnym, żadna
> prawdziwa transakcja nigdy przez Drively nie przeszła.

## Kontekst

Wyszukiwarka szkół prowadzi do zakupu kursu, więc kod musi wiedzieć, kto jest
sprzedawcą, od czego liczy się prowizja i co dzieje się z nią przy zwrocie. Bez
tej decyzji trzy moduły (oferty, zamówienia, rozliczenia szkoły) liczyłyby tę
samą kwotę na trzy sposoby.

Dwa fakty z branży ograniczają wybór: kurs prawie nigdy nie jest opłacany jednym
przelewem (standardem jest zaliczka i raty), a przyjmowanie na własny rachunek
pieniędzy należnych szkole jest usługą płatniczą, która wymaga zezwolenia.

## Decyzja

1. **Baza i stawka.** Prowizja to 5% pełnej ceny kursu z oferty, pobierane w
   całości z zaliczki. Późniejsze raty nie są obciążone. Jedynym źródłem stawki
   jest `PRODUCT.md` §2, a `apps/payments/constants.py` ma się z nim zgadzać;
   pilnuje tego `scripts/claude/validate-commission-rate.mjs`.
2. **Checkout sprzedaje zaliczkę, nie pełną cenę.** Szkoła ustala jej wysokość,
   a zaliczka nie może być niższa od prowizji. Raty prowadzi panel szkoły.
3. **Sprzedawcą kursu jest szkoła**, Drively jest pośrednikiem. Checkout mówi o
   tym przed płatnością.
4. **Pieniądze rozdziela u źródła operator płatności** z produktem dla platform.
   Drively nie przechowuje środków szkoły i nie wykonuje za nią przelewów.
5. **Zwroty.** Odstąpienie w ciągu 14 dni i anulowanie przez szkołę korygują
   prowizję w tej samej proporcji co zwrot. Rezygnacja kursanta po tym terminie
   idzie według regulaminu szkoły i prowizji nie cofa.
6. **Obciążenie zwrotne** cofa podział płatności i koryguje prowizję tym samym
   mechanizmem co zwrot.
7. **Nieopłacona sesja checkoutu wygasa po 30 minutach** i niczego nie rezerwuje.
   Miejsce przydziela dopiero opłacona zaliczka.

## Odrzucone

- **Opłata za kontakt.** Szkoła płaciłaby niezależnie od skutku, a spór o jakość
  kontaktu trafiałby do platformy.
- **Procent od wszystkich wpłat.** Wymagałby przepuszczenia gotówki przez system,
  więc zachęcałby do zaniżania ewidencji w panelu.
- **Pełna cena w checkoucie.** Nie odpowiada temu, jak branża przyjmuje pieniądze,
  i maksymalizuje kwotę zwrotów.

## Skutki w kodzie

- `apps/payments` trzyma katalog cen, zamówienia, uprawnienia do treści i konto
  sprzedawcy. Moduł szkół nie liczy prowizji.
- Konto sprzedawcy ma wyłącznik: szkoła bez zatwierdzonego konta nie sprzeda
  kursu, a jej własna edycja danych nie zdejmuje blokady.
- Powrót przeglądarki od operatora nie potwierdza płatności. Robi to wyłącznie
  zweryfikowany webhook.
