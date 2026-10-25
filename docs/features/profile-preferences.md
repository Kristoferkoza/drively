# Preferencje profilu

Pozwala użytkownikowi zdecydować, jakie powiadomienia chce dostawać i jak
wygląda jego panel. Strona: **Profil > Preferencje**.

## Powiadomienia

Użytkownik decyduje, o czym ma być informowany. Każde ustawienie włącza się
i wyłącza niezależnie.

Kanał dostarczania jest jeden: **e-mail**. SMS i powiadomienia push nie są
oferowane, bo nie mają ścieżki dostarczenia, a przełącznik, który niczego nie
włącza, jest obietnicą bez pokrycia. Web zdjął te dwa przełączniki
(`L26-KOM-02`), mobile zrobił to samo (`L26-KOM-04`), a test pilnuje, żeby nie
wróciły.

Opis przełącznika, w panelu i w aplikacji mobilnej, mówi, co znaczy jego wyłączenie: na pocztę idą tylko
przypomnienia o lekcjach i prośba o ocenę kursu, a po wyłączeniu e-maila zostają
one w Powiadomieniach w aplikacji. Wiadomości o koncie (potwierdzenie adresu,
reset hasła) przychodzą niezależnie od tego przełącznika.

Rodzaje - o czym informujemy:

- **przypomnienia o lekcjach** - o zbliżających się jazdach,
- **przypomnienia o egzaminach** - o zbliżających się egzaminach,
- **wiadomości marketingowe** - zgoda na oferty i nowości; niezależna od
  pozostałych powiadomień.

„Aktualizacje postępów" nie ma tu odpowiednika: nic w produkcie nie tworzy
tego rodzaju powiadomienia, więc przełącznik zniknął z ekranu tym samym
mechanizmem, co wcześniej SMS i push.

## Widoczność sekcji nauki

Użytkownik może ukryć sekcję nauki z nawigacji panelu. Gdy jest włączona,
sekcja widnieje w bocznym menu i w dolnej nawigacji na telefonie; po wyłączeniu
znika z obu miejsc. Opis przełącznika wymienia tylko pozycje, które menu
naprawdę pokazuje: Wyszukiwarkę szkół dopiero z włączonym modułem
`marketplace`.

Zmiana działa od razu - nawigacja reaguje natychmiast, jeszcze zanim ustawienie
zostanie zapisane. Jeśli zapis się nie powiedzie, ustawienie wraca do
poprzedniego stanu.
