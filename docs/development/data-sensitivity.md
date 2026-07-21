# Klasyfikacja wrażliwości danych (`data_sensitivity`)

Warstwa obronna **dodatkowa** do izolacji tenanta i bramek modułów, nigdy
zamiast nich. Kolejność sprawdzeń jest stała:

1. **Scope tenanta** decyduje, które wiersze w ogóle istnieją dla podmiotu.
2. **Bramka `view` modułu** decyduje, czy sekcja panelu się otwiera.
3. **Klasyfikacja** decyduje, czy wrażliwe kolumny *już widocznego* wiersza są
   czytelne.

Klasyfikacja nie zastąpi żadnego z dwóch pierwszych kroków. Jeśli zapytanie nie
filtruje po szkole, żaden tag tego nie naprawi.

## Tag to nie sprawdzenie

To jest cała idea rozdzielenia (`L26-ABAC-03`):

- **Tag** mówi, *czym* jest dana. Siedzi na encji albo na polu.
- **Polityka** mówi, *kto* może to przeczytać. Jest jedna:
  `can_read_sensitivity(membership, sensitivity, module=...)` w
  `apps/backend/apps/schools/sensitivity.py`.

Dzięki temu dodanie nowego wrażliwego pola to **otagowanie go**, a nie edycja
kilkunastu bramek uprawnień z nadzieją, że żadnej się nie przeoczyło.

## Cztery poziomy

| Poziom | Co obejmuje | Kto czyta |
|---|---|---|
| `PUBLIC` | profil publiczny szkoły, oceny | każdy, kogo wpuściła bramka modułu |
| `OPERATIONAL` | postęp kursu, jazdy, kalendarz | każdy, kogo wpuściła bramka modułu |
| `PERSONAL` | PKK, orzeczenia lekarskie, numery dokumentów | `is_office`, `is_owner` **albo** `view` modułu, do którego dana należy |
| `FINANCIAL` | kwoty, rozliczenia, wynagrodzenia | wyłącznie `finances:view` |

`OPERATIONAL` i `PUBLIC` nie dokładają drugiej bramki — i to właśnie czyni dwa
pozostałe poziomy znaczącymi. Gdyby wszystko było wrażliwe, nic by nie było.

**Nie ma osobnego atrybutu `can_view_personal`.** Jedna flaga więcej, której
nikt nie ustawia poprawnie, jest gorsza niż użycie tych, które już działają.

## Gdzie mieszka tag

**Cała encja** — atrybut klasy na modelu:

```python
class CoursePayment(models.Model):
    data_sensitivity = DataSensitivity.FINANCIAL
```

Świadomie **nie kolumna w bazie**. Wartość jest własnością *typu*, identyczną w
każdym wierszu — kolumna przechowywałaby tę samą stałą milion razy i zapraszała
do edytowania jej per wiersz, a to dokładnie ten sposób, w jaki klasyfikacja
przestaje cokolwiek znaczyć.

Otagowane dziś: `CoursePayment` (`FINANCIAL`), `CourseDocument` i
`CourseDocumentAttachment` (`PERSONAL`).

**Encja mieszana** (np. kursant, gdzie postęp jest operacyjny, a numer dokumentu
osobowy) — mapa `{pole: poziom}` i `readable_fields()` w presenterze:

```python
visible = readable_fields(membership, {
    "progress": DataSensitivity.OPERATIONAL,
    "paid_amount": DataSensitivity.FINANCIAL,
}, module="students")
```

## Domyślnie nieszkodliwie, ale fail-closed przy błędzie

Encja bez tagu czyta się jako `OPERATIONAL` — inaczej każdy nowy model byłby
wyciekiem albo blokadą. Natomiast **nieznany poziom i brak membershipu czytają
się jako brak dostępu**: literówka w klasyfikacji nie może cicho otworzyć danych.

## Czego ta warstwa jeszcze nie robi

Egzekucja pułapu eksportu (`can_export_data`: „wolno eksportować do poziomu
≤ X", a payload eksportu przechodzi przez tę samą politykę) należy do kolejnego
slice'a `L26-ABAC-03`. Do tego czasu eksporty są chronione wyłącznie swoimi
dotychczasowymi bramkami uprawnień.
