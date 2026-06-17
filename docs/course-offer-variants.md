# Warianty kursów

Wariant kursu jest podtypem istniejącej oferty szkoły dla danej kategorii prawa jazdy. Przykłady: kurs standardowy, przyspieszony, indywidualny, automat, weekendowy albo tylko praktyka. Sposób realizacji teorii nie jest wariantem kursu i jest wybierany osobno.

## Wyszukiwarka szkół

Publiczna wyszukiwarka szkół obsługuje parametr `trybKursu`, ale w UI opisuje go jako `Wariant kursu`, żeby nie mylić go ze sposobem realizacji teorii. Filtr jest widoczny obok kategorii i sortowania, ponieważ jest jednym z podstawowych kryteriów wyboru oferty. Kontrakt wariantów kursu nie zawiera już `E-learning`; teoria online/stacjonarna jest wybierana dopiero na szczegółach kursu. Karty szkół pokazują dostępne warianty dla wybranego kursu i liczą cenę `od` z uwzględnieniem cen wariantów.

## Szczegóły szkoły

Sekcja cennika w szczegółach szkoły pokazuje warianty w obrębie kursu, razem z ceną oraz liczbą godzin teorii i praktyki. Jeżeli użytkownik przechodzi z wyszukiwarki z ustawionym `trybKursu`, widok próbuje od razu zaznaczyć kurs zawierający taki wariant. Publiczna karta wariantu nie pokazuje badge'a `Domyślny`, bo wybór użytkownika jest ważniejszy niż wewnętrzna flaga porządkująca ofertę szkoły. Sposób realizacji teorii jest osobną sekcją wyboru: `ONLINE`, `ON_SITE` albo `NONE`. Frontend pokazuje wszystkie trzy karty w pionowej liście, żeby użytkownik widział pełny model wyboru bez rozciągania tekstu w kolumnach. Dostępne opcje są sortowane na górze, a jeżeli szkoła oferuje zarówno teorię stacjonarną, jak i zdalną, pierwsza jest teoria stacjonarna. Karta pokazuje tylko nazwę i status po prawej stronie: `W cenie kursu`, dopłatę albo `Niedostępne`. Niedostępna forma, której szkoła nie oferuje, pozostaje widoczna i ma tooltip z wyjaśnieniem. Dla wariantów z `0h` teorii frontend automatycznie wybiera `NONE`, a dla wariantów zawierających obowiązkową teorię karta `NONE` ma status `Niedostępne` z informacją, że wybrany wariant kursu zawiera godziny teorii.

## Panel szkoły

W panelu szkoły warianty są zarządzane w formularzu oferty kursu. Każdy wariant ma nazwę, typ, cenę, liczbę godzin teorii i praktyki, kolejność, status aktywności, informację czy przyjmuje zapisy oraz flagę wariantu domyślnego. Dodatki kursu pozostają osobną sekcją i służą do usług doliczanych do kursu, a nie do pełnych trybów kursu. Dla dodatków szkoła ustawia jednostkę, minimalną i maksymalną ilość oraz opcjonalne progi ceny jednostkowej.

## Dodatki kursu i wybór ilościowy

Jazdy doszkalające nie są wariantem kursu. Wariant opisuje sposób realizacji kursu bazowego (np. ekspresowy, indywidualny, automat), a jazdy doszkalające są dodatkiem ilościowym do wybranego kursu.

Frontend przechowuje wybór wariantu, sposobu realizacji teorii i dodatków w `sessionStorage`, pod kluczem zależnym od `courseUuid`. Dzięki temu adres checkoutu nie jest zanieczyszczany listą dodatków i ich ilościami, a użytkownik może wrócić z checkoutu do wyboru kursu w tej samej karcie przeglądarki bez utraty wyboru. Darmowe dodatki kursowe, np. badania lekarskie w cenie kursu, są zaznaczane domyślnie przy pierwszym wejściu i prezentowane jako `darmowe` zamiast `0 zł`. Karty dodatków w wyborze kursu nie pokazują technicznych badge'y typu usługi, sposobu realizacji ani kategorii prawa jazdy, jeżeli te informacje wynikają już z tytułu i kontekstu kursu. Pusty wybór dodatków po ręcznym odznaczeniu jest nadal zapisywany w drafcie, żeby checkout nie zaznaczył darmowego dodatku ponownie wbrew decyzji użytkownika. Query params pozostają tylko dla stanu, który warto udostępnić linkiem: kategorii, instruktora i wariantu kursu.

Dodatki ilościowe używają backendowych pól `minQuantity`, `maxQuantity` i `discountRules`. Publiczny wybór dodatku pozwala zwiększać, zmniejszać albo ręcznie wpisać ilość w zakresie ustawionym przez szkołę oraz liczy cenę z najlepszego pasującego progu, np. 10 godzin jazd doszkalających po niższej cenie jednostkowej.

W podsumowaniu wyboru kursu i na checkoutcie wariant jest prezentowany wyłącznie jako typ wariantu, np. `Wariant: Automat`, bez powtarzania nazwy wariantu i bez dodatkowej wartości po prawej stronie.
