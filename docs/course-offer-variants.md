# Warianty kursów

Wariant kursu jest podtypem istniejącej oferty szkoły dla danej kategorii prawa jazdy. Przykłady: kurs standardowy, przyspieszony, indywidualny, automat, weekendowy, e-learning, tylko praktyka lub jazdy doszkalające.

## Wyszukiwarka szkół

Publiczna wyszukiwarka szkół obsługuje parametr `trybKursu`. Filtr jest widoczny obok kategorii i sortowania, ponieważ jest jednym z podstawowych kryteriów wyboru oferty. Karty szkół pokazują dostępne warianty dla wybranego kursu i liczą cenę `od` z uwzględnieniem cen wariantów.

## Szczegóły szkoły

Sekcja cennika w szczegółach szkoły pokazuje warianty w obrębie kursu, razem z ceną oraz liczbą godzin teorii i praktyki. Jeżeli użytkownik przechodzi z wyszukiwarki z ustawionym `trybKursu`, widok próbuje od razu zaznaczyć kurs zawierający taki wariant.

## Panel szkoły

W panelu szkoły warianty są zarządzane w formularzu oferty kursu. Każdy wariant ma nazwę, typ, cenę, liczbę godzin teorii i praktyki, kolejność, status aktywności, informację czy przyjmuje zapisy oraz flagę wariantu domyślnego. Dodatki kursu pozostają osobną sekcją i służą do usług doliczanych do kursu, a nie do pełnych trybów kursu.

## Wybór wariantu przy zapisie

Strona zapisu na kurs (`/wyszukiwarka/kursy/[uuid]`) ma osobną sekcję wyboru wariantu. Karty wariantów są klikalne i ustawiają parametr `variant` w adresie. Wybrany wariant zmienia cenę bazową, liczbę godzin oraz podsumowanie przed przejściem do płatności.

Checkout przenosi `variant` dalej jako `selectedVariantUuid`, dzięki czemu backend może utworzyć zapis i płatność na podstawie wybranego wariantu zamiast zawsze używać ceny głównej oferty.

Wyszukiwarka szkół wymaga wyboru kategorii przed pobraniem wyników. Dzięki temu filtr trybu kursu działa w kontekście konkretnej kategorii i nie pokazuje mylących wyników, gdy szkoła ma wiele wariantów w różnych kategoriach.
