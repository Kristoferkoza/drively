# Centrum szkoły

Strona **Szkoły > [szkoła]** (`/szkoly/{szkoła}`) to pierwszy ekran pracy w
szkole: karty obszarów, do których dana osoba ma dostęp (lista obszarów pochodzi
z backendu), każda z kilkoma licznikami i odnośnikiem do swojej sekcji. Obszar,
którego licznik ostrzega (na przykład kursanci czekający na instruktora), trafia
na górę do pasma **Wymaga uwagi**.

Licznik ostrzega tylko osobę, która może coś z nim zrobić. Oczekujące opinie to
liczba bez ostrzeżenia dla każdego, kto widzi opinie: każda opinia publikuje się
od razu, a szkoła oczekujących nie obsługuje (status czeka na przyszłą kolejkę
moderacji), więc kafel opinii zostaje wśród pozostałych obszarów. Ekran
**Praca** w aplikacji mobilnej też nie dokłada ich do spraw do zrobienia,
także osobie z prawem zarządzania opiniami.

Do pasma trafiają też sprawy, które czekają za długo. Kafel **Wiadomości**
pokazuje „Po terminie”: wiadomości kursantów bez odpowiedzi dłużej niż cel
czasu obsługi, liczone tak samo jak w raporcie czasu obsługi w analityce. Kafel
**Lekcje** pokazuje „Dokumentacja po terminie”: tyle samo wpisów, ile lista
dokumentacji do uzupełnienia z filtrem **wszystkie po terminie** (minął próg
przypomnienia ustawiony przez szkołę, a karta nie czeka tylko na kursanta). Obie
liczby są w zakresie danych osoby. Dostaje je tylko ten, kto może czytać wiadomości albo
dokumentację; komuś bez takiego uprawnienia backend zwraca zero.

Kafel **Operacje** pokazuje „W skrzynce” i „Po terminie”: te same liczby, co
zakładka **Skrzynka** (wszystkie sprawy i sprawy przeterminowane), bo backend
liczy je samą skrzynką, w zakresie danych osoby. Kto nie ma wglądu w kadrę
(`staff:view`), nie otworzy skrzynki, więc dostaje od backendu `null` zamiast
liczb, a kafel pokazuje mu sumę kolejek „Do zrobienia”, bez liczby po terminie.

Liczniki „Nadchodzące”, „Jutro” i „Dzisiaj” na kaflu **Lekcje** liczą w tym
samym zakresie co przegląd lekcji szkoły: właściciel i biuro widzą jazdy całej
szkoły (albo swoich oddziałów), instruktor ze swoim zakresem danych tylko
własne. „Dzisiaj” to zaplanowane jazdy, które zaczynają się dziś i jeszcze się
nie skończyły, tak jak kafel „Dzisiaj” w przeglądzie.

Kafel **Pojazdy** pokazuje „Dostępne”, „Serwis” i „We flocie”. „We flocie” to
pojazdy bez wycofanych, w oddziałach osoby: ta sama liczba co „Pojazdy” w
sekcji „Flota” analityki, bo oba miejsca czyta jedna funkcja backendu.

## Nowa szkoła: karta „Uruchom szkołę”

Szkoła, która nie ma jeszcze żadnego aktywnego kursanta, nie widzi kilkunastu
liczników na zero. Nad kartami stoi karta **Uruchom szkołę** z krokami, licznikiem
„Zrobione X z Y” i paskiem postępu, a karty obszarów
służą wtedy tylko do nawigacji, bez liczników. Kroki są wykonalne w pilocie i
każdy prowadzi tam, gdzie się go robi:

1. **Dodaj kurs do cennika** (cennik kursów), bo zapis kursanta wybiera kurs z
   cennika.
2. **Ustaw godziny pracy szkoły**, bo jazdy planuje się w tych godzinach.
3. **Dodaj pojazd**, bo każda jazda ma pojazd.
4. **Przyjmij instruktorów do zespołu** (zakładka Zgłoszenia z kodem
   dołączenia).
5. **Zapisz pierwszego kursanta**.

Wykonany krok (kurs w cenniku, choć jeden dzień z godzinami, pojazd we flocie,
druga osoba w zespole) zostaje na swoim miejscu odhaczony, bez przycisku, a
licznik rośnie: zera nie udają już stanu „wszystko w porządku”. Krok, którego
czytająca osoba nie może zrobić, nie pojawia się wcale: instruktor w nowej
szkole widzi zwykłe karty z licznikami swojego zakresu. Liczniki wracają razem z
pierwszym aktywnym kursantem, a karta wtedy znika.

## Sekcja poza zakresem osoby

Adres sekcji, której rola nie obejmuje, nie kończy się stroną „Nie znaleziono”,
tylko odmową: tytuł mówi, co jest poza zakresem, powód mówi dlaczego, a ostatnie
zdanie nazywa uprawnienie tak, jak właściciel widzi je na karcie „Dostęp”
pracownika. Obszar z podglądem i zarządzaniem to jedna kontrolka, więc odmowa
podaje jej nazwę i poziom („Kadra” na poziomie „Zarządzanie”), a pojedynczy
przełącznik swoją nazwę („Dostępność kadry”).

Przycisk odmowy prowadzi tam, gdzie osoba może pracować dalej: do pierwszej
otwartej dla niej zakładki tego samego obszaru albo obszaru, który jej to
zastępuje. Instruktor z każdej zamkniętej zakładki Operacji trafia do „Moje
jazdy do potwierdzenia”, z kalendarza szkoły do kalendarza w Lekcjach, a biuro z
płatności do cennika i z edycji kadry do zakładki „Zespół”. Dopiero gdy takiej
zakładki nie ma, przycisk wraca do centrum szkoły.

Odmowa zostaje dla adresu wpisanego ręcznie. Zakładka, kafel ani link w panelu
nie prowadzą instruktora ani biura na stronę odmowy: zamknięta zakładka znika z
paska, a licznik, którego lista jest dla osoby zamknięta, zostaje liczbą bez
odnośnika. Jedynym zostawionym wyjątkiem jest sekcja należności w Analityce
(opisana w „Operacjach szkoły”): strona otwiera się obu rolom, a sekcja mówi,
że raport istnieje i o jakie uprawnienie poprosić. Pilnuje tego
`e2e/panel-links-never-end-in-a-refusal.spec.ts`, który przechodzi każdy link
panelu jako instruktor i jako biuro.
