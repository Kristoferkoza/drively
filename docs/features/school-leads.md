# Zgłoszenie szkoły jazdy do Drively

Strona **„Dla szkół jazdy"** (`/dla-szkol-jazdy`) to publiczna powierzchnia dla
właścicieli ośrodków szkolenia kierowców. Odpowiada na jedno pytanie: czy szkoła
w ogóle chce wejść na platformę. Nie zakłada konta, nie prosi o NIP ani o
cennik - zbiera tyle, ile potrzeba, żeby oddzwonić.

Nie mylić z leadem **kursanta** do szkoły - to inny kierunek i inna funkcja.

## Co widzi właściciel szkoły

Landing z obietnicą dla szkoły (kursanci bez abonamentu, bezpłatny system,
koniec przepisywania danych) i formularz kontaktowy. Po wysłaniu formularz
znika, a na jego miejscu pojawia się potwierdzenie z deklaracją kontaktu w
ciągu jednego dnia roboczego.

Formularz pyta o: nazwę szkoły, miasto, osobę kontaktową, telefon, e-mail i
liczbę instruktorów, opcjonalnie o to, czego szkoła szuka. Wymagana jest zgoda
na kontakt - bez niej nie ma podstawy, żeby zadzwonić.

**Miasto spoza Warszawy i Torunia nie jest odrzuceniem.** Szkoła wybiera „inne
miasto" i wpisuje swoje - takie zgłoszenia są sygnałem, gdzie uruchomić
platformę w następnej kolejności.

Strona jest linkowana z nawigacji i stopki części publicznej. Puste stany
wyszukiwarki szkół **nie** prowadzą tutaj: brak szkół w mieście zbiera lead
kursanta, nie szkoły.

## Skąd przyszło zgłoszenie

Link wejściowy może nieść parametr `source` (`organic`, `outbound`, `referral`,
`print`), żeby dało się zmierzyć, które działanie przynosi szkoły. Nieznana
wartość zapisuje się jako organiczna - inaczej dowolny ciąg z adresu
zanieczyszczałby pomiar.

## Co dzieje się po wysłaniu

Zgłoszenie trafia do zespołu Drively jako lead ze statusem **Nowe zgłoszenie**.
Zespół prowadzi je przez kolejne etapy: podjęto kontakt, zakwalifikowana,
zadeklarowała wejście, konto utworzone. Są też dwa wyjścia: odmowa i brak
odpowiedzi.

**Odmowa wymaga podania powodu** (prowizja / ma już system / brak czasu / brak
zaufania / inny). To nie jest biurokracja: odsetek odmów „przez prowizję" jest
jedynym bezpośrednim sprawdzianem przyjętego modelu prowizji na żywym rynku, a
z wolnego tekstu nie da się go policzyć. Baza nie przyjmie odmowy bez powodu.

Każda zmiana statusu zapisuje datę i osobę, która ją wykonała - dzięki temu
czas od zgłoszenia do kontaktu jest mierzalny, a nie pamiętany.

## Zakładanie konta szkoły

Ostatni etap, **konto utworzone**, jest jedną akcją zespołu, a nie ręcznym
wpisywaniem czterech rekordów. Zaznaczasz zgłoszenie na liście i wybierasz
„Załóż konto szkoły dla zaznaczonych zgłoszeń". Powstaje wtedy szkoła
z nazwą i miastem ze zgłoszenia, osoba kontaktowa dostaje członkostwo
właściciela, a lead przechodzi na status końcowy i zapamiętuje, jaką szkołą
się stał.

**Szkoła powstaje jako niezweryfikowana w rejestrze OSK.** To nie jest
niedopatrzenie, tylko bramka: dopóki wpisu nie potwierdzi ktoś inny niż osoba,
która kwalifikowała lead, szkoła nie pojawia się w wyszukiwarce i nie może
opublikować kupowalnej oferty. Wcześniej to pole było najczęściej zapominane
przy zakładaniu szkoły ręcznie, i to jest główny powód, dla którego akcja
istnieje.

**Konta użytkownika akcja nie zakłada.** Osoba kontaktowa musi mieć już
zwykłe konto, założone przez publiczny formularz rejestracji, a akcja
podpina do niego szkołę. Gdy konta nie ma, akcja odmawia i mówi wprost, co
zrobić. Powód jest praktyczny: nie mamy dziś czym dostarczyć hasła, bo zakup
poczty transakcyjnej został odłożony, a hasło wypisane na ekranie do
przepisania ręcznie jest gorsze niż jedna prośba o rejestrację.

Akcja jest wszystko-albo-nic. Zgłoszenie już obsłużone, odrzucone albo bez
odpowiedzi zostaje odrzucone z komunikatem zamiast zakładać drugą szkołę.

## Kto widzi leady

Wyłącznie zespół Drively, w panelu administracyjnym. **Żadna szkoła nie widzi
leadów** - to dane o konkurencji. Publiczny interfejs pozwala wyłącznie wysłać
zgłoszenie; nie istnieje żadna droga, żeby je odczytać z powrotem. Odpowiedź po
wysłaniu nie zawiera nawet identyfikatora zgłoszenia.

## Ochrona przed spamem

Formularz ma ukryte pole-pułapkę, którego człowiek nie widzi i nie wypełnia.
Zgłoszenie z wypełnionym polem dostaje **potwierdzenie, ale nie jest
zapisywane** - bot poinformowany o błędzie po prostu spróbowałby ponownie bez
tego pola.

Dodatkowo obowiązuje limit zgłoszeń z jednego adresu (10 na godzinę). Limit jest
na tyle luźny, że szkoła poprawiająca literówkę nigdy go nie dotknie.

## Czego tu świadomie nie ma

Nie ma panelu CRM, wysyłki e-maili ani automatycznego scalania duplikatów.
Nie ma też zakładania konta użytkownika za osobę kontaktową, z powodu opisanego
wyżej.
Przy skali testu (dziesiątki zgłoszeń) lista z filtrami wystarcza, a narzędzia
buduje się wtedy, gdy wiadomo, że jest co obsługiwać.
