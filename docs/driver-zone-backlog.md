# Backlog Strefy kierowcy

Ten dokument jest roboczą listą rzeczy do zrealizowania w module `Strefa kierowcy`. Punkty w pełni wdrożone są celowo usunięte z listy, żeby backlog pokazywał tylko pozostałą pracę albo funkcje już rozpoczęte, ale jeszcze niedomknięte.

## Legenda

- `🟡 Częściowo` - istnieje już część modelu, API albo UI, ale zakres nie spełnia jeszcze całego wymagania produktowego.
- `⬜ Do zrobienia` - funkcja nie ma jeszcze docelowego wsparcia w module.

---

## 1. Struktura główna Strefy kierowcy

### 🟡 5. Wyróżnione wpisy

Wpisy mają już flagę `isFeatured`, badge `Polecane` i sortowanie `Polecane`. Do domknięcia zostaje osobna sekcja/lista „Polecane” albo „Wyróżnione przez Drively” na listach i/lub hubie.

---

## 2. Materiały edukacyjne

### ⬜ 7. Typ materiału

Każdy materiał powinien mieć strukturalny typ, np. `Wideo`, `PDF`, `Artykuł`, `Kurs online`, `Checklist`, `E-book`, `Trasa egzaminacyjna`, `Ćwiczenia`.

### 🟡 8. Kategorie nauki

Materiały można filtrować tagami, ale nie ma jeszcze kontrolowanej taksonomii kategorii nauki. Docelowe filtry tematyczne:

- teoria,
- plac manewrowy,
- parkowanie,
- skrzyżowania,
- ronda,
- jazda po mieście,
- pierwsza pomoc,
- znaki drogowe,
- stres przed egzaminem,
- egzamin praktyczny,
- egzamin teoretyczny.

### ⬜ 10. Materiały dla etapu kursu

Dobry filtr UX:

- przed kursem,
- w trakcie teorii,
- pierwsze jazdy,
- przed egzaminem wewnętrznym,
- przed egzaminem państwowym,
- po niezdanym egzaminie,
- po zdanym egzaminie.

### ⬜ 11. Materiały darmowe i płatne

Pole `price_type`: darmowy, płatny, freemium. Przy płatnych materiałach: cena, waluta, link zakupu, informacja czy Drively pośredniczy, czy tylko kieruje na zewnętrzny link.

### 🟡 12. Oznaczenie materiałów partnerów

Istnieje ogólne oznaczenie `Polecane`, ale nie ma jeszcze osobnych etykiet komercyjnych typu `Materiał partnera`, `Oferta zewnętrzna`, `Promowane`.

### 🟡 13. Profil autora materiału

Wpis przechowuje podstawowe dane autora i organizacji, ale nie ma jeszcze publicznego mini-profilu autora z rolą, miastem, szkołą, linkiem, opisem i liczbą opublikowanych materiałów.

### ⬜ 14. Weryfikacja autora

Badge typu `Zweryfikowany instruktor`, `Zweryfikowana szkoła`, `Partner Drively`.

### ⬜ 18. Rekomendacje materiałów według problemu

Na przykład: jeśli kursant nie zdał egzaminu z powodu parkowania, można pokazać materiały o parkowaniu. Później można to powiązać z modułem egzaminów w szkole.

---

## 3. Aktualności prawne

### 🟡 24. Źródła i data aktualizacji

Wpisy obsługują źródła, daty publikacji i aktualizacji na poziomie danych, ale publiczny widok aktualności nie eksponuje jeszcze pełnego standardu: data publikacji, data aktualizacji, autor/redakcja oraz źródła w jednolitym bloku.

### ⬜ 25. Poziom wpływu zmiany

Przy artykułach prawnych warto mieć etykietę:

- informacyjna,
- ważna dla kursantów,
- ważna dla szkół,
- ważna dla instruktorów,
- ważna dla zawodowych kierowców.

### ⬜ 26. Krótkie streszczenie „co to zmienia dla Ciebie?”

Każda aktualność powinna mieć prosty blok: „Co to oznacza dla kursanta?”, „Co to oznacza dla szkoły?”, „Od kiedy obowiązuje?”.

### 🟡 27. Aktualności lokalne

Wpisy mają pole miasta i filtr lokalizacji, ale nie ma jeszcze osobnego zakresu aktualności lokalnych ani struktury powiązanej z konkretnymi WORD-ami.

### 🟡 28. Aktualności krajowe

Aktualności bez miasta mogą działać jako krajowe, ale nie ma jeszcze jawnego pola zakresu `krajowe/lokalne`.

### ⬜ 29. Alerty ważnych zmian

Jeżeli zmiana jest istotna, użytkownik może zobaczyć alert na dashboardzie, nie tylko w Strefie kierowcy.

### ⬜ 30. Newsletter/powiadomienia o zmianach

Użytkownik może zapisać się na powiadomienia typu: „informuj mnie o zmianach dotyczących kat. B” albo „informuj mnie o zmianach dla kierowców zawodowych”.

### ⬜ 31. Słownik pojęć

Wpisy typu: PKK, WORD, OSK, egzamin wewnętrzny, egzamin państwowy, kod 95, karta kierowcy, świadectwo kierowcy.

### ⬜ 32. Poradniki formalne

Krok po kroku:

- jak wyrobić PKK,
- jak zapisać się na egzamin,
- co zabrać na egzamin,
- co zrobić po zdanym egzaminie,
- co zrobić po niezdanym egzaminie,
- jak zmienić szkołę jazdy.

### ⬜ 33. Checklisty formalne

Krótkie checklisty do odhaczenia, np. przed egzaminem praktycznym: dokument tożsamości, okulary/soczewki jeśli są wymagane, punktualność, potwierdzenie terminu.

---

## 4. Oferty pracy

### ⬜ 39. Status firmy

Firma może mieć status: niezweryfikowana, zweryfikowana, partner Drively.

### 🟡 41. Limit publikacji ofert

Działa backendowy limit 5 minut między zgłoszeniami. Do domknięcia zostają limity dzienne i miesięczne, szczególnie dla firm i partnerów.

### 🟡 42. Data ważności oferty

Oferty mają `expiresAt` i domyślne wygasanie po publikacji. Do domknięcia zostaje odnawianie oferty i ewentualny proces przypominania autorowi o wygaśnięciu.

### ⬜ 45. Alerty ofert pracy

Użytkownik ustawia alert, np. „kat. B, Warszawa, praca weekendowa” albo „C+E, dolnośląskie, transport międzynarodowy”.

### ⬜ 46. Dopasowanie ofert do profilu użytkownika

Jeśli użytkownik ma w profilu kategorię prawa jazdy, miasto i status kursu, można pokazywać mu trafniejsze oferty.

### ⬜ 47. Sekcja „Jak zostać kierowcą zawodowym?”

Osobna podstrona w Strefie kierowcy z wyjaśnieniem ścieżki wejścia w zawodowe prowadzenie pojazdów.

---

## 5. Ścieżki kariery kierowcy

### ⬜ 48. Przewodnik kariery po kategoriach

Opis ścieżek:

- kat. B → dostawca/kurier/przedstawiciel,
- kat. C → kierowca ciężarówki,
- kat. C+E → transport ciężki/międzynarodowy,
- kat. D → kierowca autobusu,
- kat. T → rolnictwo/specjalistyczne.

### ⬜ 49. Kalkulator „co muszę zdobyć?”

Użytkownik wybiera cel, np. „chcę jeździć ciężarówką za granicą”, a system pokazuje wymagania: kategoria, kwalifikacje, badania, dokumenty.

### ⬜ 50. Porównanie ścieżek zawodowych

Tabela: wymagania, koszt wejścia, czas zdobycia uprawnień, potencjalne zarobki, typ pracy, plusy/minusy.

### ⬜ 51. Baza kwalifikacji dodatkowych

Opis: kod 95, karta kierowcy, kwalifikacja wstępna, szkolenie okresowe, badania psychologiczne, badania lekarskie.

### ⬜ 52. Checklisty dla kandydatów do pracy

Na przykład: dokumenty do pierwszej pracy kierowcy, pytania na rozmowę, jak czytać ofertę pracy, na co uważać w umowie.

### ⬜ 53. Materiały „pierwsza praca jako kierowca”

Poradniki praktyczne: jak wygląda dzień pracy, jak przygotować auto, jak rozmawiać z dyspozytorem, jak planować trasę.

---

## 6. Egzamin i przygotowanie praktyczne

### ⬜ 54. Sekcja „Egzamin”

Docelowo osobny kafelek w hubie. Zawiera poradniki, checklisty, błędy, materiały i statystyki.

### ⬜ 55. Checklist przed egzaminem teoretycznym

Co trzeba mieć, jak wygląda egzamin, ile trwa, jaka jest struktura pytań.

### ⬜ 56. Checklist przed egzaminem praktycznym

Dokumenty, okulary/soczewki jeśli wymagane, przyjazd wcześniej, przygotowanie mentalne, rzeczy zabronione.

### ⬜ 57. Baza najczęstszych błędów

Artykuły i krótkie karty: wymuszenie pierwszeństwa, zła obserwacja, złe przygotowanie do jazdy, nieprawidłowy tor jazdy, błędy na rondach, parkowanie.

### ⬜ 58. Mapy trudnych miejsc egzaminacyjnych

Użytkownicy/szkoły mogliby dodawać miejsca, które często sprawiają problem: ronda, skrzyżowania, strefy tempo 30, przejazdy kolejowe.

### ⬜ 59. Trasy egzaminacyjne

Materiały edukacyjne z trasami i opisem trudnych punktów.

### ⬜ 60. Symulacja „czy jestem gotowy?”

Krótka ankieta: liczba godzin, opanowane manewry, błędy, stres, opinia instruktora. Wynik: gotowość niska/średnia/wysoka i sugestie materiałów.

### ⬜ 61. Plan ostatniego tygodnia przed egzaminem

Gotowy harmonogram: powtórka teorii, jazda próbna, sen, dokumenty, najczęstsze błędy.

### ⬜ 62. Po niezdanym egzaminie

Sekcja wsparcia: co dalej, kiedy zapisać się ponownie, jak przeanalizować wynik, jakie jazdy dodatkowe dobrać.

### ⬜ 63. Po zdanym egzaminie

Co dalej: opłata za dokument, oczekiwanie, odbiór, pierwsza jazda, ubezpieczenie, podstawy odpowiedzialnej jazdy.

---

## 7. Dla świeżego kierowcy

### ⬜ 64. Kafelek „Po zdaniu”

W przyszłości osobny obszar dla osób, które już zdały.

### ⬜ 65. Pierwszy samochód

Poradniki: jak kupić pierwsze auto, na co patrzeć, koszty utrzymania, OC, przegląd, historia pojazdu.

### ⬜ 66. Podstawy eksploatacji auta

Ciśnienie w oponach, płyny, światła, akumulator, wymiana koła, kontrolki na desce.

### ⬜ 67. Bezpieczna jazda po kursie

Materiały o jeździe nocą, autostradach, deszczu, śniegu, trasach poza miastem, jeździe z pasażerami.

### ⬜ 68. Punkty karne i mandaty

Praktyczny przewodnik, ale tylko z aktualizowanymi źródłami admina.

### ⬜ 69. Przypomnienia dla kierowcy

OC, przegląd, wymiana opon, badania, termin ważności prawa jazdy.

### ⬜ 70. Słownik świeżego kierowcy

OC, AC, assistance, przegląd, SKP, dowód rejestracyjny, CEPiK, szkoda, mandat, punkty.

---

## 8. Moderacja i antyspam

### 🟡 72. Akceptacja/odrzucenie

Działa publikacja i odrzucenie nowych zgłoszeń oraz przywracanie/archiwizacja zgłoszonych treści. Do domknięcia zostaje akcja „poproś o poprawki”.

### 🟡 73. Powód odrzucenia

Moderator wybiera powód i może dodać notatkę. Do domknięcia zostaje widok autora z powodem odrzucenia i instrukcją poprawy.

### 🟡 74. Historia zmian statusu

Wpisy i zgłoszenia zapisują podstawowe metadane recenzji/rozwiązania, ale nie ma jeszcze osobnej historii zmian statusu z pełnym audytem.

### ⬜ 76. Limity dzienne

Np. maks. 10 zgłoszeń dziennie dla zwykłego użytkownika, więcej dla zweryfikowanych partnerów.

### ⬜ 77. Ograniczenia linków

Na przykład: maksymalna liczba linków w treści, blokada podejrzanych domen, ostrzeżenie przy skracaczach linków.

### ⬜ 78. Status zaufania autora

Nowy autor ma bardziej restrykcyjne limity. Zweryfikowany autor może publikować więcej, ale nadal przez moderację.

---

## 9. Role i uprawnienia

### 🟡 81. Administrator treści

Staff ma dostęp do kolejek moderacyjnych i może publikować/odrzucać zgłoszenia, ale nie ma jeszcze osobnej roli „administrator treści” oddzielonej od ogólnego staffa.

### 🟡 82. Moderator

Staff może moderować, ale nie ma jeszcze osobnej roli moderatora z precyzyjnie ograniczonymi uprawnieniami.

### 🟡 83. Autor zewnętrzny

Zwykły użytkownik może zgłaszać materiały i oferty, ale nie ma jeszcze widoku „moje zgłoszenia” ze statusami i powodami odrzucenia.

### ⬜ 84. Firma transportowa

Profil firmy z możliwością zgłaszania ofert pracy.

### ⬜ 85. Instruktor/twórca

Profil autora materiałów edukacyjnych.

### ⬜ 86. Szkoła jazdy jako autor

Szkoły z Drively mogą publikować/zgłaszać materiały edukacyjne, np. poradniki, trasy, webinary.

---

## 10. Profile autorów i firm

### ⬜ 87. Profil autora

Strona autora z opisem, zdjęciem/logo, miastem, linkami, listą materiałów.

### ⬜ 88. Profil firmy

Strona firmy transportowej z opisem, lokalizacją, aktywnymi ofertami pracy, statusem weryfikacji.

### ⬜ 89. Weryfikacja profilu

Manualna weryfikacja przez administrację: dokumenty, dane firmy, NIP, strona WWW, kontakt.

### ⬜ 90. Publiczne oznaczenia profilu

Badge: `Zweryfikowany`, `Partner`, `Nowy autor`, `Szkoła jazdy`, `Firma transportowa`.

### ⬜ 91. Formularz kontaktowy do autora/firmy

Na start może to być tylko link/mail/telefon, później formularz przez Drively.

---

## 11. Wyszukiwanie i filtrowanie

### 🟡 93. Filtry materiałów

Działają wyszukiwanie, kategoria prawa jazdy, tag i miasto. Do domknięcia zostają strukturalne filtry materiałów: typ, cena, autor, poziom trudności i ewentualnie etap kursu.

### 🟡 94. Filtry aktualności

Działają wyszukiwanie, tag, kategoria prawa jazdy i miasto. Do domknięcia zostają: data, jawny zakres krajowe/lokalne i ważność/poziom wpływu.

### 🟡 96. Sortowanie

Działa `Najnowsze`, `Polecane` oraz `Najwyżej oceniane` dla materiałów. Do domknięcia zostają: najpopularniejsze, najbliżej użytkownika oraz ewentualne dodatkowe sortowania zależne od analityki.

---

## 12. Personalizacja

### ⬜ 98. Preferencje użytkownika

Użytkownik wybiera interesujące go kategorie: kat. B, egzamin, praca, zmiany prawne, materiały.

### ⬜ 99. Personalizowany hub

Na stronie głównej Strefy kierowcy można pokazywać kafelki i rekomendacje zgodnie z profilem.

### ⬜ 100. Rekomendacje na podstawie statusu kursu

Kursant przed egzaminem widzi materiały egzaminacyjne. Osoba po zdaniu widzi „pierwsze auto” i „bezpieczna jazda”.

### ⬜ 101. Rekomendacje lokalne

Jeśli użytkownik ma miasto, można pokazywać lokalne oferty pracy i aktualności WORD.

### ⬜ 102. „Dla mnie” jako przyszły kafelek

Osobna podstrona z rekomendacjami treści.

---

## 13. Powiadomienia

### ⬜ 103. Powiadomienie o akceptacji zgłoszenia

Autor dostaje informację, że materiał/oferta została opublikowana.

### ⬜ 104. Powiadomienie o odrzuceniu

Autor dostaje powód odrzucenia i może poprawić zgłoszenie.

### ⬜ 105. Alert nowych ofert pracy

Użytkownik dostaje powiadomienie, jeśli pojawi się oferta pasująca do filtrów.

### ⬜ 106. Alert ważnych zmian prawnych

Admin może oznaczyć aktualność jako ważną i wysłać powiadomienie do odpowiednich użytkowników.

### ⬜ 107. Digest tygodniowy

„Nowe materiały, aktualności i oferty pracy z ostatniego tygodnia”.

---

## 14. Integracja z istniejącymi modułami Drively

### ⬜ 108. Powiązanie z `moje-kursy`

Na stronie kursu można pokazywać rekomendowane materiały ze Strefy kierowcy.

### ⬜ 109. Powiązanie z teorią

Po słabym wyniku z danego działu teorii można polecić materiały edukacyjne.

### ⬜ 110. Powiązanie z egzaminami

Po niezdanym egzaminie można polecić materiały dotyczące konkretnego problemu.

### ⬜ 111. Powiązanie z profilem szkoły

Szkoła może mieć zakładkę „Materiały od tej szkoły”.

### ⬜ 112. Powiązanie z instruktorami

Instruktor może być autorem materiału, a jego profil może pokazywać opublikowane treści.

### ⬜ 113. Powiązanie z dokumentami kursanta

Nie w sensie bezpośredniego mieszania danych, ale np. poradniki formalne mogą linkować do dokumentów wymaganych na danym etapie.

---

## 15. Narzędzia użytkowe

### ⬜ 114. Checklisty interaktywne

Użytkownik może odhaczać kroki: PKK, badania, zapis do szkoły, teoria, jazdy, egzamin, odbiór prawa jazdy.

### ⬜ 115. Kalkulator kosztów prawa jazdy

Kurs, badania, zdjęcie, egzamin teoretyczny, egzamin praktyczny, jazdy dodatkowe, dokument.

### ⬜ 116. Kalkulator kosztów poprawki

Ile może kosztować niezdany egzamin: ponowny egzamin + jazdy dodatkowe.

### ⬜ 117. Plan nauki teorii

Użytkownik wybiera datę egzaminu, system tworzy plan powtórek.

### ⬜ 118. Plan jazd przed egzaminem

Lista sugerowanych tematów do powtórki z instruktorem.

### ⬜ 119. Generator pytań do instruktora

Przed jazdą użytkownik może wygenerować listę tematów: parkowanie, ronda, stres, trasy egzaminacyjne.

### ⬜ 120. Porównywarka ofert materiałów

Dla materiałów płatnych: cena, typ, autor, ocena, zakres.

---

## 16. Jakość treści

### 🟡 121. Standard redakcyjny aktualności

Aktualności mają podstawowe pola wpisu i źródła, ale nie ma jeszcze wymuszonego standardu: jasny tytuł, streszczenie, data, źródło, sekcja „co to oznacza”.

### 🟡 122. Standard materiałów edukacyjnych

Materiały mają tytuł, streszczenie, treść, kategorię prawa jazdy, tagi i autora. Do domknięcia zostają strukturalne pola: cel, poziom, format i czas przerobienia.

### ⬜ 124. Oznaczanie nieaktualnych treści

Treść może mieć status `nieaktualne`, ale nadal być widoczna jako archiwalna, jeśli ma wartość historyczną.

### ⬜ 125. Data ostatniej weryfikacji

Szczególnie dla artykułów prawnych i poradników formalnych.

### ⬜ 126. Redakcyjne „sprawdzone przez”

Przy ważnych poradnikach można pokazać osobę/rolę, która sprawdziła treść.

---

## 17. Monetyzacja

### 🟡 127. Materiały promowane

Materiały mogą być wyróżnione jako `Polecane`, ale nie ma jeszcze procesu wykupienia wyróżnienia ani jasnej etykiety komercyjnej.

### 🟡 128. Oferty pracy promowane

Oferty mogą być wyróżnione jako `Polecane`, ale nie ma jeszcze płatnego promowania przez określony czas.

### ⬜ 129. Partnerzy edukacyjni

Zweryfikowani twórcy/szkoły mogą publikować materiały premium.

### ⬜ 130. Pakiety dla firm transportowych

Firma może mieć limit aktywnych ofert zależny od pakietu.

### ⬜ 131. Lead generation dla szkół

Materiały edukacyjne mogą kierować do szkół jazdy, ale trzeba uważać, żeby nie zaburzyć neutralności wyszukiwarki szkół.

---

## 18. Administracja

### 🟡 132. Panel listy wpisów

Istnieją dwie kolejki moderacyjne, ale nie ma jeszcze pełnej tabeli wszystkich wpisów z filtrami: tytuł, typ, status, autor, data zgłoszenia, data publikacji, zgłoszenia, akcje.

### ⬜ 133. Panel tworzenia aktualności

Admin tworzy artykuły prawne bezpośrednio w panelu.

### 🟡 136. Zarządzanie tagami

Tagi istnieją i są obsługiwane przez backend, ale nie ma jeszcze dedykowanego panelu do dodawania, łączenia i ukrywania tagów.

### ⬜ 137. Zarządzanie kategoriami

Admin może dodawać nowe typy/sekcje Strefy kierowcy.

### 🟡 139. Statystyki moderacji

Istnieją liczniki zgłoszeń i kolejki, ale nie ma jeszcze dashboardu statystyk: ile wpisów czeka, ile odrzucono, średni czas akceptacji, najczęstsze powody odrzuceń.

---

## 19. Analityka produktu

### ⬜ 140. Liczba wyświetleń wpisu

Do sortowania popularności i oceny wartości treści.

### ⬜ 141. Kliknięcia w CTA

Dla materiałów i ofert pracy: ile osób kliknęło „Przejdź do materiału” albo „Aplikuj”.

### ⬜ 142. Konwersja ofert pracy

Ile osób otworzyło ofertę, zapisało ją, kliknęło kontakt.

### ⬜ 143. Najpopularniejsze tematy

Na podstawie tagów i wyszukiwań.

### ⬜ 144. Frazy bez wyników

Jeśli użytkownicy szukają „parkowanie równoległe” i nie ma treści, to sygnał do dodania materiałów.

### ⬜ 145. Retencja Strefy kierowcy

Czy użytkownicy wracają po pierwszym wejściu.

---

## 20. Bezpieczeństwo i odpowiedzialność

### ⬜ 146. Disclaimer przy aktualnościach prawnych

Krótka informacja, że treść ma charakter informacyjny i warto sprawdzać źródła urzędowe przy decyzjach formalnych.

### ⬜ 147. Disclaimer przy ofertach pracy

Drively nie jest stroną umowy, jeśli tylko publikuje zewnętrzne ogłoszenie.

### ⬜ 148. Weryfikacja linków

Automatyczne lub manualne sprawdzanie linków w zgłoszeniach.

### 🟡 149. Blokada treści wrażliwych

Istnieją zgłoszenia użytkowników i moderacja, ale nie ma jeszcze reguł blokujących spam, oszustwa, fałszywe obietnice zdania egzaminu i nielegalne oferty przed publikacją.

### ⬜ 150. Regulamin publikacji

Krótki regulamin dla autorów: co można dodać, czego nie, jak działa moderacja, jakie są limity.
