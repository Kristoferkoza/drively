# Zgłoszenia do zespołu Drively

Z każdej powierzchni produktu (panel na webie, publiczna strona, aplikacja
mobilna) można zgłosić problem, bez konta i bez zalogowania również.
Zgłoszenie niesie automatycznie dołączony kontekst: wersję aplikacji, bieżącą
trasę, konto zgłaszającego (jeśli jest zalogowany) i identyfikator
korelacyjny ostatniego żądania, żeby zespół nie musiał prosić o powtórzenie
tych informacji.

## Kto może zgłosić

- Zalogowany użytkownik webu i aplikacji mobilnej: konto jest przypisane
  automatycznie, adres kontaktowy jest opcjonalny. W webie pole „E-mail do
  odpowiedzi (opcjonalnie)” jest wypełnione adresem konta i można go zmienić.
- Gość: adres e-mail jest wymagany, bo bez niego nie da się odpowiedzieć.

O tym, czy formularz pyta o e-mail, decyduje sesja, a nie ekran: zalogowana
osoba na publicznej stronie nie musi go podawać, a gość na stronie logowania
musi. Na telefonie, gdzie stopki panelu nie ma, „Zgłoś problem” jest w arkuszu
„Więcej” dolnego paska.

Zgłoszenie działa niezależnie od bramki akceptacji regulaminu: osoba, którą ta
bramka blokuje, musi mieć jak zgłosić właśnie tę blokadę.

Po wysłaniu web i aplikacja mobilna obiecują to samo: „Odpowiemy w ciągu 2 dni
roboczych.”.

## Gdy coś pójdzie nie tak

Komunikaty błędów w webie nie mówią o serwerze ani o administratorze. Zapasowy
komunikat akcji brzmi „Coś poszło nie tak po naszej stronie. Spróbuj ponownie
za chwilę.”, a dymek błędu dopisuje „Jeśli to się powtarza, napisz do nas.”
(stałe w `apps/web/src/lib/errors.ts`). Strona błędu ma nagłówek „Coś poszło
nie tak po naszej stronie” i przycisk „Napisz maila”. Sekcja panelu, której
nie udało się załadować, podpowiada ponowienie, odświeżenie strony albo
wiadomość do nas. Obie mówią „Numer błędu”, a strona błędu wkleja go do treści
maila, żeby zespół mógł znaleźć przyczynę w logach.

## Gdzie trafiają zgłoszenia

Wszystkie zgłoszenia trafiają do jednego miejsca widocznego dla zespołu
Drively, czyli panelu administracyjnego Django (`/admin/`), nie do panelu szkoły
ani panelu kursanta. Osoba z zespołu oznacza zgłoszenie jako w obsłudze, co
zapisuje czas pierwszej odpowiedzi (tylko raz, kolejne oznaczenia go nie
nadpisują).

## Ochrona przed nadużyciem

Publiczny endpoint ma dwa niezależne limity: ogólny wolumen na źródłowy
adres (uwzględniający, że serwerowe renderowanie oznacza wspólny adres dla
wielu gości) oraz limit per adres kontaktowy, żeby jeden adres nie mógł
zalać skrzynki.

## Retencja

Zgłoszenie jest usuwane po 12 miesiącach od złożenia, niezależnie od tego, czy
zostało obsłużone. Adres kontaktowy i treść zgłoszenia to dane osobowe bez
powodu, żeby przeżyć dłużej niż to konieczne.
