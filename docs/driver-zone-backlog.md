# Backlog Strefy kierowcy

Ten dokument jest roboczą listą rzeczy do zrealizowania w module `Strefa kierowcy`. Punkty w pełni wdrożone są celowo usunięte z listy, żeby backlog pokazywał tylko pozostałą pracę albo funkcje już rozpoczęte, ale jeszcze niedomknięte.

## Legenda

- `🟡 Częściowo` - istnieje już część modelu, API albo UI, ale zakres nie spełnia jeszcze całego wymagania produktowego.
- `⬜ Do zrobienia` - funkcja nie ma jeszcze docelowego wsparcia w module.

---

## 1. Struktura główna Strefy kierowcy

Aktualnie nie ma otwartych punktów z tej grupy.

---

## 2. Materiały edukacyjne

### 🟡 18. Rekomendacje materiałów według problemu

Materiały mają już strukturalne pole `Polecaj po problemie`, dzięki któremu moderator lub autor może opisać, po jakim problemie warto wrócić do danego materiału. Do domknięcia zostaje faktyczne podpięcie rekomendacji pod wyniki egzaminów, status kursu albo problemy zapisane przez instruktora.

---

## 3. Aktualności prawne

### 🟡 27. Aktualności lokalne

Aktualności mają jawny zakres `krajowe/lokalne`, miasto i filtr zakresu. Do domknięcia zostaje struktura powiązana z konkretnymi WORD-ami.

### ⬜ 30. Newsletter/powiadomienia o zmianach

Użytkownik może zapisać się na powiadomienia typu: „informuj mnie o zmianach dotyczących kat. B” albo „informuj mnie o zmianach dla kierowców zawodowych”.

### 🟡 31. Słownik pojęć

Widok `Formalności` zawiera statyczny słownik podstawowych pojęć, m.in. PKK, WORD, OSK, egzamin wewnętrzny, egzamin państwowy i kod 95. Do domknięcia zostaje edytowalna baza słownikowa albo osobny typ treści, który pozwoli redakcji rozwijać definicje bez zmiany kodu.

### 🟡 32. Poradniki formalne

Widok `Formalności` grupuje kroki dotyczące PKK, zapisu do WORD, checklist dokumentów oraz działań po wyniku egzaminu. Seed zawiera wpisy redakcyjne o PKK, zapisie na egzamin, zdanym i niezdanym egzaminie oraz formalne checklisty. Do domknięcia zostaje poradnik zmiany szkoły jazdy i ewentualne głębsze powiązanie z dokumentami kursanta.

---

## 4. Oferty pracy

### 🟡 41. Limit publikacji ofert

Działa backendowy limit 5 minut między zgłoszeniami. Do domknięcia zostają limity dzienne i miesięczne, szczególnie dla firm i partnerów.

### 🟡 42. Data ważności oferty

Oferty mają `expiresAt` i domyślne wygasanie po publikacji. Do domknięcia zostaje odnawianie oferty i ewentualny proces przypominania autorowi o wygaśnięciu.

### ⬜ 45. Alerty ofert pracy

Użytkownik ustawia alert, np. „kat. B, Warszawa, praca weekendowa” albo „C+E, dolnośląskie, transport międzynarodowy”.

### ⬜ 46. Dopasowanie ofert do profilu użytkownika

Jeśli użytkownik ma w profilu kategorię prawa jazdy, miasto i status kursu, można pokazywać mu trafniejsze oferty.

---

## 5. Ścieżki kariery kierowcy

### ⬜ 49. Kalkulator „co muszę zdobyć?”

Użytkownik wybiera cel, np. „chcę jeździć ciężarówką za granicą”, a system pokazuje wymagania: kategoria, kwalifikacje, badania, dokumenty.

---

## 6. Egzamin i przygotowanie praktyczne

### 🟡 57. Baza najczęstszych błędów

Sekcja `Egzamin` pokazuje karty najczęstszych błędów i seed zawiera materiał zbiorczy. Do domknięcia zostaje osobna edytowalna baza artykułów/kart błędów z możliwością rozbudowy przez moderatorów albo autorów.

### ⬜ 58. Mapy trudnych miejsc egzaminacyjnych

Użytkownicy/szkoły mogliby dodawać miejsca, które często sprawiają problem: ronda, skrzyżowania, strefy tempo 30, przejazdy kolejowe.

### ⬜ 59. Trasy egzaminacyjne

Materiały edukacyjne z trasami i opisem trudnych punktów.

### 🟡 60. Symulacja „czy jestem gotowy?”

Widok `Narzędzia` zawiera prostą symulację gotowości na podstawie godzin, pewności manewrów, jazdy po mieście, teorii i stresu. Do domknięcia zostaje podpięcie sugestii materiałów do konkretnych braków oraz ewentualne uwzględnienie opinii instruktora.

### 🟡 62. Po niezdanym egzaminie

Widok `Formalności` pokazuje wpisy po wyniku egzaminu, a seed zawiera poradnik po niezdanym egzaminie z analizą błędów i ponownym terminem. Do domknięcia zostaje osobny, bardziej empatyczny przepływ z rekomendacjami materiałów na podstawie konkretnego błędu z egzaminu.

---

## 7. Dla świeżego kierowcy

### ⬜ 68. Punkty karne i mandaty

Praktyczny przewodnik, ale tylko z aktualizowanymi źródłami admina.

### ⬜ 69. Przypomnienia dla kierowcy

OC, przegląd, wymiana opon, badania, termin ważności prawa jazdy.

---

## 8. Moderacja i antyspam

### 🟡 74. Historia zmian statusu

Wpisy i zgłoszenia zapisują podstawowe metadane recenzji/rozwiązania oraz obsługują status `Wymaga poprawek`, ale nie ma jeszcze osobnej historii zmian statusu z pełnym audytem.

### ⬜ 76. Limity dzienne

Np. maks. 10 zgłoszeń dziennie dla zwykłego użytkownika, więcej dla zweryfikowanych partnerów.

### ⬜ 78. Status zaufania autora

Nowy autor ma bardziej restrykcyjne limity. Zweryfikowany autor może publikować więcej, ale nadal przez moderację.

---

## 9. Role i uprawnienia

### 🟡 81. Administrator treści

Staff ma dostęp do kolejek moderacyjnych i może publikować/odrzucać zgłoszenia, ale nie ma jeszcze osobnej roli „administrator treści” oddzielonej od ogólnego staffa.

### 🟡 82. Moderator

Staff może moderować, ale nie ma jeszcze osobnej roli moderatora z precyzyjnie ograniczonymi uprawnieniami.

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

### 🟡 88. Profil firmy

Oferty pracy mają już mini-profil firmy: opis, stronę WWW, status weryfikacji, lokalizację i dane rekrutacyjne. Do domknięcia zostaje osobna strona firmy z listą aktywnych ofert.

### ⬜ 89. Weryfikacja profilu

Manualna weryfikacja przez administrację: dokumenty, dane firmy, NIP, strona WWW, kontakt.

### 🟡 90. Publiczne oznaczenia profilu

Materiały edukacyjne pokazują status weryfikacji autora, a oferty pracy pokazują status firmy: niezweryfikowana, zweryfikowana albo partner Drively. Do domknięcia zostają pełne oznaczenia na osobnych profilach autorów i firm.

### 🟡 91. Formularz kontaktowy do autora/firmy

Oferty pracy obsługują link aplikacyjny, e-mail, telefon i stronę firmy. Do domknięcia zostaje formularz kontaktowy przez Drively.

---

## 11. Wyszukiwanie i filtrowanie

### 🟡 93. Filtry materiałów

Działają wyszukiwanie, kategoria prawa jazdy, aktualność treści, tag, miasto, typ materiału, temat nauki, etap kursu, typ ceny, poziom trudności i czas przerobienia. Widok listy pokazuje wyszukiwarkę, kategorię, typ materiału i sortowanie inline, a pozostałe filtry przenosi do sheeta po prawej stronie. Do domknięcia zostaje filtr autora lub zweryfikowanego autora.

### 🟡 94. Filtry aktualności

Działają wyszukiwanie, aktualność treści, tag, kategoria prawa jazdy, miasto, jawny zakres krajowe/lokalne, poziom wpływu i filtr aktywnych alertów. Widok listy pokazuje wyszukiwarkę, kategorię, zakres i sortowanie inline, a pozostałe filtry przenosi do sheeta po prawej stronie. Do domknięcia zostają filtry po dacie publikacji, dacie obowiązywania i dacie ostatniej weryfikacji.

### 🟡 96. Sortowanie

Działa `Najnowsze`, `Polecane`, `Najpopularniejsze` oraz `Najwyżej oceniane` dla materiałów. Sortowanie jest stałym kontrolerem inline obok wyszukiwarki i najważniejszych filtrów danej sekcji. Do domknięcia zostają: najbliżej użytkownika oraz ewentualne dodatkowe sortowania zależne od bardziej szczegółowej analityki.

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

### 🟡 106. Alert ważnych zmian prawnych

Admin może oznaczyć aktualność jako alert, dodać tytuł, opis i datę wygaśnięcia, a użytkownik widzi aktywne alerty na dashboardzie oraz w Strefie kierowcy. Do domknięcia zostaje wysyłanie powiadomień do odpowiednich użytkowników.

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

### 🟡 114. Checklisty interaktywne

Widok `Narzędzia` pozwala odhaczać podstawowe kroki kursanta w ramach stanu lokalnego komponentu. Do domknięcia zostaje zapis postępu użytkownika po stronie backendu oraz checklisty zależne od etapu kursu.

### 🟡 115. Kalkulator kosztów prawa jazdy

Widok `Narzędzia` zawiera lokalny kalkulator kosztu kursu, badań, zdjęcia, egzaminów i wydania dokumentu. Do domknięcia zostaje zapis scenariuszy albo domyślne stawki zależne od miasta/szkoły.

### 🟡 116. Kalkulator kosztów poprawki

Widok `Narzędzia` zawiera lokalny kalkulator kosztu kolejnego podejścia z jazdami dodatkowymi i rezerwą organizacyjną. Do domknięcia zostaje powiązanie z faktycznymi cenami jazd dodatkowych w szkołach.

### 🟡 117. Plan nauki teorii

Widok `Narzędzia` zawiera lokalny generator planu nauki teorii na podstawie liczby dni do egzaminu, czasu dziennego i tematów ryzyka. Seed zawiera materiał edukacyjny oznaczony tagiem `plan-nauki-teorii`. Do domknięcia zostaje zapis planu, praca na faktycznej dacie egzaminu i rekomendacje oparte na wynikach testów z modułu teorii.

### 🟡 118. Plan jazd przed egzaminem

Widok `Narzędzia` generuje przykładowy plan jazdy kontrolnej dla tematów takich jak parkowanie, ronda, obserwacja i stres. Do domknięcia zostają plany zależne od historii błędów i rekomendacji instruktora.

### 🟡 119. Generator pytań do instruktora

Widok `Narzędzia` generuje pytania do instruktora na podstawie wybranych tematów jazdy. Do domknięcia zostaje zapisywanie listy i ewentualne powiązanie z konkretną lekcją w kalendarzu.

### ⬜ 120. Porównywarka ofert materiałów

Dla materiałów płatnych: cena, typ, autor, ocena, zakres.

---

## 16. Jakość treści

Aktualnie nie ma otwartych punktów z tej grupy.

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

---

## 19. Analityka produktu

### 🟡 142. Konwersja ofert pracy

Wpisy mają już licznik wyświetleń szczegółów i kliknięć w śledzone CTA, a oferty pracy można zapisywać na później. Do domknięcia zostaje osobny widok konwersji ofert pracy i rozbicie kontaktów na typy akcji.

### ⬜ 143. Najpopularniejsze tematy

Na podstawie tagów i wyszukiwań.

### ⬜ 144. Frazy bez wyników

Jeśli użytkownicy szukają „parkowanie równoległe” i nie ma treści, to sygnał do dodania materiałów.

### ⬜ 145. Retencja Strefy kierowcy

Czy użytkownicy wracają po pierwszym wejściu.

---

## 20. Bezpieczeństwo i odpowiedzialność

### 🟡 148. Weryfikacja linków

Zgłoszenia materiałów i ofert blokują znane skracacze URL oraz ograniczają liczbę linków w opisach. Do domknięcia zostaje pełna automatyczna weryfikacja dostępności i reputacji docelowych domen.

### 🟡 149. Blokada treści wrażliwych

Zgłoszenia blokują podstawowe ryzykowne obietnice: gwarancję zdania egzaminu, kupowanie prawa jazdy, obchodzenie egzaminu lub nielegalne dokumenty. Do domknięcia zostaje szerszy system reguł antyspamowych i ewentualne wsparcie ręcznej klasyfikacji domen.
