# Dokumenty kursanta

Kazdy kurs ma liste wymaganych dokumentow, ktore kursant musi dostarczyc, zanim
bedzie w pelni gotowy do nauki i egzaminu. Kursant dostarcza dokumenty szkole
poza systemem, a szkola odnotowuje je przy samym dokumencie: na karcie kursanta
albo w zakladce Kursanci > Dokumenty. Kursant widzi stan kazdej pozycji w
szczegolach swojego kursu (Moje kursy).

Zakładka Formalności kursanta, ta sama zakładka na karcie kursanta w panelu
szkoły i ekran formalności w aplikacji mobilnej pokazują **każdy wymóg
dokumentowy dokładnie raz**, na liście dokumentów, z jednym stanem liczonym z
wiersza dokumentu. Z tego samego wiersza liczy się gotowość do egzaminu, więc
lista i bramka egzaminu nie mogą się rozjechać.

Na webie karta „Wymagania formalne” stawia **dokumenty nad listą gotowości**,
bo to, co trzeba przynieść, jest pierwszym ruchem kursanta. Przy dokumencie,
który czeka na kursanta (brak albo do poprawy), kursant widzi zdanie: „Dokument
przynieś do biura szkoły albo pokaż go przed jazdą. Szkoła sama zmieni jego
stan.” Biuro tego zdania nie widzi. Nagłówek karty mówi „Spełnione: X z Y”,
liczone z pozycji, które dotyczą kursu (bez „nie dotyczy”).

## Jakie dokumenty sa wymagane

Dla kazdego aktywnego zapisu na kurs system tworzy liste wymaganych dokumentow:

- **PKK** - Profil Kandydata na Kierowce,
- **Orzeczenie lekarskie** - badanie lekarskie dopuszczajace do kursu,
- **Zgoda opiekuna** - zgoda rodzica lub opiekuna, wymagana dla osob, ktore w dniu
  rozpoczecia szkolenia byly ponizej 18 lat,
- **Orzeczenie psychologiczne** - wymagane dla kategorii zawodowych.

Wiersze powstają w chwili zapisu kursanta na kurs, niezależnie od tego, którą
drogą zapis nastąpił: przez panel szkoły, przez import listy kursantów, przez
checkout czy przez dane demonstracyjne. Zakładka Dokumenty pokazuje, co jest,
i sama niczego nie dopisuje.

Zgoda opiekuna jest wyjątkiem, bo zależy od daty urodzenia. Biuro może ją podać
w oknie „Zapisz kursanta” albo uzupełnić na karcie kursanta („Uzupełnij datę
urodzenia”), dopóki konto jej nie ma; daty już zapisanej biuro nie zmienia,
poprawia ją sam kursant w profilu. Plik importu o nią nie pyta. Zapis daty, z
panelu albo z profilu, zakłada brakujący wiersz zgody w trwających kursach.

Wymagany zestaw bierze się z katalogu kategorii, więc może się zmienić już po
utworzeniu kursu. Karta gotowości pokazuje wtedy nowy wymóg jako niespełnioną
pozycję listy, choć wiersza dokumentu jeszcze nie ma: karta czyta katalog i sama
niczego nie dopisuje. Wiersz powstaje przy pierwszym zapisie checklisty na tym
kursie, a od tej chwili wymóg stoi już tylko na liście dokumentów. Do tego czasu
zakładka Dokumenty go nie pokazuje, więc to biuro widzi zmianę pierwsze, na
karcie, i ono ją domyka.

Zgoda rodzica lub opiekuna jest widoczna tylko wtedy, gdy jest wymagana, albo
gdy ktoś ją już dostarczył. Pełnoletni kursant bez dostarczonej zgody nie widzi
tej pozycji wcale.

Lista dokumentow zalezy od kategorii prawa jazdy i wieku kursanta - osoby niepelnoletnie
dostaja zgode opiekuna, a kategorie zawodowe dodatkowo orzeczenie psychologiczne. Wiek
liczy sie raz, w dniu rozpoczecia szkolenia: kursant, ktory konczy 18 lat w trakcie
kursu, nie przestaje potrzebowac zgody, ktorej nigdy nie dostarczyl - wymog nie znika
z checklisty razem z jego pelnoletniescia.

## Obieg profilu PKK

Profil kandydata fizycznie wedruje: biuro pobiera go ze starostwa przed szkoleniem
i oddaje po jego zakonczeniu. To nie jest dokument, ktory produkt drukuje, tylko
rzecz, ktora ktos przenosi, wiec formularz formalnosci ma dwa osobne pola:
**Profil PKK pobrany ze starostwa** i **Profil PKK zwrocony do starostwa**.

Biuro zaznacza pole, a date zapisuje serwer i pokazuje ja pod polem. Ponowne
zaznaczenie nie przesuwa daty (profil wrocil wtedy, kiedy wrocil), a odznaczenie
kasuje zapis, bo pomylke trzeba dac sie cofnac. Pozycja **Zwrot profilu PKK do
starostwa** w pakiecie ukonczenia odhacza sie dokladnie tym polem.

Profil jest jeden na osobę i kategorię, a w danej chwili może go trzymać tylko
jedna szkoła. Gdy kursant ma kurs w dwóch szkołach, a profil pobrała ta druga,
formularz pierwszej zamiast obu pól pokazuje, że profil pobrała inna szkoła (bez
jej nazwy). Zapis checklisty w pierwszej szkole nie zmienia wtedy profilu i nie
może go zwrócić; pola wracają, gdy tamta szkoła odda profil do starostwa.

**Numer PKK wpisuje szkoła**, przy dokumencie PKK, gdy dostanie profil od
kursanta. Numer trafia do profilu kandydata tej osoby. Kursant widzi numer w
swoim profilu i w formalnościach kursu, ale sam go nie wpisuje ani nie poprawia.
Numer PKK ma 20 cyfr. Spacje wklejone w środku numeru znikają przy zapisie. Inny
ciąg backend odrzuca komunikatem przy polu numeru: „Numer PKK ma 20 cyfr,
wpisano 12.” albo „Numer PKK składa się wyłącznie z cyfr.”. Numery innych
dokumentów nie mają sprawdzanego formatu.

Szkoła widzi profil tylko w czasie szkolenia (kurs aktywny albo zawieszony, bo
zawieszenie nie kończy szkolenia), więc **zamknięcie kursu zamraża w nim stan
profilu**: numer PKK oraz daty pobrania i zwrotu. Książka ewidencji,
pakiet ukończenia i formalności zamkniętego kursu pokazują ten zamrożony stan,
nawet gdy profil zmieni się później. Zapis dokumentu zamkniętego kursu przechodzi,
ale numer z dokumentu PKK nie trafia już do profilu. Formalności zamkniętego
kursu zapisują się, gdy oba pola powtarzają zamrożony stan; ich zmiana kończy się
komunikatem „Kurs jest zamknięty, obiegu profilu PKK nie można już zmienić.”
Zwrot profilu trzeba więc odnotować przed zamknięciem kursu.

## Dostarczanie dokumentow

Kursant dostarcza dokument szkole poza systemem: przynosi go do biura albo
pokazuje przed jazda. Szkola odnotowuje ten fakt, zmieniajac status pozycji i
wpisujac numer dokumentu, jesli dokument go ma.

**Produkt nie przechowuje skanow ani zdjec dokumentow.** Trzyma wylacznie
rekord: rodzaj dokumentu, status, numer, notatke oraz to, kto i kiedy go
zweryfikowal. Skan orzeczenia lekarskiego to dana o zdrowiu, a jej
przechowywanie pociaga za soba obowiazki, ktorych sam rekord nie generuje, wiec
szkola oglada papier u siebie i zapisuje wylacznie wynik.

## Statusy dokumentu

Kazdy dokument ma jeden ze statusow:

- **Brak** - dokument nie zostal jeszcze dostarczony,
- **Otrzymany** - szkola dostala dokument poza systemem, ale jeszcze go nie zaakceptowala; w panelu szkoly ma te sama plakietke co Oczekuje, „Do weryfikacji”, a nazwe „Otrzymany” widac tylko przy wyborze statusu,
- **Oczekuje** - dokument czeka na decyzje szkoly,
- **Do poprawy** - dokument wymaga poprawy,
- **Zaakceptowany** - szkola zaakceptowala dokument,
- **Odrzucony** - szkola odrzucila dokument.

Samo dostarczenie dokumentu nie oznacza jeszcze spelnienia wymogu - musi on
zostac sprawdzony i zaakceptowany przez szkole.

Formalności czytają te statusy jako **cztery stany**, te same dla kursanta i
dla szkoły:

- **Brakuje** - status Brak,
- **Dostarczony, szkoła sprawdza** - Otrzymany albo Oczekuje,
- **Do poprawy** - Do poprawy albo Odrzucony,
- **Przyjęty** - Zaakceptowany.

### Zapis z nieaktualnego okna

Okno zmiany statusu zapamiętuje, w jakim stanie otwarto dokument. Zapis statusu, numeru i notatki odmawia z komunikatem „Ten wpis zmienił się, zanim zapisałeś swoje zmiany.”, jeśli w międzyczasie ktoś inny zmienił ten dokument. Bez tej odmowy druga osoba odrzuciłaby po cichu dokument, który pierwsza właśnie zaakceptowała. Po odmowie wystarczy odświeżyć stronę i zapisać jeszcze raz. Zapis bez znacznika, na przykład z innego klienta API, działa jak dotąd.

## Checklista formalności a dokumenty

Formularz „Zapisz checklistę" na karcie kursanta nie ma pól dokumentów ani
numeru PKK. Dokument obsługuje się przy nim samym: na liście dokumentów na karcie
kursanta osoba z uprawnieniem do dokumentów ma przycisk **Zmień status**, który
otwiera to samo okno co zakładka Dokumenty (status, numer dokumentu, notatka dla
kursanta). Dzięki temu stan dokumentu ma jedno źródło i jedno miejsce zapisu.

Zapis checklisty zakłada tylko brakujące wiersze dla typów, które kurs wymaga
(zob. wyżej), i nie zmienia statusu żadnego dokumentu.

## Ważność orzeczenia lekarskiego

Checklista formalności ma pole **Orzeczenie lekarskie ważne do**: **datę
ważności orzeczenia**. To ten sam mechanizm, który szkoła ma już
dla badań instruktora i przeglądu/OC/AC pojazdu - pole jest opcjonalne, a puste
oznacza „termin nieprowadzony", nigdy „wygasło".

Datę wpisuje i zmienia biuro (uprawnienie do zarządzania kursantami), z tego
samego okna „Zmień status" formalności. Kursant widzi datę wyłącznie do odczytu - na
karcie kursu i na liście dokumentów formalności - bez możliwości edycji.

Kończąca się data trafia do **skrzynki spraw operacyjnych** tak samo jak
terminy pracowników i pojazdów, więc biuro widzi ją razem z resztą zaległości
zamiast szukać po kartach poszczególnych kursantów.

## Akceptacja i gotowosc do kursu

Zakładka **Dokumenty** kursantów ma nad listą cztery kafle, po jednym na każdy
z czterech stanów, więc sumują się do liczby dokumentów: **Do weryfikacji**
(dostarczone, szkoła sprawdza; pierwszy, bo to praca biura), **Braki**, **Do
poprawy** i **Zaakceptowane**. Kafel jest linkiem: zawęża listę do swojego stanu
(`?stan=do-weryfikacji` i podobnie), a kliknięty drugi raz zdejmuje filtr.
Nazwisko w wierszu otwiera **Formalności** kursu tego kursanta.

Pracownik szkoly oglada dostarczony dokument i moze go zaakceptowac, odrzucic albo poprosic
o poprawe. Przy okazji szkola moze zapisac numer dokumentu i dodac notatke (np. co
poprawic) - notatke widzi kursant.

Dopiero przyjęty dokument spełnia wymóg. Kiedy wszystkie wymagane dokumenty są
przyjęte, kursant ma z głowy formalności potrzebne do dalszych kroków kursu i
egzaminu.

## Czego produkt nie przechowuje

Skanow i zdjec dokumentow kursanta nie ma w systemie i nigdy nie trafiaja na
dysk serwera. Zostaje sam rekord, ktory znika razem z kursem i kursantem.

Dlatego nie ma tu ani okresu retencji plikow, ani zadania czyszczacego, ani
kopii skanu w archiwum kopii zapasowych: nie ma czego kasowac. Wczesniej
zalaczniki wygasaly po 24 miesiacach i kasowala je osobna komenda, ale caly ten
mechanizm zniknal razem z przechowywaniem plikow.


## Kto moze odnotowywac i weryfikowac dokumenty

Modul Dokumenty ma **jedno uprawnienie**, niezaleznie od tego, skad wchodzisz.
Zmiana statusu z karty kursanta i zmiana go z listy dokumentow to ta sama
czynnosc, wiec pyta o to samo: uprawnienie do zarzadzania dokumentami.

Wczesniej karta kursanta pytala o zarzadzanie kursantami, a lista dokumentow o
zarzadzanie dokumentami. Pracownik biura z dostepem do dokumentow, ale bez
dostepu do kursantow, nie widzial na karcie przycisku, ktory backend by mu
przepuscil - i odwrotnie.


## Historia wygenerowanych dokumentow

Wydruk powstaje zawsze z **aktualnych** danych, wiec sam z siebie nie odpowiada
na pytanie, ktore zadaje kontrola: **ktora wersje kursant faktycznie dostal**.
Godziny bywaja korygowane, instruktor sie zmienia, wzor jest poprawiany - i
arkusz wydany w marcu przestaje byc odtwarzalny w czerwcu.

Dlatego przy generowaniu zaswiadczenia i umowy zapisuje sie **slad wersji**: kto,
kiedy, dla ktorego kursu, z ktorej wersji wzoru i skrot tresci, z ktorej dokument
powstal.

Nowy wpis powstaje **tylko wtedy, gdy tresc sie roznila**. Odswiezenie strony nie
jest zdarzeniem audytowym i nie zasypuje kilku prawdziwych wersji setkami
identycznych.

Samego pliku PDF **nie przechowujemy**. Skrot tresci wystarcza, zeby wykazac, co
zostalo wygenerowane, bez trzymania przez dziesiec lat kopii dokumentu z danymi
osobowymi.

## Formalności w aplikacji mobilnej

Kursant widzi swoje formalności na ekranie kursu, pod pozycją **Formalności**.
Ekran pokazuje to samo, co panel, ale poukładane według tego, **czyj jest
ruch**:

- **Do dostarczenia**, dokumenty, przy których czeka się na kursanta: brakuje
  albo do poprawy. Przy dokumencie do poprawy stoi powód, bo tylko on mówi, co
  naprawić.
- **Pozostałe dokumenty**, to, co szkoła już ma albo właśnie ogląda:
  dostarczony (szkoła sprawdza) albo przyjęty. Kursant nie musi tu nic robić.
- **Lista gotowości**, pozostałe wymagania kursu (teoria, pierwsza pomoc,
  jazdy, egzaminy wewnętrzne), z zaznaczeniem, które są odhaczone. Dokumentów
  na niej nie ma, bo stoją już wyżej.

Rozróżnienie „szkoła to ogląda" od „szkoła czeka na Ciebie" jest celowe: gdyby
oba stany wyglądały tak samo, lista czytałaby się jak praca domowa, którą
kursant już oddał.

## Pobranie kompletu jednego kursu

Karta pakietu zakończenia kursu (zakładka **Formalności** kursanta) ma przycisk **Pobierz komplet (ZIP)**. Zamiast
otwierać każdy dokument osobno i drukować go z przeglądarki, biuro dostaje jedno
archiwum z plikami PDF.

Licznik **Gotowe: n/m** na tej karcie liczy tylko dokumenty, które da się wydać.
Karta przeprowadzonych zajęć jest gotowa dopiero wtedy, gdy dokumentacja szkolenia
nie ma braków. Do tego czasu drukuje się jako szkic, a listę braków pokazuje karta
**Dokumentacja szkolenia** w zakładce **Jazdy**. Arkusz egzaminu wewnętrznego jest
gotowy, gdy egzamin ma wynik, zdany albo niezdany. Pakiet wskazuje wtedy ostatni
egzamin z wynikiem, a późniejszy termin zaplanowany albo odwołany go nie zasłania.

Każdy PDF powstaje z tej samej strony wydruku, którą otwiera przycisk
**Otwórz** przy dokumencie. Nie ma drugiego szablonu do utrzymywania: dokument w
archiwum i dokument na ekranie to jedna strona, wyrenderowana z uprawnieniami
osoby, która pobiera.

Do archiwum trafiają tylko dokumenty gotowe i mające własną stronę wydruku:
zaświadczenie, harmonogram teorii, umowa, karta przeprowadzonych zajęć i arkusz
egzaminu wewnętrznego. W środku leży też plik **spis.txt**, który wymienia, co
jest w archiwum, a co pominięto i dlaczego. Pominięty dokument ma **ten sam
powód**, który pakiet pokazuje na karcie. Zwrot profilu PKK i rozliczenie są
pozycjami kompletu, nie dokumentami do druku, więc spis je odnotowuje, ale PDF-a
z nich nie ma. Dokument, którego nie udało się przygotować, też jest pominięty z
powodem, a reszta archiwum powstaje normalnie. Gdy nie udał się żaden, pobranie
kończy się komunikatem o błędzie zamiast pustym archiwum.

Nazwy plików nie niosą nazwiska: folder to data zamknięcia kursu i pierwsze
osiem znaków jego identyfikatora (`2026-06-30-01d7c091`), pliki w nim są
ponumerowane w kolejności kompletu (`01-zaswiadczenie.pdf`). Kurs jeszcze
trwający dostaje w miejsce daty słowo `w-toku`.

Przygotowanie trwa kilka sekund, bo każdy dokument jest renderowany na nowo.
Przycisk w tym czasie mówi **Przygotowujemy komplet…** i nie przyjmuje drugiego
kliknięcia. Uprawnienia są te same co przy podglądzie pakietu: kurs innej
szkoły, albo kurs, którego osoba nie widzi, nie daje żadnego archiwum.

## Masowy eksport dokumentów końcowych

Biuro rzadko potrzebuje jednego kursu. Potrzebuje wszystkiego, co zamknęło się
w zeszłym miesiącu, albo wszystkiego, co jest gotowe do archiwizacji. Zakładka
**Kursanci → Eksport** zbiera pakiety końcowe wielu kursów naraz.

Kolejność jest odwrotna niż w większości eksportów: **najpierw liczba, potem
dokumenty**. Strona pokazuje, ile dokumentów w ilu kursach obejmuje wybrany
zakres, a pełną listę widać dopiero po kliknięciu. Podgląd i eksport liczą tak
samo, więc liczba przed startem jest liczbą na końcu, a nie szacunkiem.

Wybór zawężają dwa filtry: zakres dat zamknięcia kursu oraz przełącznik **Tylko
z wydanym zaświadczeniem**. Ten drugi odpowiada na pytanie „kto jest gotowy do
archiwizacji" i jest wyłączony domyślnie, bo to biuro decyduje, czy kurs bez
zaświadczenia ma trafić do zestawienia.

Każdy kurs, który wpadł w zakres, ale nie trafił do eksportu, jest **wymieniony
z powodem**, tym samym zdaniem, które pakiet kursanta pokazuje na jego karcie.
Kurs nie znika po cichu.

Eksport nie omija uprawnień. Każdy kurs przechodzi przez ten sam pakiet co
pojedynczy widok, więc instruktor eksportuje wyłącznie swoje kursy, a osoba bez
dostępu do finansów nie dostanie rozliczenia przez zestawienie zbiorcze.

Jedno zapytanie obejmuje najwyżej 200 kursów. Powyżej tej liczby eksport nie
tnie wyniku po cichu, tylko oddaje liczbę znalezionych kursów i prosi o
zawężenie zakresu. Nazwa pliku powstaje ze slugu szkoły i zakresu dat; nie ma w
niej żadnego nazwiska.

### Pobranie kompletu z eksportu

Pod liczbą dokumentów jest przycisk **Pobierz komplet (ZIP)**, główna akcja
ekranu; **Pokaż pełną listę** w pasku filtrów jest akcją drugorzędną, z obrysem.
Przycisk znika, gdy nie ma czego rozwinąć: lista jest już pełna albo zakres nie
ma żadnego dokumentu.
Archiwum powstaje
z tych samych filtrów, które widać na ekranie, więc zawiera dokładnie kursy z
listy. Każdy dokument jest drukowany do PDF z tej samej strony wydruku co
pojedynczy komplet kursu, z uprawnieniami osoby, która pobiera.

**Jedno pobranie obejmuje najwyżej 10 kursów**, a ekran mówi to przed
kliknięciem. Powód jest czasowy: każdy kurs to kilka sekund drukowania, a całe
pobranie mieści się w jednym żądaniu. Gdy zakres ma więcej kursów, przycisk
zostaje na swoim miejscu, ale jest wyłączony, a pod nim stoi powód „Zawęź zakres
dat, żeby pobrać komplet” z liczbą kursów w zakresie, powiązany z przyciskiem
dla czytnika ekranu. To nie jest błąd, tylko wskazówka, co zrobić; podgląd liczy
nadal do 200 kursów.

W archiwum każdy kurs ma własny folder nazwany datą zamknięcia i początkiem
identyfikatora kursu, bez nazwiska. Plik **spis.txt** w katalogu głównym mówi,
czyj jest który folder, co jest w każdym, co pominięto i dlaczego, oraz które
kursy z zakresu w ogóle nie trafiły do eksportu. Archiwum nazywa się tak, jak
zapowiada ekran (`dokumenty-<szkoła>-<od>-<do>.zip`).

Przygotowanie trwa do minuty. Przycisk mówi w tym czasie **Przygotowujemy
archiwum, to może potrwać do minuty** i nie przyjmuje drugiego kliknięcia. Po
pobraniu ekran podaje, ile dokumentów pobrano i ile pominięto. Dokument, którego
nie udało się wydrukować, jest pominięty z powodem, a reszta archiwum powstaje
normalnie; gdy nie udał się żaden, pobranie kończy się komunikatem zamiast
pustym plikiem.

Pobranie ma własny limit tempa, osobny od podglądu: 12 pobrań na godzinę na
osobę. Po jego wyczerpaniu komunikat mówi, za ile spróbować ponownie, a podgląd
działa dalej.

## Wersja wzoru dokumentu

Każdy drukowany dokument mówi, z którego wzoru powstał: linia na dole niesie
nazwę układu i **numer wersji szablonu**. Dzięki temu dwa zaświadczenia wydane w
odstępie kilku miesięcy da się odróżnić bez porównywania treści.

Wzór nie jest napisem, który ktoś poprawia. To zamknięty zestaw: wymagane pola,
kolejność sekcji i treść linii wersji. **Zmiana czegokolwiek z tej trójki oznacza
nową wersję**, a nie podmianę w istniejącej. Stare dokumenty zostają przy swojej
wersji, bo tak wygląda dokument, który ktoś dostał do ręki.

Wymagane pola nie są opisem, tylko warunkiem. Dokument, w którym zabrakłoby pola
wymaganego przez wzór (numeru zaświadczenia, nazwy ośrodka, imienia i nazwiska
kursanta), **nie wydrukuje się z pustym miejscem**, szkoła dostaje jasny błąd z
nazwą brakującego pola. Puste miejsce w takim dokumencie wygląda na skończony
dokument i to jest gorsze niż odmowa.

Wzory żyją w kodzie i jest ich dziś kilka: zaświadczenie o ukończeniu szkolenia,
umowa o szkolenie i harmonogram zajęć teoretycznych. Edytora wzorów nie ma
świadomie.

Umowa o szkolenie jest w wersji 2, nadal roboczej i czekającej na weryfikację
prawną. Nad podpisami stoi zdanie „Umowę zawarto w miejscowości … dnia …”.
Miejscowość to miasto szkoły, a gdy szkoła go nie podała, linia do wpisania.
Data jest zawsze linią do wpisania ręcznie: produkt nie zna dnia zawarcia umowy,
a data wydruku nie jest tą datą.

Strony wydruku dokumentów kursanta (umowa, zaświadczenie, harmonogram teorii,
arkusz egzaminu wewnętrznego i karta przeprowadzonych zajęć) mają na ekranie
jedną szerokość, arkusza A4, na którym się drukują. Tytuł stoi tylko na samym
dokumencie; nad nim zostają opis i przyciski powrotu oraz druku.
