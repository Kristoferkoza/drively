# Logowanie i rejestracja

Pozwala zalozyc konto, zalogowac sie - e-mailem albo przez Google lub Facebook -
potwierdzic adres e-mail i odzyskac dostep po zapomnianym hasle.

## Zakladanie konta

Rejestracja przebiega w kilku krokach. Uzytkownik podaje:

- **imie i nazwisko**,
- **date urodzenia**,
- **adres e-mail** i **numer telefonu**,
- **haslo** wraz z jego potwierdzeniem,
- **zgody** - potwierdzenie poprawnosci danych oraz akceptacje regulaminu i polityki prywatnosci.

Trzeci krok nazywa się „Zgody” i na pasku kroków, i w nagłówku. Rejestracja i
ekrany odzyskiwania dostępu (`/zapomnialem-hasla`, `/sprawdz-email`) mają jedno
wyjście do logowania, w nagłówku ekranu; na rejestracji i `/sprawdz-email`
zachowuje ono adres powrotu (`next`). Pierwszy krok rejestracji nie ma więc przycisku „Powrót”, a pod
formularzami nie ma drugiego linku „Zaloguj się”.

Po zalozeniu konta uzytkownik trafia na ekran z prosba o sprawdzenie skrzynki -
na podany adres wysylamy wiadomosc weryfikacyjna. Gdy e-mail jest juz zajety albo
dane sa niepoprawne, formularz pokazuje czytelny komunikat.

Gdy wiadomości weryfikacyjnej nie da się wysłać (poczta chwilowo niedostępna),
rejestracja **nie kończy się sukcesem**: formularz prosi o ponowną próbę za
kilka minut, a konto nie powstaje, więc ten sam adres można zarejestrować
później. Wcześniej powstawało konto, którego właściciel nigdy nie dostał linku,
a adresu nie dało się już użyć.

### Rejestracja w aplikacji mobilnej

Od `L26-MOB-A01` konto zakłada się także z telefonu, tym samym zestawem pól i
tymi samymi regułami, bo opisują jedno konto i backend sprawdza je raz. Ekran
„Załóż konto" jest podlinkowany z logowania, więc aplikacja ze sklepu przestała
być ślepą uliczką dla kogoś, kto przyszedł z reklamy.

Dwie rzeczy wyglądają na telefonie inaczej i są to decyzje:

- **datę urodzenia wpisuje się ręcznie** w formacie `RRRR-MM-DD`, bo natywny
  wybór daty to osobne rozstrzygnięcie, a pole mówi wprost, jakiego formatu
  oczekuje;
- **zajęty adres podświetla swoje pole**, a nie ogólny komunikat pod
  formularzem, bo to jedyna awaria rejestracji, która ma konkretne pole i
  konkretne wyjście.

Po udanej rejestracji ekran zmienia się w stan **„konto założone, adres
niepotwierdzony"**: powtarza adres (żeby literówka była widoczna od razu) i daje
przycisk ponownego wysłania linku. Odpowiedź backendu jest w obie strony taka
sama niezależnie od tego, czy konto istnieje i czy adres jest już potwierdzony,
więc ekran mówi dokładnie tyle, ile ona niesie. Komunikat „Adres e-mail jest już
potwierdzony.” dostaje tylko zalogowany właściciel konta, gdy prosi o link w
profilu.

**Potwierdzenie adresu w aplikacji.** Link `drively://potwierdz-email/{uid}/{token}`
otwiera ekran, który potwierdza adres i odblokowuje konto. Potwierdzenie **nie
loguje**: link przeszedł przez skrzynkę pocztową, a skrzynka nie dowodzi, że
telefon trzyma właściciel konta, więc ekran kończy się przyciskiem logowania.

Gdy logowanie odbije się od niepotwierdzonego adresu, ekran logowania oferuje
wysłanie nowego linku na wpisany adres. Bez tego jedynym wyjściem była ponowna
rejestracja, której zajęty adres i tak odmawia.

**Wiadomość weryfikacyjna niesie dwa linki.** Pierwszy, w przycisku, jest
webowy i działa u każdego. Pod nim stoi cicha linia „Masz aplikację Drively?
Otwórz ten link w telefonie" z adresem `drively://potwierdz-email/...`, który
otwiera aplikację **bez przeglądarki**. Oba niosą tę samą parę `uid` i `token`,
nie dwie różne.

Linia z aplikacją znika, gdy `MOBILE_APP_SCHEME` jest puste: wdrożenie bez
opublikowanej aplikacji wysyła sam link webowy, bo martwy link do aplikacji jest
dla czytelnika gorszy niż jego brak.

Od `L26-MOB-A02` **wiadomość o resecie hasła działa tak samo**: aplikacja ma
własny ekran ustawiania nowego hasła, więc link `drively://reset-hasla/...`
prowadzi do czegoś, co istnieje. Wcześniej ta wiadomość zostawała wyłącznie
webowa właśnie dlatego, że taki ekran nie istniał.

Otwieranie **adresu https** prosto w aplikacji (App Links i Universal Links)
wymaga plików weryfikacyjnych na domenie oraz buildu sklepowego. To krok
właściciela i osobna sprawa od powyższego: schemat `drively://` usuwa
przeglądarkę już teraz.

## Logowanie

Uzytkownik loguje sie adresem e-mail i haslem. Po poprawnym zalogowaniu trafia na
swoja strone glowna. Bledne dane koncza sie komunikatem o nieprawidlowym
logowaniu.

**Wielkość liter w adresie nie ma znaczenia.** Każde konto zapisuje adres
małymi literami, niezależnie od tego, czy założył je kursant, szkoła w panelu,
import listy, czy logowanie przez Google. Logowanie hasłem, wniosek o reset hasła,
rejestracja i ponowne wysłanie linku weryfikacyjnego
znajdują konto bez względu na wielkość wpisanych liter, ale tylko po tej samej
formie adresu: adres z literą, którą baza danych składa do innej (długie „ſ” do
„s”), nie znajduje konta zapisanego przez „s”, więc nie dostaje osobnego limitu
wiadomości do tej samej skrzynki. Domenę spoza ASCII konto zapisuje w postaci
IDNA, tej samej, na którą wychodzi poczta: domena wpisana literami pełnej
szerokości to ten sam adres, to samo konto i ten sam limit co zapisana zwykłymi
literami, a domena z polskimi znakami jest zapisana jako `xn--…`. Tak samo
liczą panel szkoły i import listy kursantów.

Na stronach publicznych logowanie jest w naglowku obok „Załóż konto”. Na
telefonie (ponizej 640 px) obok przycisku rejestracji nie ma na nie miejsca, wiec
„Zaloguj się” jest w menu otwieranym ikona w naglowku. Zalogowany uzytkownik
widzi zamiast tego „Wróć do panelu” (na telefonie „Panel”).

Jesli konto istnieje, ale adres e-mail nie zostal jeszcze potwierdzony,
uzytkownik trafia na ekran weryfikacji e-mail, gdzie moze poprosic o ponowna
wiadomosc.

## Logowanie przez Google i Facebook

Na stronie logowania sa przyciski **Zaloguj przez Google** i **Zaloguj przez
Facebook** - dzialaja zarowno do logowania, jak i do zakladania konta. Gdy
logowanie zewnetrzne jest chwilowo niedostepne, przycisk pokazuje sie jako
nieaktywny, a sama strona logowania dziala normalnie.

- **Istniejace konto** - jesli konto jest juz polaczone z Google lub Facebookiem, uzytkownik wchodzi od razu.
- **Nowe konto** - przy pierwszym logowaniu przez Google lub Facebook uzytkownik uzupelnia krotki formularz. Adres e-mail pochodzi od dostawcy i nie mozna go zmienic, imie i nazwisko sa juz wypelnione, jesli dostawca je przekazal, a uzytkownik dodaje date urodzenia i numer telefonu oraz akceptuje regulamin i polityke prywatnosci. Konto zalozone w ten sposob ma od razu potwierdzony e-mail - osobna weryfikacja nie jest potrzebna.

## Weryfikacja adresu e-mail

Po rejestracji na podany adres trafia wiadomosc z linkiem potwierdzajacym. Na
ekranie weryfikacji uzytkownik moze wyslac wiadomosc jeszcze raz, gdyby ta nie
dotarla. Klikniecie linku potwierdza adres i pozwala przejsc do logowania.
Nieprawidlowy lub przeterminowany link konczy sie komunikatem.
Otwarty bez adresu, na przyklad z wygaslego linku, ekran nie twierdzi, ze link
wyslano: prosi o adres e-mail i wysyla na niego nowy link potwierdzajacy, a
odpowiedz jest taka sama bez wzgledu na to, czy konto istnieje.

Wiadomości na jeden adres mają limit niezależny od tego, skąd przychodzą
zapytania: ponowne wysłanie linku weryfikacyjnego i rejestracja na ten sam adres
(nowe konto albo wiadomość „konto już istnieje”) po trzy razy na godzinę.
Rejestracja odrzucona przez formularz nie zużywa limitu, więc puste formularze z
cudzym adresem nie blokują jego właścicielowi rejestracji. Po wyczerpaniu limitu
użytkownik dostaje komunikat o zbyt wielu zapytaniach, taki sam dla adresu z kontem
i bez niego.

Na telefonie stopka ekranow logowania i rejestracji lezy pod formularzem i
przewija sie razem z nim, wiec nie zaslania przycisku glownego; od szerokosci
`lg` przewija sie tylko kolumna formularza obok przypietego panelu marki.

## Zaproszenie od szkoły

Konto założone przez szkołę, importem albo zapisem z panelu, powstaje bez hasła
i bez potwierdzonego adresu. Stoją przed nim dwa zamki i sam reset hasła zdejmuje
tylko jeden: logowanie odmawia na niepotwierdzonym adresie, więc kursant po
resecie nadal nie wejdzie. Dlatego zaproszenie jest osobną ścieżką.

Biuro wysyła je z karty kursanta, przyciskiem „Wyślij zaproszenie do konta".
Kursant bez aktywnego konta nie zobaczy też wiadomości ani propozycji terminu,
więc rozmowa z kursantem w panelu i okno planowania jazdy wysyłanej jako
propozycja ostrzegają „Kursant nie ma jeszcze aktywnego konta” i podsuwają ten
sam przycisk. Przycisk widzi osoba zarządzająca kursantami, pozostali widzą
samo ostrzeżenie. Przycisk jest widoczny **tylko dopóki nikt z tego konta nie korzystał**. Gdy
kursant ustawi hasło albo potwierdzi adres, konto jest jego, a szkoła traci
możliwość wywołania linku do niego: od tej chwili służy do tego zwykły reset
hasła, który należy do kursanta, nie do szkoły.

Gdy poczta jest chwilowo niedostępna, komunikat po kliknięciu mówi całe zdanie
backendu: „Nie udało się wysłać zaproszenia. Spróbuj ponownie za chwilę.”, czyli
także to, co biuro ma zrobić dalej.

Link z zaproszenia prowadzi do formularza ustawienia hasła i robi obie rzeczy
naraz: zapisuje hasło i potwierdza adres. Wolno mu, bo kursant czyta ten link
pod adresem, który właśnie jest potwierdzany, czyli ma ten sam dowód, o który
prosi wiadomość weryfikacyjna. Zwykły reset hasła celowo tego nie robi, żeby oba
mechanizmy dało się od siebie odróżnić.

Wygasły albo nieprawidłowy link zaproszenia mówi o zaproszeniu, nie o resecie:
„Link zaproszenia jest nieprawidłowy albo wygasł. Poproś szkołę o nowe
zaproszenie.”, bo kursant o żaden reset nie prosił, a nowy link wysyła szkoła.
Strona sprawdza link od razu przy wejściu: martwy link pokazuje to zdanie i
„Przejdź do logowania” bez formularza, zanim kursant wpisze hasło.

## Reset hasla

Po wybraniu opcji przypomnienia hasla uzytkownik podaje adres e-mail; adres wpisany
wcześniej na logowaniu jest już w polu. Przechodzi przez pamięć karty przeglądarki
(`sessionStorage`), nie przez adres strony, więc nie zostaje w historii ani w logach. Ze wzgledow
bezpieczenstwa komunikat jest zawsze neutralny - nie zdradza, czy konto o tym
adresie istnieje - i kieruje uzytkownika do skrzynki. Z otrzymanej wiadomosci
uzytkownik przechodzi do formularza, w ktorym ustawia nowe haslo i potwierdza je.
Strona sprawdza link od razu przy wejsciu (osobnym punktem API, ktory linku nie
zuzywa i ma limit zapytan wspolny na konto z samym ustawieniem hasla).
Nieprawidlowy lub przeterminowany link pokazuje komunikat i „Poproś o nowy link”
bez formularza; gdy sprawdzenie sie nie uda (limit, awaria), strona pokazuje
formularz, a decyduje zapis.

Każda wiadomość z linkiem (potwierdzenie adresu, reset hasła, zaproszenie
szkoły) mówi, jak długo link działa, np. „Link działa przez 3 dni.”. Zdanie
składa backend z ustawienia `PASSWORD_RESET_TIMEOUT`, które wygasza wszystkie
trzy linki, i oddaje je też w polu `linkLifetime` odpowiedzi. Web pokazuje je
na ekranie po prośbie o reset, po ponownej wysyłce linku potwierdzającego i w
potwierdzeniu wysłania zaproszenia w panelu szkoły.

Każdy link działa tylko w swoim celu: link potwierdzający adres nie ustawia
hasła, a link do resetu hasła ani zaproszenie nie potwierdzają adresu przez
stronę potwierdzenia. Link potwierdzający nie jest jednorazowy: otwarty ponownie
tylko potwierdza ten sam adres, więc strona nie pokazuje wtedy błędu.

Jeśli poczta jest chwilowo niedostępna, ekran mówi o tym wprost i prosi o
ponowną próbę, zamiast odsyłać do skrzynki po wiadomość, która nie wyszła.

### Reset hasła w aplikacji mobilnej

Od `L26-MOB-A02` cała ścieżka mieści się w telefonie, tym samym mechanizmem
deep linku co potwierdzenie adresu. Z logowania prowadzi „Nie pamiętam hasła",
ekran prosi o adres, a link `drively://reset-hasla/{uid}/{token}` otwiera
formularz nowego hasła bez przeglądarki.

**Wygasły link nie jest ślepym zaułkiem.** Mówi, co się stało, i daje jedyną
akcję, która pomaga: poproszenie o nowy. Osoba, która tu trafiła, właśnie
zapomniała hasła, więc odesłanie jej do logowania byłoby odesłaniem donikąd.

Długość nowego hasła jest ta sama co przy rejestracji. To ta sama reguła o tym
samym koncie, a ktoś, kto czytał „minimum 10 znaków" przy zakładaniu konta, nie
powinien odkrywać innej liczby przy odzyskiwaniu.

## Wylogowanie

Użytkownik może w każdej chwili się wylogować, co kończy jego logowanie na tym
urządzeniu.

Teksty dla użytkownika nie mówią o „sesji” ani o „tokenie”, tylko o
logowaniu: karta w Profilu „Wyloguj się z tego urządzenia”, historia logowań
oznacza bieżące „To logowanie”, a wygasłe logowanie to „Logowanie wygasło”
(web, mobile) i „Twoje logowanie wygasło. Zaloguj się ponownie i spróbuj
jeszcze raz.” (backend, gdy wylogowanie albo usunięcie konta dostanie
nieużywalny token odświeżania). Logowanie przez Google lub Facebook, które
wygasło albo zostało już użyte, kończy się prośbą „Zacznij jeszcze raz”.
„Sesja nauki” w teorii zostaje, bo nie oznacza logowania.

W panelu web wylogowanie jest dwa kliknięcia od każdej strony. Na komputerze
dół paska bocznego pokazuje, kto jest zalogowany (awatar, imię i nazwisko,
e-mail; po zwinięciu paska sam awatar), a kliknięcie otwiera menu konta z
przyciskiem „Wyloguj się”. Na telefonie ten sam przycisk i to samo konto są na
dole szuflady „Więcej”. Wylogowanie zostaje też w Profilu, w zakładce Akcje.
Wszystkie miejsca używają jednego przycisku wylogowania.

## Wersja zaakceptowanego regulaminu i polityki

Backend zapisuje **którą wersję** dokumentu konto zaakceptowało, a nie tylko
kiedy (`L26-OPER-03`). Numery wersji żyją w jednym miejscu po stronie serwera
(`apps/users/legal.py`) i to ich podniesienie uruchamia całą resztę: nie ma
osobnego przełącznika do pamiętania. Strony regulaminu i polityki w webie
pokazują ten sam numer przy treści (`termsMeta.version`,
`privacyPolicyMeta.version`), więc wersję podnosi się w obu miejscach w jednej
zmianie; `scripts/claude/validate-legal-version-parity.mjs` odrzuca rozjazd.

Konto, które zaakceptowało starszą wersję, dostaje ją z powrotem do akceptacji.
Odpowiedź `/api/v1/auth/me/` niesie `pendingLegalDocuments` z listą dokumentów,
które konto jest winne (`terms`, `privacy`), i to jest sygnał, po którym klient
kieruje na ekran ponownej akceptacji.

**Puste pole wersji znaczy „zaakceptowano nieznaną wersję" i też wymaga
ponownej akceptacji.** Konta założone, zanim wersje były zapisywane, nie zostały
uzupełnione numerem „1.0": wpisanie go stworzyłoby dokładnie ten dowód, którego
brak wykazał audyt. Rozliczalność zgody (art. 7 ust. 1 RODO) polega na tym, że
da się pokazać, na co ktoś się zgodził, a nie tylko że kliknął.

Akceptacja idzie na `POST /api/v1/auth/legal/accept/` i **niesie wersje, które
klient wyświetlił**. Serwer odrzuca je, gdy nie zgadzają się z aktualnymi: klient
ze starszym pakietem pokazywałby jedną treść, a zapisywał zgodę na inną.
Akceptować można jeden dokument albo oba, więc podniesienie samego regulaminu
nie każe nikomu potwierdzać polityki prywatności.

### Ekran ponownej akceptacji

W panelu bramka stoi w tym samym miejscu co sprawdzenie adresu e-mail: konto,
które jest winne dokument, nie wchodzi do panelu, tylko trafia na `/zgody`.
Baner dałoby się przewinąć, a tu chodzi o zgodę, której nie ma.

Ekran pokazuje **tylko te dokumenty, które konto jest winne**, każdy z numerem
wersji, datą aktualizacji i odnośnikiem do przeczytania (dokument otwiera się w
nowej karcie, więc zaznaczenia nie giną). Przycisk jest nieaktywny, dopóki nie
zaznaczono każdego z nich, a po zapisaniu konto wraca na stronę główną. Kto nie
chce zaakceptować, ma pod spodem „Wyloguj się”, tę samą akcję co w profilu:
backend przepuszcza wylogowanie mimo bramki.

Numer wersji jest brany z wyrenderowanego dokumentu, nie z kopii trzymanej przy
ekranie. Gdyby ekran miał własną kopię, kontrola wersji po stronie serwera
straciłaby sens: pokazywałby jedną treść, a zgłaszał zgodę na inną.

Klucz dokumentu, którego dana wersja aplikacji nie umie pokazać, jest pomijany.
Bramka będzie wtedy kierować na ten ekran dalej, dopóki nie dojdzie nowszy
pakiet, i to jest bezpieczniejsza połowa: lepiej nie pytać, niż zebrać zgodę na
dokument, którego nikt nie zobaczył.

**Aplikacja mobilna ma tę samą bramkę** (`L26-MOB-A04`), tylko inaczej pokazuje
dokument: otwiera go w przeglądarce, bo tam mieszka. Dlatego nie zna numeru
wersji, którą wyświetlił, i dostaje go z backendu: `/api/v1/auth/me/` niesie
`currentLegalVersions` obok `pendingLegalDocuments`. Wpisanie numeru na sztywno w
aplikacji byłoby dokładnie tym błędem, przed którym broni kontrola po stronie
serwera. Ekran zgody stoi poza grupą tras aplikacji, bo bramka do niego kieruje: w
środku kierowałby sam na siebie.

### Odmowa po stronie serwera

Oba ekrany opisane wyżej to **przekierowania**, czyli uprzejmość wobec
przeglądarki i wobec aplikacji. Właściwa odmowa stoi na backendzie: konto
winne dokument dostaje z API **403 z kodem `terms_not_accepted`** i listą
brakujących dokumentów, na każdym żądaniu, a nie tylko przy wejściu do panelu.
Bez tego wystarczyłby ważny token i jedno żądanie z pominięciem interfejsu.

Otwarte zostaje dokładnie tyle, ile potrzeba, żeby zgodę dać: endpoint
akceptacji, profil (ekran czyta z niego, czego brakuje), wylogowanie
i odświeżenie tokenu.

**Eksport danych też zostaje otwarty i to jest rozstrzygnięcie, nie
przeoczenie.** Dostęp do własnych danych z art. 15 RODO jest prawem, a prawa
nie wolno warunkować zgodą na nową umowę. Osoba, która właśnie odmawia nowego
regulaminu, jest zresztą tą, która najpewniej chce swoje dane zabrać.

Konsole zespołu Drively i tor maszynowy stoją poza bramką, bo zamknięcie ich
na zgodach odcięłoby nas od własnych narzędzi, a nie chroniłoby nikogo.

### Raport zgód

`GET /api/v1/auth/legal/report/` odpowiada, ilu użytkowników zaakceptowało którą
wersję każdego z dokumentów, razem z liczbą kont winnych ponownej akceptacji.

Konta bez zapisanej wersji są w raporcie **osobnym wierszem** („nieznana"), a nie
doliczane do wersji aktualnej: to dokładnie te konta, których audyt nie potrafił
rozliczyć, więc schowanie ich w innej liczbie odbierałoby raportowi jedyny sens.

Raport jest dla obsługi platformy (`IsAdminUser`) i świadomie nie jest zawężony
do szkoły. Odpowiada na pytanie, które operator ma obowiązek umieć zadać
o całości (art. 5 ust. 2 RODO), a właściciel szkoły nie ma powodu liczyć
kursantów cudzych szkół.

Liczenie odbywa się w bazie, nie w Pythonie: raport ma odpowiadać za wszystkie
konta, a wciąganie ich do pamięci po to, żeby je zliczyć w pętli, to inna
i gorsza odpowiedź, która na bazie demo wygląda tak samo.
