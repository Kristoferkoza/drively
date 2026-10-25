# Kursy

> **Zakup wyłączony do 2027.** Do końca 2026 kurs sprzedaje szkoła poza
> Drively, więc wybór oferty w wyszukiwarce, checkout i blokowanie zapisu na
> pojemności są zgaszone (flaga `NEXT_PUBLIC_FEATURE_MARKETPLACE`, trasy
> odpowiadają 404). Cykl życia kursu po zapisie, czyli dokumenty, jazdy,
> teoria i egzaminy, działa normalnie. Powód i termin powrotu: `PRODUCT.md` §13.

## Zapis kursanta przez szkołę

Przy wyłączonym checkoucie kursanta zapisuje szkoła, z zakładki **Kursanci**,
przyciskiem „Zapisz kursanta". Formularz zbiera cztery rzeczy: adres e-mail,
imię i nazwisko, kurs z cennika szkoły, uzgodnioną cenę i datę rozpoczęcia.
Opcjonalnie przyjmuje datę urodzenia, od której zależy wymóg zgody rodzica lub
opiekuna (`course-documents.md`).

Godziny teorii i praktyki **nie są wpisywane ręcznie**, tylko biorą się z
wybranej pozycji cennika, bo rozporządzenie wiąże je z kategorią. Dlatego szkoła
bez ani jednej pozycji w cenniku widzi w tym miejscu odnośnik do jego
uzupełnienia zamiast formularza. Cena jest odwrotnie: cennik mówi, co szkoła
ogłasza, a pole mówi, co uzgodniła z tą osobą. Lista kursów pokazuje cenę z
cennika przy każdej pozycji, a wybór kursu podstawia ją w polu ceny. Gdy biuro
wpisze własną kwotę, zmiana kursu już jej nie nadpisuje. Pole nie ma przykładowej
kwoty, bo szary przykład wyglądał jak cena już wpisana.

Harmonogram wpłat ustala się po zapisie, na karcie kursanta, tam gdzie i tak
edytuje się raty.

Adres e-mail rozstrzyga, kogo zapisujemy. Adres nieznany zakłada konto bez hasła
i bez żadnej zgody: ta osoba o nic nie prosiła, więc do czasu zaproszenia
(`PANEL-03`) nie może się zalogować. Adres, który należy do konta niezwiązanego
z tą szkołą, jest **odrzucany**: lista kursantów czyta imię, nazwisko i telefon
z konta, więc dopisanie obcej osoby oznaczałoby wydanie jej danych temu, kto
zgadł adres. Pracownik z zakresem oddziałów albo własnych kursantów przyjmuje
istniejące konto tylko wtedy, gdy ta osoba ma kurs w jego zasięgu albo pracuje
w szkole; kursant znany tylko innemu oddziałowi jest odrzucany tak samo, bo nowy
kurs trafiłby do oddziału piszącego i pokazałby mu dane kursanta, którego nie widzi.
Kursanta, który ma już konto, szkoła przyjmuje kodem dostępu.

Każdy zapis notuje, kto go utworzył.

Import z linii poleceń zostaje dla przenoszenia całego rocznika naraz.

Kurs to nauka jazdy w konkretnej szkole na wybrana kategorie prawa jazdy - od
zapisu i platnosci, przez dokumenty i jazdy, az po egzaminy. Kursant wybiera i
kupuje kurs w wyszukiwarce oraz na profilu szkoly (**Wyszukiwarka > Szkoly**), a
potem prowadzi go w sekcji **Moje kursy**. Szkola uklada oferte kursow w swoim
panelu i obsluguje kursantow w zakladce **Kursanci**.

Pusta lista **Moje kursy** mówi, że kurs pojawi się, gdy szkoła wpisze zapis, a przy
zapisie, który już był, każe odezwać się do szkoły. Gdy aktywny kurs nie ma
zaplanowanej jazdy, przycisk prowadzi do jazd tego kursu (przy kilku kursach
opis wskazuje listę poniżej). Gdy kursów nie ma, a prośba o dołączenie do szkoły
czeka na rozpatrzenie, w miejscu pustej listy stoi ta prośba (szkoła, miasto, data
wysłania), tak jak na **Starcie**. Pod prośbą stoi „Gdy szkoła odpowie, zobaczysz
to tutaj.”, bez obiecanego czasu odpowiedzi, bo ten zależy od szkoły.

## Czym jest kurs i jego warianty

Szkola publikuje oferte kursu dla danej kategorii - z nazwa, cena bazowa oraz
liczba godzin teorii i praktyki. Liczba godzin teorii to godziny wykladow razem
z godzinami pierwszej pomocy - dla kat. B to 26 h wykladow + 4 h pierwszej
pomocy = 30 h razem, zgodnie z § 9 ust. 1 pkt 1 rozporzadzenia szkoleniowego
(Dz.U. 2018 poz. 1885); pierwsza pomoc nigdy nie jest doliczana osobno ani
przed, ani po zaplacie. W obrebie jednej oferty kurs moze miec kilka
**wariantow**, czyli sposobow realizacji tego samego kursu bazowego. Przyklady
wariantow:

- **standardowy**,
- **przyspieszony** (ekspres),
- **weekendowy**,
- **indywidualny**,
- **automat**,
- **tylko praktyka**.

Wariant to nie to samo co sposob realizacji teorii - teorie wybiera sie osobno.
Kazdy wariant ma wlasna cene (wieksza od 0 zl; wariant ani oferta bez ceny nie
przyjmuja zapisu przez checkout) oraz liczbe godzin teorii i praktyki, dlatego na
karcie szkoly cena "od" uwzglednia najtanszy dostepny wariant. W szczegolach
szkoly warianty widac w cenniku kursu, razem z cena i liczba godzin. Wariant
kursu jest tez jednym z podstawowych filtrow wyszukiwarki - obok kategorii i
sortowania.

Cenę bazową i cenę wariantu wpisuje się w pełnych złotych, także ze spacją
tysięcy; kwotę z groszami formularz odrzuca zdaniem „Podaj kwotę w pełnych złotych, np. 1200.”. Pola cen mają w
etykiecie „(zł)”, a pola teorii i praktyki „(godz.)”.

## Liczba miejsc w ofercie

Szkola moze podac, ile osob przyjmuje na dana oferte. To pole jest
**opcjonalne**, a jego brak znaczy „szkola nic o tym nie powiedziala" - nie
„bez limitu". Oferta bez podanej liczby miejsc nie pokazuje o nich zdania,
zamiast pokazywac kreske albo zmyslona liczbe.

Miejsce zajmuje kurs, ktory sie nie zakonczyl - takze kurs **zawieszony**,
bo kursant ma do czego wrocic. Kurs zakonczony zwalnia miejsce.

Kiedy miejsc zabraknie, wyszukiwarka i profil pisza „Brak wolnych miejsc", a
przycisk zapisu znika: wyslanie kogos do zalozenia konta na kurs, ktorego nie da
sie kupic, to slepy zaulek. Checkout odmawia jeszcze raz po swojej stronie, w
tej samej transakcji co platnosc i za blokada na wierszu oferty - dlatego dwie
osoby kupujace ostatnie miejsce w tej samej chwili ustawiaja sie w kolejce, a
druga dostaje odmowe **przed** obciazeniem, nie zwrot po nim. Miejsca nie sa
rezerwowane bez pieniedzy, wiec nie ma czegos takiego jak wygasajaca rezerwacja.

Szkola moze obnizyc liczbe miejsc ponizej liczby juz zapisanych - tak sie
zamyka sprzedaz - i nikt przez to nie wypada z kursu.

Zainteresowanie kursem w komplecie nie przepada: przy pelnej ofercie stoi
formularz **listy oczekujacych**, opisany w
[`student-leads.md`](student-leads.md).

## Sposob realizacji teorii

Teorie kursant wybiera osobno od wariantu, w trzech opcjach:

- **online** - teoria zdalna,
- **stacjonarnie** - teoria w szkole,
- **bez teorii** - kurs bez czesci teoretycznej.

Przy kazdej opcji widac jej status po prawej stronie: **w cenie kursu**,
**doplata** albo **niedostepne**. Opcji, ktorej szkola nie oferuje, nie da sie
wybrac, ale zostaje widoczna z wyjasnieniem. Jesli wybrany wariant zawiera
obowiazkowe godziny teorii, opcja "bez teorii" jest niedostepna; a gdy wariant
nie ma zadnych godzin teorii, "bez teorii" jest wybierane automatycznie.

## Dodatki do kursu

Do kursu mozna dokupic dodatkowe uslugi - to osobna rzecz niz wariant. Typowy
dodatek to **jazdy doszkalajace**, ktore dobiera sie ilosciowo (np. 10 godzin), w
zakresie ustawionym przez szkole i z progami rabatowymi (im wiecej godzin, tym
nizsza cena za godzine). Darmowe dodatki, np. badanie lekarskie w cenie kursu, sa
zaznaczone od razu i opisane jako **darmowe**. Wybor wariantu, teorii i dodatkow
zostaje zapamietany, wiec mozna wrocic do niego z platnosci bez utraty ustawien.

## Cykl zycia kursu

Kurs przechodzi przez kolejne etapy - od wyboru oferty do egzaminu panstwowego:

1. **Oferta** - kursant wybiera kurs, wariant, sposob realizacji teorii oraz
   ewentualne dodatki.
2. **Platnosc** - kursant placi za kurs; kurs zostaje zalozony dopiero po udanej
   platnosci.
3. **Zapis** - powstaje aktywny kurs kursanta w danej szkole i kategorii, z data
   startu, cena i statusem.
4. **Dokumenty** - kursant dostarcza wymagane dokumenty (m.in. PKK, orzeczenie
   lekarskie, zgoda opiekuna dla niepelnoletnich), a szkola je akceptuje.
5. **Lekcje** - kursant jezdzi na jazdach praktycznych; zakonczone jazdy zliczaja
   sie do postepu praktyki.
6. **Egzaminy wewnetrzne** - szkola przeprowadza wewnetrzny egzamin teoretyczny i
   praktyczny.
7. **Egzaminy WORD** - kursant wpisuje terminy i wyniki panstwowych egzaminow
   WORD; na razie nie ma automatycznej integracji z WORD.

Zdane egzaminy wewnetrzne, zdana teoria i zrealizowane jazdy odhaczaja pozycje
na **liscie gotowosci** kursanta. Dokumenty stoja obok niej, kazdy dokladnie raz,
w jednym z czterech stanow: brakuje, dostarczony (szkola sprawdza), do poprawy,
przyjety. Gotowosc do egzaminu liczy sie z tych samych dokumentow. Pozycja
liczona z samych dokumentow nazywa sie **„Dokumenty do egzaminu teoretycznego”**
(„Spelnione, gdy komplet dokumentow jest przyjety”): obok „Teoria ukonczona:
Brakuje” dawna nazwa „Gotowosc do egzaminu teoretycznego” czytala sie jak
ukonczona teoria. Klucz w API (`theoryExamReady`) jest bez zmian.

## Postęp kursu

Karta kursu z postępem stoi **tylko na przeglądzie kursu**, między nagłówkiem
strony a zakładkami. Zakładki Jazdy, Formalności, Egzaminy i Wiadomości
zaczynają się od samych zakładek, bo na telefonie karta zajmowała cały pierwszy
ekran każdej z nich. Nazwę kursu podaje raz nagłówek strony, więc karta zaczyna
się od szkoły.

Kursant widzi swój postęp praktyki jazdy w tej samej formie na karcie kursu na
liście **Moje kursy** i w szczegółach kursu, a blok kursu na **Starcie** i ekran
kursu w aplikacji mobilnej podają tę samą liczbę **wykorzystanych** godzin (z
nieobecnościami i godzinami przepadłymi przy późnym odwołaniu), nie same
przejechane. Plakietka w zakładce Jazdy mówi, ile godzin jest jeszcze **do
zarezerwowania**. Na liście i w szczegółach widać godziny **wykorzystane**,
**wykorzystane+zarezerwowane** (zaplanowane lub zaproponowane na przyszłość)
oraz **limit** kursu, w formie wykorzystane / wykorzystane+zarezerwowane /
limit. Znaczenie tych trzech liczb stoi obok nich na stałe, nie tylko w
podpowiedzi po najechaniu kursorem, bo na dotykowym ekranie nie ma najechania.
Zaplanowane jazdy z góry rezerwują godziny, więc nie da się zaplanować więcej
jazd, niż przewiduje kurs; godzina liczy się ostatecznie dopiero po
zakończonej jeździe, a odwołanie zwalnia rezerwację. Obok postępu kursant
widzi też swoje dokumenty, egzaminy i listę gotowości.

Pasek **teorii** pokazuje jedną liczbę godzin, zgodną z tą z oferty (np. 30 h
dla kat. B) - pierwsza pomoc jest w nim policzona jako podkategoria, z
podpisem „X/26 godz. teorii + Y/4 godz. pierwszej pomocy", a nie osobnym, trzecim paskiem obok
teorii i praktyki. To samo zdanie stoi na karcie kursanta w panelu szkoły, w § 2
umowy („26 godz. teorii + 4 godz. pierwszej pomocy”) oraz na karcie i wydruku
zaświadczenia o ukończeniu szkolenia. Kategoria bez wymaganej pierwszej pomocy
ma samo „godz. teorii”, a zaświadczenie wydane, zanim migawka zapisywała
pierwszą pomoc, drukuje tylko godziny teorii. Prawnie jest to bowiem część tych samych godzin teorii
(§ 9 ust. 1 pkt 1 rozporządzenia szkoleniowego, Dz.U. 2018 poz. 1885; pełna
tabela w `docs/research/2026-08-14-egzamin-teoretyczny-pl.md` §4.1), więc
liczenie jej osobno zawyżałoby sumę godzin kursu ponad to, co kursant widział
przed zapłatą. Liczba wymaganych godzin pierwszej pomocy zależy od kategorii:
1 h dla AM, 4 h dla A1/A2/A/B1/B/T oraz pozwolenia tramwajowego, 0 h dla
C1/C/D1/D (uznane z kat. B, § 5 ust. 4) i 0 h dla kategorii z przyczepą (B+E,
C1+E, C+E, D1+E, D+E), bo te w ogóle nie mają ustawowego minimum teorii.

## „Co teraz?" w aplikacji mobilnej

Ekran startowy aplikacji odpowiada na jedno pytanie: **co jest teraz po Twojej
stronie**. Zamiast liczników pokazuje listę spraw, uporządkowaną według tego,
jak szybko tracą ważność:

1. **propozycja terminu od szkoły**, jako jedyna sama wygasa, więc stoi na
   górze i jest osobną sprawą, a nie „najbliższą jazdą";
2. **najbliższa potwierdzona jazda**, data, godzina, instruktor i miejsce
   startu;
3. **płatność**, osobno „kurs czeka na opłatę" i „płatność nie doszła do
   skutku", bo kursant, któremu przelew się nie powiódł, jest przekonany, że
   zapłacił. Rata, którą harmonogram szkoły oznacza jako zaległą (flaga z
   backendu, aplikacja nie liczy jej z dat), to sprawa „Opłać zaległą ratę” z
   najstarszym minionym terminem i kwotą zaległości. Zastępuje wtedy „kurs
   czeka na opłatę”, bo mówi to samo dokładniej;
4. **formalności**, dokumenty, na które szkoła czeka: brakuje albo do
   poprawy. To ruch kursanta i blokuje egzamin, więc stoi wyżej niż rzeczy,
   z którymi i tak nic nie zrobi;
5. **brak przydzielonego instruktora**, bez niego nie da się umówić jazdy;
6. **teoria**, część, którą kursant rusza sam, kiedy chce.

Przy jednym brakującym dokumencie tytuł mówi, o który chodzi, a wiersz pod
nim cytuje **powód odrzucenia albo poprawy**: to jedyne zdanie, które mówi,
co naprawić. Przy kilku tytuł podaje liczbę, a wiersz wylicza nazwy.
Dokumenty, które szkoła właśnie ogląda albo już przyjęła, na liście spraw nie
występują: kursant już swoje zrobił.

Zaliczona teoria i skompletowane formalności zostają na liście jako wpisy
wyciszone („nic tu nie musisz robić"), żeby widać było też to, co już z
głowy.

Lista powstaje z danych, które aplikacja i tak pobiera, nie ma osobnego
źródła „feedu". Kursant bez kursu widzi zaproszenie do nauki teorii, a kursant
bez zaległości informację, że nic nie czeka.

## Kalendarz jazd w aplikacji mobilnej

Ekran **Jazdy** w kursie pokazuje **jeden miesiąc naraz**, ze strzałkami w tył
i w przód. Miesiąc jest jednostką, o którą kursant pyta („co jeździłem w
czerwcu", „co mi zostało w tym miesiącu"), i jednocześnie największym
zakresem, jaki backend przyjmuje w jednym wywołaniu.

Wcześniej ekran pokazywał sztywne trzydzieści dni **licząc od dzisiaj**, więc
nie odpowiadał na żadne z tych pytań: przeszłe jazdy były po prostu
nieosiągalne, a granica okna nie odpowiadała niczemu w kalendarzu.

Pod nazwą miesiąca stoi jedno zdanie podsumowania: ile jazd **odbytych**, ile
**zaplanowanych**. Liczone są po statusie, nie po kolorze, jazda odwołana i
propozycja, która wygasła, dzielą wyciszony kolor z rzeczami zupełnie innymi,
a jazda, która się nie odbyła, nie może być policzona jak odbyta. Co nie jest
ani odbyte, ani przed kursantem, nie trafia do podsumowania, zamiast wpadać do
sumy, która przestałaby cokolwiek znaczyć.

W tym samym zapytaniu backend zwraca też wolne terminy do rezerwacji. Ekran je
pomija: rezerwacja to osobna czynność i osobny ekran.

## Umawianie jazdy w aplikacji mobilnej

Ekran **Umów jazdę** pokazuje wolne terminy, które przygotował przypisany
instruktor, na **najbliższe 30 dni**. Nie ma tu siatki miesiąca: rezerwację
zadaje się pytaniem „kiedy najbliżej", a nie „co w lipcu", a widok miesiąca
otwierałby się na dniach, które już minęły.

Nad listą biegnie przewijany pasek wszystkich dni okna. Kropka znaczy, że lista
poniżej ma na ten dzień termin, a dotknięcie przewija ją do tego dnia; dzień bez
kropki nic nie robi. Pasek czyta tę samą odpowiedź co lista, bez osobnego
zapytania, więc kropka nigdy nie obiecuje dnia, którego lista nie pokazuje. Web
liczy swoje kropki z innego zapytania (wolne terminy dowolnej długości), a
komórka pokazuje tylko jazdy 90-minutowe, więc tu źródłem jest sama lista.

Dzień to nagłówek, a termin to sam przycisk z godziną. Pojazd siedzi w opisie
dla czytnika ekranu, bo liczy się przy potwierdzaniu, a nie przy przeglądaniu
ośmiu okienek w poszukiwaniu tego, które pasuje.

**Aplikacja nigdy nie wysyła własnej godziny.** Wysyła identyfikator terminu, a
serwer sam ustala z niego instruktora, pojazd i godziny, pod blokadą wiersza,
więc dwoje kursantów walczących o to samo okienko nie wygra obojga. Ten, kto
przegra, dostaje o tym zdanie od serwera („ten termin właśnie przestał być
wolny"), zamiast jazdy, która nie istnieje.

**Brak terminów ma dwie różne przyczyny i dwa różne komunikaty.** Backend na
prośbę o jazdę dłuższą niż pozostałe godziny odpowiada **pustą listą, nie
błędem**, więc „instruktor nic nie wystawił" i „nie masz już tylu godzin"
przychodzą wyglądając identycznie. Odesłanie kursanta do szkoły, gdy naprawdę
skończyły mu się godziny kursu, byłoby wysłaniem go w złe miejsce.

Przycisk **Umów kolejną jazdę** pokazuje się na ekranie kursu tylko wtedy, gdy
kurs ma status **aktywny** i kursant ma przypisanego instruktora. Bez
przypisanego instruktora nikt nie wystawia terminów, a przycisk prowadziłby na
ekran trwale pusty. Dla kursu zawieszonego albo zakończonego backend w ogóle
nie rozpoznaje zapisu jako aktywnego (`available-slots` odpowiada wtedy błędem
404), więc przycisk bez tego warunku prowadziłby na ekran z komunikatem
wyglądającym jak przejściowa awaria sieci, mimo że przyczyna jest trwała.

**Brak przypisanego instruktora na poziomie kursu chowa tylko nowe wolne
terminy, nigdy już zaplanowanych jazd.** Kalendarz kursu (na webie w
**Moje kursy > Jazdy**, na komórce w ekranie **Jazdy** kursu) zawsze pokazuje
kursantowi jego własne jazdy, każda ma już swój termin, instruktora i pojazd
niezależnie od tego, czy kurs ma przypisanego instruktora. Sekcja wolnych
terminów zostaje pusta tylko dopóty, dopóki szkoła kogoś nie przypisze, bo
dopiero wtedy backend ma czyj grafik pokazać.

### Propozycje, przełożenie i odwołanie

Akcje siedzą **przy jeździe na liście**, a nie na osobnym ekranie szczegółu:
karta i tak niesie wszystko, co o jeździe wiadomo, więc dodatkowe kliknięcie
prowadziłoby do tej samej treści.

- **Propozycja od szkoły**. *Potwierdzam* albo *Nie mogę*. O tym, czy
  propozycja jest jeszcze do odpowiedzi, decyduje backend (`proposalActionable`),
  a nie aplikacja licząca czas do wygaśnięcia po swojemu.
- **Potwierdzona jazda**. *Przełóż* i *Odwołaj*.

Te dwie akcje rządzą się **różnymi regułami** i aplikacja to pokazuje:

- **Przełożenie** jest możliwe tylko **poza oknem polityki szkoły**. Bliżej
  jazdy przycisk znika, a na jego miejscu stoi zdanie mówiące, ile godzin
  wcześniej trzeba było zdążyć i co zostaje.
- **Odwołanie** działa aż do startu jazdy, ale **wewnątrz okna godziny praktyki
  przepadają**, liczone jak nieobecność. Potwierdzenie mówi to **przed**
  kliknięciem, bo po kliknięciu nie ma czego cofać.

Okna rezerwacji wolnego terminu i potwierdzenia proponowanej jazdy mówią, że
jazda trafi do Twojego kalendarza, i co przepada później: rezerwacja podaje
godziny z polityki szkoły („najpóźniej N godz. przed startem”), a potwierdzenie
propozycji mówi o terminie ustalonym przez szkołę. Alert rezerwacji w aplikacji
mobilnej mówi to samo, tymi samymi zdaniami. Nagłówek kursu to „Kat. B -
<nazwa oferty>”, bez powtórzonego „Kurs”.

O oknie nie decyduje aplikacja licząca godziny po swojemu: zdarzenie jazdy
niesie z backendu `canReschedule`, `canCancel`, `cancellationCost` i
`freeChangeDeadlineAt`, a `cancellationPolicyHours` służy tylko do napisania
zasady przed rezerwacją i w stopce listy jazd. Umówiona jazda podaje swoją
granicę jako datę i godzinę: okno jazdy na webie i wiersz jazdy w aplikacji
mobilnej mówią „Bez utraty godzin możesz odwołać lub przełożyć jazdę do
04.10.2026, 18:00.”, a po tej chwili „Termin bez utraty godzin minął …”, także
w potwierdzeniu odwołania. Granica to start jazdy minus godziny szkoły liczone
w czasie rzeczywistym, więc przy zmianie czasu jej godzina na zegarze przesuwa
się o jedną. Gdy flagi brakuje,
aplikacja zakłada wariant kosztowny: ostrzec o stracie, której nie będzie, jest
mniejszą szkodą niż przemilczeć tę, która będzie.

Przełożenie prowadzi na **ten sam ekran wolnych terminów**, co umawianie,
ta sama lista, ta sama blokada wiersza po stronie serwera, inne tylko
wywołanie. Osobny ekran powielałby całą resztę po to, żeby zmienić jeden adres.

Ile godzin praktyki zajmuje termin, mówi backend: każda jazda i każdy wolny
termin w kalendarzu kursanta niesie `durationPracticeUnits`, liczone tak samo
jak przy rezerwacji. Przy przełożeniu web porównuje godziny wybranego terminu z
`bookablePracticeUnits` powiększonym o godziny przekładanej jazdy, bo backend
też oddaje je przed sprawdzeniem limitu; aplikacja nie dzieli minut przez
długość jednostki. Komunikat o wykorzystanym limicie pojawia się, gdy do
zarezerwowania została mniej niż godzina, czyli mniej niż najkrótszy termin.

## Co widzi szkola

Szkola prowadzi kursy kursantow w panelu (**Kursanci**). Dla kazdego kursu ma
kompletna karte kursanta:

- **os czasu** - historia kursu w jednym miejscu: zapis, platnosc, przypisania
  instruktora, dokumenty, lekcje i egzaminy,
- **ryzyka** - biezace ostrzezenia operacyjne, np. brak przypisanego instruktora,
  brakujace dokumenty czy zblizajacy sie egzamin praktyczny,
- **kolejka do instruktora** - dla kursantow czekajacych na preferowanego
  instruktora szkola widzi pozycje w kolejce i szacowany czas oczekiwania,
- **saldo godzin** - wymagane, zrealizowane, zaplanowane i pozostale godziny
  praktyki kursanta.

## Ukonczenie kursu

Kurs jest gotowy do zamkniecia, gdy kursant przejdzie caly cykl - ma komplet
zaakceptowanych dokumentow, zrealizowane godziny praktyki, zaliczone egzaminy
wewnetrzne i zdany egzamin WORD. Ukonczony kurs przestaje byc aktywny i zostaje w
historii kursanta, obok ewentualnych wczesniejszych kursow na inne kategorie.

Szkoła zamyka kurs z jednym z dwóch powodów: **szkolenie ukończone** albo
**szkolenie przerwane** (patrz „Zakończenie kursu" w opisie panelu szkoły).
Oba powody kończą kurs tym samym statusem, więc kursant widzi na liście
**Moje kursy** i w szczegółach kursu ten sam powód i tę samą datę zamknięcia,
które zapisała szkoła, zamiast musieć zgadywać po samym słowie „Zakończony",
czy ukończył szkolenie, czy został z niego wypisany.

**„Co teraz?” zna egzaminy** trwającego kursu. Pokazuje najbliższy zaplanowany
egzamin, wewnętrzny albo państwowy, z datą i odnośnikiem do zakładki Egzaminy.
Gdy ostatnie podejście do danego egzaminu jest niezdane, pokazuje spokojny
komunikat bez obwiniania („Tym razem się nie udało”) i kolejny krok: napisać do
szkoły, żeby umówić dodatkowe jazdy. Przy egzaminie w WORD dochodzi link do
zapisu na nowy termin na info-kierowca.pl, bo tam rezerwuje się egzaminy; produkt
tylko linkuje, niczego tam nie sprawdza. Nowy termin albo zdane podejście tego
samego egzaminu zdejmuje komunikat. Wynik egzaminu wewnętrznego wpisuje szkoła,
wynik teorii w WORD sam kursant, a wynik praktyki w WORD administrator (opis w
`docs/features/exams.md`).

**Kolejność „Co teraz?”.** Propozycja zmiany instruktora w ostatnich dwóch
dniach ważności idzie na samą górę z datą „Wygasa”, bo po terminie przepada
sama. Niezdane podejście, po którym nic nie zarezerwowano, stoi wyżej niż
zaplanowany egzamin: kursant nie jest gotowy, nawet jeśli na liście jest już
następna data, więc strona główna nie pokazuje go jako gotowego. Rata, którą
harmonogram szkoły oznacza jako zaległą, stoi razem z innymi zaległościami (wyżej
niż zaplanowany egzamin) i wynosi kurs na górę strony głównej; odnośnik prowadzi
do karty „Płatność”. Karty jazd podpisane przez instruktora tworzą jedną pozycję
z ich liczbą, prowadzącą do „Karty jazd do podpisu”. Odrzucona płatność online
dołączy do tej listy razem z modułem płatności. Pełna lista
(do trzech pozycji) stoi na górze **Przeglądu** kursu i tam prowadzi odnośnik
ze strony głównej, także w pilocie, w którym Strefa kierowcy jest wyłączona.
Gdy wśród pozostałych zadań jest decyzja z terminem, odnośnik ją nazywa
(„Odpowiedz na propozycję, do 08.10”), w przeciwnym razie „Zobacz N
pozostałych zadań”.

**Karta propozycji instruktora** zaczyna od zdania o obecnym instruktorze, a
dopiero po nim podaje nowe nazwisko, np. „Obecny instruktor, Jan Kowalski, nie
ma wolnych terminów, dlatego szkoła proponuje:”. Powód opisuje więc dotychczasowe
przypisanie (albo instruktora wskazanego przy zapisie), a nie proponowaną osobę.
Powód organizacyjny i „inny” nie są przypisywane nikomu z nazwiska.
Na liście **Moje kursy** otwarta propozycja to link „Propozycja instruktora” w
wierszu instruktora; otwiera Przegląd kursu przewinięty do tej karty.
Otwarta propozycja stoi też na górze zakładki **Jazdy**, nad kalendarzem, z
„Akceptuję zmianę” i „Wolę poczekać” oraz zdaniem, że kalendarz pokazuje terminy
obecnego instruktora i może być pusty. Kursant, który przewija puste dni, widzi
od razu, na co czeka szkoła. „Akceptuję zmianę” odmawia, gdy szkoła zmieniła
przypisanie od wysłania propozycji albo proponowany instruktor nie może już
prowadzić kursu (zawieszony, bez prawa do jazd, bez kategorii kursu); „Wolę
poczekać” działa zawsze.

**Karty jazd do podpisu** stoją na Przeglądzie kursu i na zakładce **Jazdy**,
bo tam jest jazda, której karta dotyczy.

**Płatność kursu ma jedno miejsce**: kartę „Płatność” na Przeglądzie kursu.
Nagłówek kursu i karta na liście kursów pokazują tylko status kursu. W karcie
dawna płatność przez Drively (status, „Zapłacono online”, zwrócono) to osobny,
podpisany blok „Płatność początkowa”, a harmonogram uzgodniony ze szkołą to blok „Raty”,
więc zwrot pierwszej płatności nie czyta się jak część zaległej raty. Aplikacja
mobilna też nazywa tę kwotę „Zapłacono online”, a pod nią wypisuje raty: termin,
kwotę i stan („wpłacono”, „po terminie” na czerwono albo „do zapłaty”), tak jak
je podaje backend. Podsumowania harmonogramu (uzgodniono, wpłacono, pozostało)
pokazuje tylko web. Kurs bez żadnego z nich ma tylko status „Brak płatności”.

**Nieudana płatność** mówi w karcie płatności, co się stało (operator jej nie
potwierdził i nic nie zostało pobrane, więc kurs nie jest opłacony) i co zrobić
dalej, z odnośnikiem do wiadomości ze szkołą. Pozostałe statusy mają tylko
etykietę.

Zamknięty kurs zostaje też na **stronie głównej**: blok kursu pokazuje ten sam
powód i datę zamknięcia (oraz notatkę szkoły i informację o zaświadczeniu) z
odnośnikiem do szczegółów kursu, zamiast znikać tak, jakby konto nigdy nie
miało kursu. Karta teorii nazywa się „Przygotowanie do egzaminu” tylko przy
trwającym kursie; w pozostałych przypadkach „Przepisy ruchu drogowego”.
Pasek karty teorii mierzy naukę pytań („Nauka pytań: n z N”), czyli pytania
przerobione co najmniej raz, a plakietka z terminem w bloku kursu zaczyna się od
„Najbliższa jazda:”; jazda czekająca na wpis szkoły zostaje „Czeka na wpis”.

W tym samym bloku zamknięty kurs bez opinii prosi o **ocenę kursu**: gwiazdki od
1 do 5 i opcjonalny komentarz. Prośba trafia do każdego zamkniętego kursu, bez
względu na wynik egzaminu i powód zamknięcia, bo pytanie tylko zadowolonych
zniekształcałoby opinie. Ta sama prośba stoi w karcie „Opinia o kursie” na
Przeglądzie kursu, a po wysłaniu oba miejsca pokazują podgląd opinii zamiast
formularza. Na stronie głównej „Dodaj opinię” jest przyciskiem drugorzędnym, bo
główną akcją karty zostaje „Otwórz kurs”. Trwający kurs o opinię nie prosi. Tekst przy formularzu mówi, że
opinię widzi dziś szkoła w swoim panelu, a po uruchomieniu wyszukiwarki szkół
każdy, i że podpisujemy ją imieniem i pierwszą literą nazwiska. Szkoła na opinie nie odpowiada. Kursant,
który nie dodał opinii, dostaje jedno przypomnienie (powiadomienie, a e-mailem,
jeśli ma włączony ten kanał) od 3 do 14 dni po zamknięciu kursu i nigdy więcej.

Blok kursu **ukończonego** ma też część **„Co dalej w tej szkole”**, która stoi
nad prośbą o ocenę kursu. Jedno zdanie („Szkoła prowadzi też: …”) wymienia jazdy
doszkalające i kategorie, które szkoła prowadzi, bez kategorii właśnie ukończonej,
a jeden odnośnik **„Zapytaj o kolejny kurs”** otwiera czat tego kursu z gotową
wiadomością, którą kursant sam uzupełnia i wysyła. Nie ma tu cen, zamówień ani płatności.
Kategorie szkoły backend ustala z kursu kursanta, nie z parametru zapytania. Kurs
przerwany tej części nie ma. Obok odnośnika stoi przycisk **„Poleć szkołę”**: na
telefonie otwiera systemowe udostępnianie z krótkim tekstem (nazwa szkoły,
miasto oraz telefon i strona, jeśli szkoła je podała), a w przeglądarce bez
udostępniania kopiuje ten tekst do schowka i mówi o tym komunikatem. Tekst nie
zawiera danych kursanta, nie ma w nim kodu polecającego ani nagrody. Czat kursu ukończonego zostaje otwarty dla kursanta i
szkoły; czat kursu przerwanego albo zawieszonego jest tylko do odczytu.
Dlatego „Napisz do szkoły” na karcie kursu i „Skontaktuj się” na liście kursów
otwierają wątek wiadomości kursu, dopóki kursant może w nim pisać; dopiero przy
wątku tylko do odczytu zostaje odnośnik „Napisz e-mail” (albo telefon szkoły).
W aplikacji mobilnej grupa „Kontakt ze szkołą” w kursie stosuje tę samą regułę:
„Napisz do szkoły” otwiera wiadomości kursu, a wiersz poczty, nazwany
„Napisz e-mail”, pojawia się dopiero przy wątku tylko do odczytu. „Zadzwoń do
szkoły” zostaje w obu przypadkach, jeśli szkoła podała telefon.

Jeśli szkoła wydała zaświadczenie o ukończeniu szkolenia, w tym samym miejscu
kursant widzi zdanie „Zaświadczenie o ukończeniu szkolenia wydane 12.09.2026.
Dokument otrzymujesz w szkole.”. Dostaje wyłącznie datę wydania: numer
zaświadczenia i osoba, która je wydała, zostają w szkole, a papierowy dokument
kursant odbiera w biurze.
