# Redesign mobile: materiał do decyzji

Noc z 28 na 29 sierpnia 2026. Wszystko poniżej jest zmierzone na emulatorze
`drively` (Android, 1080x2400), nie wywnioskowane z dokumentacji.

Do podjęcia rano są **dwie decyzje**: kierunek wizualny i to, czy naprawiamy
błąd opisany w sekcji 2 od razu, czy w ramach redesignu.

## 1. Co jest w tym katalogu

| Plik | Co pokazuje |
|---|---|
| `00-stan-obecny-realny-ekran.png` | prawdziwy ekran pracownika z aplikacji, punkt wyjścia |
| `v0-dzis-{light,dark}.png` | ten sam ekran odtworzony na danych testowych, kontrola |
| `v1-grupy-{light,dark}.png` | wariant 1 |
| `v2-wagi-{light,dark}.png` | wariant 2 |
| `v3-tablica-{light,dark}.png` | wariant 3 |
| `probe-1-shadow-light.png` | dowód: cienie |
| `probe-2-blur.png` | dowód: rozmycie |
| `probe-3-gradient.png` | dowód: gradient |
| `probe-4-sheet.png` | dowód: natywny sheet |
| `probe-5-color-rule.png` | dowód: błąd koloru tekstu |
| `probe-5-mechanizm.png` | ten sam błąd, z wzornikami zamiast oceny na oko |
| `feed-v{0,1,3}-*.png` | te same trzy gramatyki na feedzie „Co teraz?" |

Wszystkie warianty renderują **te same dane**, więc porównujesz gramatykę, a nie
treść. Kod: `apps/mobile/app/lab-variants.tsx`, piaskownica techniczna:
`apps/mobile/app/lab.tsx`. Oba pliki są tymczasowe i znikają po decyzji.

Żeby obejrzeć na żywo, w tym wariancie feedu
(`exp://10.0.2.2:8083/--/lab-feed`):

```bash
# jeśli Metro na 8083 już nie żyje
cd <ten worktree>/apps/mobile && npx expo start --port 8083
adb -s emulator-5554 reverse tcp:8000 tcp:8000
adb -s emulator-5554 shell am start -a android.intent.action.VIEW \
  -d "exp://10.0.2.2:8083/--/lab-variants"
```

Adres `127.0.0.1` **nie zadziała**, mimo poprawnego `adb reverse`, patrz §5.
Porty 8081 i 8082 zajmują osierocone procesy Metro z wcześniejszych sesji.

## 2. Cztery pytania techniczne, wszystkie rozstrzygnięte na tak

Redesign potrzebował wiedzieć, co wolno zaprojektować. Wolno więcej, niż
zakładałem:

| Pytanie | Odpowiedź | Dowód |
|---|---|---|
| `boxShadow` na Androidzie | **działa**, także wielowarstwowy | `probe-1` |
| `filter: blur()` | **działa** | `probe-2` |
| `experimental_backgroundImage` | **działa** | `probe-3` |
| `formSheet` jako natywny sheet | **działa**, prawdziwy sheet, nie modal | `probe-4` |

Konsekwencja praktyczna: **`@gorhom/bottom-sheet`, `react-native-gesture-handler`,
`expo-linear-gradient` i `expo-blur` są niepotrzebne.** Wszystko to jest w
rdzeniu RN 0.81 albo w `react-native-screens`, który już masz. Zainstalowany
został wyłącznie `expo-haptics`, zgodnie z Twoją zgodą.

Dwie uwagi na przyszłość:

- `filter: blur()` rozmywa **treść razem z krawędziami kontenera**, więc nie
  jest efektem matowego szkła nad tłem. Do takiego efektu potrzeba innego
  zabiegu i wtedy `expo-blur` wróci na stół.
- `sheetGrabberVisible: true` nie narysowało uchwytu na Androidzie. Sheet działa
  poprawnie, brakuje tylko wizualnej kreski.

### Błąd znaleziony przy okazji, ważniejszy niż cała reszta

**Kolor tekstu podany przez `className` nie działa na prymitywie `Text`,
konkretnie `text-destructive`.** Zmierzone, `probe-5-color-rule.png`:

| Zapis | Wynik |
|---|---|
| `<Text className="text-destructive">` | **czarny** |
| `<Text className="text-xs text-destructive">` | **czarny** |
| `<RNText className="text-destructive">` (surowy RN) | czerwony |
| `<Text style={{ color: '#DC2626' }}>` | czerwony |
| `<Text className="text-success">` | zielony, działa |
| `<Text className="text-warning">` | pomarańczowy, działa |
| `<Text className="text-border">` | działa |

Co to znaczy w produkcie, bo to nie jest kosmetyka:

- `src/components/ui/QueryState.tsx:78` renderuje **każdy komunikat błędu**
  w aplikacji przez `<Text className="text-destructive">`. Wszystkie są czarne.
- `src/components/ui/Field.tsx:25` i `Checkbox.tsx:76` to **komunikaty walidacji
  formularzy**. Też czarne.
- W sumie **58 wystąpień `text-destructive`** w `src` i `app`.

Czyli czerwień, którą `DESIGN.md` §5 rezerwuje dla błędu i ryzyka, w wielu
miejscach nie dociera do ekranu. Widać to na wariantach 0, 1 i 2: data
legitymacji po terminie jest pogrubiona, ale czarna. Na wariancie 3 czerwony
jest widoczny, bo tam niosą go paski tła (`bg-destructive`), a nie kolor tekstu.

### Mechanizm, ustalony 2026-08-29, wraz z korektą mojego błędu

**NativeWind rozstrzyga konflikt tej samej właściwości przez kolejność reguł
w wygenerowanym arkuszu CSS, a nie przez kolejność klas w atrybucie
`className`.** Tailwind emituje kolory alfabetycznie po nazwie tokena, więc
domyślny kolor wpisany w prymityw pokonuje każde nadpisanie, którego token
sortuje się wcześniej.

Pomiar pikseli (`text-foreground` i kolor podane jawnie na surowym `RNText`):

| Klasy | Wyrenderowany piksel | Wynik |
|---|---|---|
| `fg` + `text-border` (1469) | `#1F2A37` | przegrywa |
| `fg` + `text-card` (1474) | `#1F2A37` | przegrywa |
| `fg` + `text-destructive` (1479) | `#1F2A37` | przegrywa |
| `fg` + `text-muted-foreground` (1489) | `#4B5563` | wygrywa |
| `fg` + `text-success` (1513) | `#15803D` | wygrywa |

Granicą jest `text-foreground` w linii 1484. Odwrócenie kolejności klas
w atrybucie **nie zmienia niczego**, co obala wprost komentarz w
`src/lib/cn.ts` („NativeWind resolves same-property conflicts by class order").

**Korekta.** W pierwszej wersji tego dokumentu napisałem, że ta hipoteza
upadła. To było nieprawdziwe. Hipoteza była poprawna od początku, a ja odrzuciłem
ją dwukrotnie, bo oceniałem odcienie tekstu wzrokiem na skompresowanym zrzucie
i uznałem `text-border` oraz `text-card` za wygrywające. Rozstrzygnął dopiero
pomiar pikseli na surowym buforze z `adb exec-out screencap`. Wniosek na
przyszłość: koloru nie ocenia się na oko ze zrzutu.

**Naprawione** w `src/components/ui/Text.tsx`: prymityw wstrzymuje swój domyślny
kolor, gdy wywołanie samo nazywa kolor. Lista kolorów pochodzi z `tokens.json`,
a nie ze zgadywania wyrażeniem regularnym, więc `text-sm` nigdy nie zostanie
wzięte za kolor. Dotyczy `Text`, `Heading` i `Label`. Pięć testów w
`Text.test.tsx` pilnuje regresji, a na urządzeniu zmierzone: data po terminie
renderuje się teraz jako `#DC2626`, daty ważne pozostają `#1F2A37`.

Obejście jest znane i pewne (przekazać kolor przez `style` albo wyjąć
`text-foreground` z domyślnych klas prymitywu), ale zanim je zastosuję, chcę
zrozumieć mechanizm, żeby nie załatać jednego objawu i zostawić klasę błędów.
Komentarz w `src/lib/cn.ts` twierdzi, że „NativeWind rozstrzyga konflikty
kolejnością klas". Ten test pokazuje, że to nieprawda albo nie cała prawda, więc
komentarz też wymaga poprawki.

## 3. Trzy warianty kierunku

Punkt odniesienia: dzisiejszy ekran mieści **cztery informacje** na 2400 px.

### Wariant 1, „Grupy"

Jedna karta znika zupełnie: nazwisko stoi wprost na tle, a sekcje są grupami
wierszy z cienkim separatorem i etykietą wersalikami. Nagłówek sekcji spada z
24 px na 10 px, więc przestaje konkurować z nazwiskiem.

- **Zyskuje:** całą treść widać na jednym ekranie, dane czyta się w kolumnie,
  wygląda jak natywna aplikacja systemowa.
- **Traci:** jest spokojny aż do bezbarwności. Charakteru ma najmniej z trzech.

### Wariant 2, „Wagi"

Karty zostają, ale w trzech ciężarach: bohater z markerem i cieniem, sekcja z
samą krawędzią, informacja poboczna bez ramki. Kategorie prawa jazdy jako małe
znaczniki.

- **Zyskuje:** najmniejszy koszt przeniesienia na 66 tras, bo układ zostaje.
  Marker wreszcie pojawia się w aplikacji mobilnej, a `DESIGN.md` §5 nazywa go
  sygnaturą produktu (`Card` na mobile nigdy nie miał propa `marker`).
- **Traci:** nadal jest to stos prostokątów, tylko lepiej uszeregowany.

### Wariant 3, „Tablica"

Bierze przesłankę z `DESIGN.md` §5 dosłownie: niebieska tablica z białą literą L
z dachu auta szkoleniowego staje się nagłówkiem ekranu. Hierarchię niesie
typografia i jeden blok koloru, dane stoją gęsto, kolor pojawia się dokładnie
dwa razy (tablica i dokument po terminie).

- **Zyskuje:** jako jedyny ma charakter. Wygląda jak produkt, a nie jak zestaw
  komponentów. Dobrze znosi tryb ciemny.
- **Traci:** najdroższy w przeniesieniu, bo każdy ekran potrzebuje decyzji, co
  jest jego „tablicą". Ryzyko, że na ekranie bez wyraźnego obiektu (kalendarz,
  lista, ustawienia) zabraknie treści do nagłówka.

### Test drugiego ekranu: czy „Tablica" wytrzymuje feed

Rekomendacja poniżej miała jedno realne ryzyko: wariant 3 stawia obiekt w
nagłówku, a feed „Co teraz?" nie ma obiektu w takim sensie jak profil
pracownika. Zbudowałem więc ten sam feed w trzech gramatykach
(`feed-v0-dzis.png`, `feed-v1-grupy.png`, `feed-v3-tablica.png`, kod w
`apps/mobile/app/lab-feed.tsx`).

**Ryzyko się nie zmaterializowało.** Feed ma obiekt, tylko nie jest nim osoba:
jest nim kurs. Tablica niesie kategorię (`B`) zamiast litery L, a obok niej
stoi jedyna liczba, która na tym ekranie znaczy cokolwiek: `12 / 30 godz. · 40%`.
Zadania schodzą do wierszy z paskiem tonu, przez co cztery zadania z akcjami
mieszczą się bez przewijania, czego dzisiejsza wersja nie osiąga.

Wniosek: kierunek nie jest ograniczony do ekranów szczegółu. Nadal trzeba go
sprawdzić na kalendarzu i na formularzu, i to jest zadanie pilota (Faza 4).

### Moja rekomendacja

**Wariant 3 jako kierunek, wariant 1 jako gramatyka treści pod nim.**

To nie jest wymijająca odpowiedź. Te dwa warianty rozwiązują różne problemy:
3 daje tożsamość nagłówkowi ekranu, 1 daje gęstość i czytelność wszystkiemu, co
jest poniżej. W wariancie 3 to zresztą już widać, bo jego część dolna jest
zbudowana dokładnie na wierszach z wariantu 1.

Wariant 2 traktowałbym jako plan awaryjny: jeśli po pilocie okaże się, że
„tablica" nie działa na ekranach bez wyraźnego obiektu, on jest najtańszą
ścieżką odwrotu.

## 4. Sugestie poprawek zebrane po drodze

Poza samym wyglądem, kolejność według tego, co realnie boli:

1. ~~**`text-destructive` nie dociera do ekranu**~~ **Naprawione 2026-08-29**,
   mechanizm i weryfikacja w §2.
2. **`Card` na mobile nie ma propa `marker`**, choć `DESIGN.md` §5 nazywa go
   sygnaturą i web go ma. Mobile nie dostał go nigdy.
3. **Skala odstępów jest przeskalowana o 12,5%.** `nativewind/metro` przyjmuje
   `rem = 14`, a `tailwind.config.js` nie definiuje `spacing`, więc `p-6` to
   21 dp, nie 24 dp.
4. **Cienie nie działały przez `className` i nikt tego nie zauważył.**
   `react-native-css-interop` odrzuca cienie wielowarstwowe, a z jednowarstwowego
   bierze `spread` zamiast rozmycia. Komentarz w `Card.tsx` uzasadnia brak cienia
   projektowo, ale `shadow-md` w tym miejscu też by nic nie dał.
5. **Jedna animacja na 194 pliki** (`Skeleton.tsx`). Aplikacja nie ma reakcji na
   dotyk, przejść list ani pull-to-refresh.
6. **Chipy urywają się na krawędzi bez sygnału**, że lista przewija się w bok.
   Widać to na `00-stan-obecny-realny-ekran.png`.
7. **`Label` nie jest eksportowany z `src/components/ui/index.ts`**, choć jest
   jedną z czterech ról typograficznych. Trzeba go importować ścieżką.

## 5. Pułapki środowiska, żeby nie stracić na nie czasu drugi raz

- **Expo Go na emulatorze nie łączy się przez `exp://127.0.0.1:<port>`**, mimo
  poprawnego `adb reverse`. Działa `exp://10.0.2.2:<port>`. Kosztowało to
  kilkanaście minut i jedno nieudane podejście.
- Dwa osierocone procesy Metro zajmowały porty 8081 i 8082, stąd 8083.
- Tryb ciemny przełącza się przez `adb shell cmd uimode night yes`.

## 6. Stan pracy

Gałąź `claude/redesign-mobile-ds`, worktree
`C:\Users\krzysztof.kozakiewic\Desktop\drively-redesign-mobile`. Główny checkout
i `main` nietknięte. Nic nie jest zmergowane i nic nie czeka na merge.

Zmiany w plikach produkcyjnych: dodany `expo-haptics` w `package.json` oraz
deklaracja ekranu `lab-sheet` w `app/_layout.tsx`, potrzebna do sprawdzenia
sheetów. Reszta to nowe pliki tymczasowe.
