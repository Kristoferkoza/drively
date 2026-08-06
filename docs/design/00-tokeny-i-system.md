# System wizualny Drively — tokeny i fundament (iteracja 1)

Status: **propozycja do akceptacji właściciela** (sesja projektowa 2026-07-21).
Referencja wizualna: [`system.html`](system.html) — samodzielny plik, otwórz w
przeglądarce (działa bez aplikacji i offline; fonty Archivo/Manrope leżą obok w
`fonts/`).

Wejścia: [audyt designu](../audits/2026-07-21-audyt-designu.md),
[spec tożsamości](../backlog/design/00-spec-tozsamosc-wizualna.md),
`DESIGN.md` §5.

> **Uwaga (2026-08-06).** Ten dokument jest zapisem propozycji z sesji
> 2026-07-21 i **nie jest już 1:1 z `apps/web/src/app/globals.css`**. Część
> propozycji nie została przyjęta w tym kształcie: role `--type-*` nigdy nie
> powstały (kod ma `--text-*`), `--radius-xl` 24 px został usunięty,
> `--shadow-card` i `--shadow-sm` wyzerowane, a `--accent-glow` wycofany
> 2026-07-27. Źródłem prawdy o tokenach jest `globals.css` i `DESIGN.md` §5.

## 1. Ramy (niepodlegające negocjacji)

- Niebieski `#0E6CCA` (`--blue-600`) zostaje kolorem głównym.
- Oba motywy (jasny + ciemny) zostają i są równoprawne.
- To ewolucja istniejącej tożsamości, nie rebrand: **zero nowych kolorów,
  te same promienie, te same kroje**.
- Web używa wyłącznie `font-normal` (400) i `font-bold` (700).

## 2. Teza kierunku (propozycja reguły pozytywnej do `DESIGN.md` §5)

> Drively wygląda tak: **spokojna, biurowa precyzja na biało-niebieskim
> kontraście tablicy „L"** — kwadratowe sygnały (markery statusów, awatary,
> segmenty postępu), Archivo pracuje na nagłówkach i liczbach, Manrope niesie
> treść, a w ciemnym motywie akcent **świeci, nie przygasa** — jak
> podświetlana tablica „L" nocą.

Motyw jest przełożeniem, nie ilustracją: nigdzie nie rysujemy tabliczki,
nigdzie kwadrat sam nie niesie znaczenia.

## 3. Typografia — role (NOWE tokeny ról, zero nowych krojów)

Odpowiedź na `[DS-02]`: Archivo przestaje być krojem „tylko od `CardTitle`" i
dostaje jawne role także w panelu i na stronie publicznej.

| Token roli | Krój / waga | Rozmiar / interlinia | Zastosowanie |
|---|---|---|---|
| `--type-screen` | Archivo bold | 32 px / 1.15 | tytuł ekranu (jeden na ekran) |
| `--type-object` | Archivo bold | 24 px / 1.2 | tytuł obiektu: nazwisko kursanta, nazwa szkoły |
| `--type-section` | Archivo bold | 20 px / 1.3 | tytuł sekcji / karty |
| `--type-metric` | Archivo bold | 32 px / 1.1 + `tabular-nums` | liczby „hero" w kafelkach |
| `--type-body` | Manrope 400 | 16 px / 1.5 | treść robocza |
| `--type-support` | Manrope 400 | 14 px / 1.5 | tekst pomocniczy, opisy |
| `--type-label` | Manrope bold | 12 px / 1.5 | etykiety pól, nagłówki tabel, eyebrow — **nieprzyjęte**: kod ma Archivo 10 px / `letter-spacing: 0.11em` / 700 (`--text-label`) |

Zasady:

- Limit z `DESIGN.md` §5: maksymalnie **dwie role display** (screen + object
  albo screen + section) na jednym ekranie; reszta to Manrope.
- `tabular-nums` jest **obowiązkowe** dla kwot, godzin, sald i osi czasu
  (utility `.tabular`, NOWE) — kolumny liczb przestają „skakać".
- Roboto: wyłącznie przyciski social; jeśli nie ma innych użyć — kandydat do
  wycięcia z bundle'a (decyzja przy implementacji `DS-02`).

## 4. Kolor — bez zmian, plus jeden token ciemnego motywu

Paleta, semantyka (`--background`, `--surface`, `--muted`, `--border`,
statusy, tabela, sidebar, wykresy) i wartości OKLCH pozostają dokładnie takie
jak w `globals.css` — mockup ich nie modyfikuje.

Jedyny nowy token — `--accent-glow` (NOWE), odpowiedź na `[DS-03]`
„w ciemnym motywie motyw świeci, a nie przygasa":

| Token | Motyw jasny | Motyw ciemny |
|---|---|---|
| `--accent-glow` | zwykły ring `oklch(0.5351 0.1661 254.4 / 0.45)`, bez poświaty | ring z poświatą: `0 0 0 4px oklch(0.68 0.145 254.4 / 0.6), 0 0 16px 2px oklch(0.68 0.145 254.4 / 0.35)` |

Zastosowanie wyłącznie dla stanów **focus i aktywny** (ring, aktywna pozycja
nawigacji, bieżący segment postępu). Nie jest cieniem dekoracyjnym i nie
buduje hierarchii — to semantyczne „podświetlenie tablicy nocą", zdefiniowane
raz, żeby nie powstawały lokalne hacki.

Przypomnienie zasad `DESIGN.md` §5 (obowiązują w mockupach): czerwień tylko
dla błędu/ryzyka/destrukcji; kolor nigdy nie jest jedynym nośnikiem statusu;
bez hover lift, blur i gradientów jako hierarchii.

## 5. Spacing, promienie, elewacja — dokumentacja stanu (bez zmian)

- **Spacing:** skala 4 px (4 / 8 / 12 / 16 / 24 / 32 / 48). Panel = gęsto
  („biurowa precyzja"), powierzchnia publiczna = oddech wokół ceny i CTA.
- **Promienie:** `--radius-sm` 4 px, `--radius-md` 8 px (przyciski, inputy,
  badge), `--radius-lg` 16 px (karty), `--radius-xl` 24 px. Markery motywu
  „L" używają 2–3 px — kwadrat ma zostać kwadratem.
- **Cienie:** `--shadow-card` (spoczynek), `--shadow-sm` (przyciski),
  `--shadow-lg` (popovery). Hierarchię niesie krawędź + tło, nie cień.

## 6. Motyw sygnaturowy: tablica „L" (`DS-03`)

Trzy przełożenia, stosowane konsekwentnie w miejscach wysokiej widoczności —
i nigdzie indziej:

1. **Kwadrat zamiast kropki.** Markery statusów (10×10 px, promień 2 px),
   awatar/placeholder szkoły i inicjały osób jako kwadrat z grubym obrysem
   lub wypełnieniem, wskaźnik aktywnej pozycji nawigacji. Tam, gdzie dziś są
   okrągłe kropki i kółka.
2. **Świecenie w ciemności.** `--accent-glow` na focus/aktywnych elementach
   w motywie ciemnym (patrz §4).
3. **Postęp jako segmenty.** Pasek postępu kursu to seria kwadratowych
   segmentów = godzin jazd (wypełniony / bieżący / pozostały), u kursanta,
   na karcie kursanta i w hero profilu szkoły. Zawsze z tekstową etykietą
   („17 z 30 godzin") — segmenty nigdy nie są jedynym nośnikiem.

Zakazy: motyw nie niesie znaczenia sam; nie jest dosłowną ilustracją
tabliczki; nie łamie zakazów §5; działa przy `prefers-reduced-motion`
(świecenie jest statyczne, bez animacji).

## 7. Cztery stany + brak uprawnienia jako osobny wzorzec (`DS-04`)

Każda sekcja ma loading / empty / error / data. Dodatkowo **forbidden ≠
empty**: brak uprawnienia mówi, czego dotyczy, jaka rola ma dostęp i dokąd
wrócić — nigdy „brak danych". Wzorce wizualne wszystkich pięciu stanów są w
`system.html` (sekcja „Stany widoku").

## 8. Mapowanie na backlog

| ID | Co ta iteracja wnosi |
|---|---|
| `DS-01` | materiał wariantu kierunku (teza §2 + referencja wizualna) — wybór należy do właściciela |
| `DS-02` | skala ról typograficznych §3 + utility `tabular-nums` |
| `DS-03` | motyw „L" §6 + token `--accent-glow` |
| `DS-04` | wzorce empty/forbidden/error z `system.html` |
| `DS-07` | kwadratowe markery statusów spójne z systemem badge |
| `DS-08` | każda nowość ma jawną definicję tokenu → do testu parytetu web↔mobile |

## 9. Do decyzji właściciela (iteracja 1)

1. Teza kierunku (§2) — akceptacja jako baza dalszych ekranów?
2. Kwadratowe markery i awatary — czy motyw jest czytelny, nie nachalny?
3. Świecenie w dark (`--accent-glow`) — dobra intensywność?
4. Segmentowy postęp — czytelny jako godziny jazd?
5. Rola Archivo w panelu (nagłówki + liczby) — za dużo / za mało?
