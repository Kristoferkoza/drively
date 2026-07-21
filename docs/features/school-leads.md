# Zgloszenie szkoly jazdy do Drively

Strona **„Dla szkol jazdy"** (`/dla-szkol-jazdy`) to publiczna powierzchnia dla
wlascicieli osrodkow szkolenia kierowcow. Odpowiada na jedno pytanie: czy szkola
w ogole chce wejsc na platforme. Nie zaklada konta, nie prosi o NIP ani o
cennik - zbiera tyle, ile potrzeba, zeby oddzwonic.

Nie mylic z leadem **kursanta** do szkoly - to inny kierunek i inna funkcja.

## Co widzi wlasciciel szkoly

Landing z obietnica dla szkoly (kursanci bez abonamentu, bezplatny system,
koniec przepisywania danych) i formularz kontaktowy. Po wyslaniu formularz
znika, a na jego miejscu pojawia sie potwierdzenie z deklaracja kontaktu w
ciagu jednego dnia roboczego.

Formularz pyta o: nazwe szkoly, miasto, osobe kontaktowa, telefon, e-mail i
liczbe instruktorow, opcjonalnie o to, czego szkola szuka. Wymagana jest zgoda
na kontakt - bez niej nie ma podstawy, zeby zadzwonic.

**Miasto spoza Warszawy i Torunia nie jest odrzuceniem.** Szkola wybiera „inne
miasto" i wpisuje swoje - takie zgloszenia sa sygnalem, gdzie uruchomic
platforme w nastepnej kolejnosci.

Strona jest linkowana z nawigacji i stopki czesci publicznej. Puste stany
wyszukiwarki szkol **nie** prowadza tutaj: brak szkol w miescie zbiera lead
kursanta, nie szkoly.

## Skad przyszlo zgloszenie

Link wejsciowy moze niesc parametr `source` (`organic`, `outbound`, `referral`,
`print`), zeby dalo sie zmierzyc, ktore dzialanie przynosi szkoly. Nieznana
wartosc zapisuje sie jako organiczna - inaczej dowolny ciag z adresu
zanieczyszczalby pomiar.

## Co dzieje sie po wyslaniu

Zgloszenie trafia do zespolu Drively jako lead ze statusem **Nowe zgloszenie**.
Zespol prowadzi je przez kolejne etapy: podjeto kontakt, zakwalifikowana,
zadeklarowala wejscie, konto utworzone. Sa tez dwa wyjscia: odmowa i brak
odpowiedzi.

**Odmowa wymaga podania powodu** (prowizja / ma juz system / brak czasu / brak
zaufania / inny). To nie jest biurokracja: odsetek odmow „przez prowizje" jest
jedynym bezposrednim sprawdzianem przyjetego modelu prowizji na zywym rynku, a
z wolnego tekstu nie da sie go policzyc. Baza nie przyjmie odmowy bez powodu.

Kazda zmiana statusu zapisuje date i osobe, ktora ja wykonala - dzieki temu
czas od zgloszenia do kontaktu jest mierzalny, a nie pamietany.

## Kto widzi leady

Wylacznie zespol Drively, w panelu administracyjnym. **Zadna szkola nie widzi
leadow** - to dane o konkurencji. Publiczny interfejs pozwala wylacznie wyslac
zgloszenie; nie istnieje zadna droga, zeby je odczytac z powrotem. Odpowiedz po
wyslaniu nie zawiera nawet identyfikatora zgloszenia.

## Ochrona przed spamem

Formularz ma ukryte pole-pulapke, ktorego czlowiek nie widzi i nie wypelnia.
Zgloszenie z wypelnionym polem dostaje **potwierdzenie, ale nie jest
zapisywane** - bot poinformowany o bledzie po prostu sprobowalby ponownie bez
tego pola.

Dodatkowo obowiazuje limit zgloszen z jednego adresu (10 na godzine). Limit jest
na tyle luzny, ze szkola poprawiajaca literowke nigdy go nie dotknie.

## Czego tu swiadomie nie ma

Nie ma panelu CRM, wysylki e-maili ani automatycznego scalania duplikatow.
Przy skali testu (dziesiatki zgloszen) lista z filtrami wystarcza, a narzedzia
buduje sie wtedy, gdy wiadomo, ze jest co obslugiwac.
