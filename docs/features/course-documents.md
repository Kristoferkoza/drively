# Dokumenty kursanta

Kazdy kurs ma liste wymaganych dokumentow, ktore kursant musi dostarczyc, zanim
bedzie w pelni gotowy do nauki i egzaminu. Kursant wgrywa dokumenty w szczegolach
swojego kursu (Moje kursy), a szkola sprawdza je w zakladce Kursanci > Dokumenty.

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

Zgoda opiekuna jest wyjątkiem, bo zależy od daty urodzenia, o którą nie pyta ani
formularz zapisu, ani plik importu. Kursant podaje ją sam w swoim profilu i
dopiero wtedy wiadomo, czy zgoda jest potrzebna, więc to zapis daty zakłada
brakujący wiersz w jego trwających kursach.

Wymagany zestaw bierze się z katalogu kategorii, więc może się zmienić już po
utworzeniu kursu. Karta gotowości pokazuje wtedy nowy wymóg jako niespełniony,
choć wiersza dokumentu jeszcze nie ma: karta czyta katalog, nie listę wierszy, i
sama niczego nie dopisuje. Wiersz powstaje przy pierwszym zapisie checklisty na
tym kursie, tak samo jak dla każdego innego wymaganego typu. Do tego czasu
zakładka Dokumenty i lista kursanta go nie pokazują, więc to biuro widzi zmianę
pierwsze, na karcie, i ono ją domyka.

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

## Wgrywanie dokumentow

Kursant wgrywa plik dla kazdego wymaganego dokumentu z poziomu szczegolow kursu.
Szkola moze wgrac plik za kursanta, jesli dostala dokument poza systemem (np. papierowo).

Obslugiwane formaty: PDF, JPG/JPEG, PNG oraz WEBP. Maksymalny rozmiar pliku to 10 MB.

Dokument mozna wgrywac wielokrotnie - jako aktualny pokazywany jest zawsze najnowszy
plik, a poprzednie wersje pozostaja zapisane w historii.

## Usuwanie załącznika

Dwoje kursantów o tym samym nazwisku to codzienność biura, więc plik trafia
czasem na dokument niewłaściwej osoby. Taki załącznik da się usunąć z tego
samego okna „Obsłuż", w którym trafił na dokument - potrzebne jest to samo
uprawnienie do zarządzania dokumentami, co przy wgrywaniu. Usunięcie kasuje
zarówno wpis, jak i sam plik na dysku, i jest nieodwracalne.

Usunięcie załącznika nie zmienia statusu dokumentu: status to osobna decyzja
szkoły, niezależna od tego, jakie pliki są akurat podpięte (np. „Otrzymany"
może oznaczać papier przyniesiony osobiście, bez żadnego wgranego pliku), więc
skasowanie skanu jej nie przesądza. Jeśli status miał się zmienić, szkoła robi
to osobno, tym samym formularzem, którym akceptuje albo odrzuca dokument.

## Statusy dokumentu

Kazdy dokument ma jeden ze statusow:

- **Brak** - dokument nie zostal jeszcze dostarczony,
- **Otrzymany** - szkola dostala dokument poza systemem, ale jeszcze go nie zaakceptowala,
- **Oczekuje** - plik zostal przeslany i czeka na weryfikacje szkoly,
- **Do poprawy** - dokument wymaga poprawy,
- **Zaakceptowany** - szkola zaakceptowala dokument,
- **Odrzucony** - szkola odrzucila dokument.

Wgranie pliku zawsze ustawia status na "Oczekuje". Samo wgranie nie oznacza jeszcze
spelnienia wymogu - dokument musi zostac sprawdzony i zaakceptowany przez szkole.

## Checklista formalności a status dokumentu

Karta kursanta ma też formularz "Zapisz checklistę" z polami typu "Orzeczenie
lekarskie dostarczone". To skrót do akceptacji: zaznaczenie pola akceptuje
dokument, tak samo jakby ktoś zrobił to z listy Dokumenty.

Odznaczenie pola nie kasuje tego, co kursant przysłał. Cofa akceptację tylko
wtedy, gdy dokument był faktycznie zaakceptowany - dla dokumentu, który czeka
na weryfikację, został odrzucony albo wymaga poprawy, checklista nic nie
zmienia, nawet jeśli formularz zapisuje się z polem odznaczonym, bo pole nigdy
nie było zaznaczone. Zapis samej notatki, bez dotykania pól wyboru, nigdy nie
zmienia żadnego statusu dokumentu.

Formularz wysyła wszystkie pola checklisty naraz, także te, których nie
pokazał (np. pole orzeczenia psychologicznego nie renderuje się dla kategorii,
która go nie wymaga). Zapis checklisty tworzy nowy wiersz dokumentu wyłącznie
dla typu, który ten kurs faktycznie wymaga wedle kategorii i wieku - inaczej
dorosła osoba na kategorii B dostawałaby do dostarczenia zgodę opiekuna i
orzeczenie psychologiczne, których nikt od niej nie wymaga. Wiersz, który już
istnieje (bo powstał, gdy dany typ jeszcze był wymagany), checklista nadal
może zaktualizować.

## Ważność orzeczenia lekarskiego

Checklista formalności ma przy pozycji „Orzeczenie lekarskie dostarczone" drugie
pole: **datę ważności orzeczenia**. To ten sam mechanizm, który szkoła ma już
dla badań instruktora i przeglądu/OC/AC pojazdu - pole jest opcjonalne, a puste
oznacza „termin nieprowadzony", nigdy „wygasło".

Datę wpisuje i zmienia biuro (uprawnienie do zarządzania kursantami), z tego
samego okna „Obsłuż" formalności. Kursant widzi datę wyłącznie do odczytu - na
karcie kursu i na liście dokumentów formalności - bez możliwości edycji.

Kończąca się data trafia do **skrzynki spraw operacyjnych** tak samo jak
terminy pracowników i pojazdów, więc biuro widzi ją razem z resztą zaległości
zamiast szukać po kartach poszczególnych kursantów.

## Akceptacja i gotowosc do kursu

Pracownik szkoly sprawdza najnowszy plik i moze go zaakceptowac, odrzucic albo poprosic
o poprawe. Przy okazji szkola moze zapisac numer dokumentu i dodac notatke (np. co
poprawic) - notatke widzi kursant.

Dopiero zaakceptowany dokument odhacza pozycje na liscie gotowosci kursanta. Kiedy
wszystkie wymagane dokumenty sa zaakceptowane, kursant ma z glowy formalnosci potrzebne
do dalszych krokow kursu i egzaminu.

## Jak dlugo zyja przeslane pliki

Przeslany plik to skan wlasnych papierow kursanta - PKK, orzeczenia lekarskiego,
zgody opiekuna - wiec jest to najwrazliwsza rzecz, jaka system przechowuje.
Dlatego plik **znika razem ze swoim wpisem**: usuniecie zalacznika, kursu,
kursanta czy calej szkoly kasuje takze sam plik z dysku. Wczesniej wpis znikal,
a plik zostawal - skan lezal dalej na serwerze, a w bazie nie bylo juz niczego,
co by na niego wskazywalo.

Niezaleznie od tego pliki **wygasaja z czasem**. Zalacznik jest kasowany po
**24 miesiacach od przeslania**, ale tylko wtedy, gdy kurs nie jest juz
aktywny. Trwajacy kurs trzyma swoje dokumenty przy zyciu niezaleznie od tego,
jak dlugo trwa - kursowi, ktory przeciagnal sie ponad dwa lata, papiery nie
znikna w trakcie.

Okres 24 miesięcy to **decyzja produktowa przez analogię do § 18
rozporządzenia, nie wymóg prawny**: żaden przepis nie mówi o tych skanach, więc
przyjęto ten sam okres, który obowiązuje kartę przeprowadzonych zajęć, zamiast
wymyślać drugi. Dziesięcioletni zegar książki ewidencji odrzucono, bo trzymałby
dane osobowe pięć razy dłużej, niż cokolwiek tego wymaga, a RODO każe taki okres
uzasadnić (decyzja właściciela, 2026-09-05).

Kasowanie uruchamia komenda `purge_expired_document_attachments` (z `--dry-run`
do podgladu, ile zalacznikow jest wymagalnych). Komenda jest idempotentna i
biegnie raz na dobę z harmonogramu `run_scheduled_tasks`, tak jak niszczenie
kart zajęć; można ją też uruchomić ręcznie.


## Kto moze wgrywac i weryfikowac dokumenty

Modul Dokumenty ma **jedno uprawnienie**, niezaleznie od tego, skad wchodzisz.
Wgranie dokumentu z karty kursanta i wgranie go z listy dokumentow to ta sama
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

- **Do dostarczenia**, dokumenty, przy których czeka się na kursanta: brak,
  do poprawy albo odrzucony. Przy dokumencie do poprawy stoi powód, bo tylko on
  mówi, co naprawić.
- **Pozostałe dokumenty**, to, co szkoła już ma albo właśnie ogląda:
  otrzymany, do weryfikacji, zaakceptowany. Kursant nie musi tu nic robić.
- **Lista gotowości**, pozycje wymagane przez kurs, z zaznaczeniem, które są
  odhaczone.

Rozróżnienie „szkoła to ogląda" od „szkoła czeka na Ciebie" jest celowe: gdyby
oba stany wyglądały tak samo, lista czytałaby się jak praca domowa, którą
kursant już oddał.

### Wysyłanie dokumentu z telefonu

Przy dokumencie, który czeka na kursanta, są dwa przyciski: **Zrób zdjęcie** i
**Wybierz z galerii**. Aparat jest pierwszy, bo o to w robieniu tego na
telefonie chodzi, orzeczenie leży na stole, a nie w folderze.

Aplikacja przyjmuje JPG, PNG i WEBP do 10 MB. Zdjęcie z aparatu jest
zapisywane w jakości wystarczającej, żeby tekst dokumentu był czytelny, ale
niższej niż pełna: pełna jakość regularnie przekracza limit, a kursant
dowiadywałby się o tym dopiero po odrzuceniu. Rozmiar sprawdzamy jeszcze przed
wysłaniem, bo liczba prób wysłania w ciągu doby jest ograniczona.

Po wysłaniu dokument dostaje status **Do weryfikacji**, decyzję podejmuje
szkoła. Jeśli aplikacja nie dostanie dostępu do aparatu albo do zdjęć, mówi o
tym wprost i odsyła do ustawień telefonu.

Plików PDF nie wyślesz jeszcze z aplikacji, tę drogę obsługuje panel.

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
