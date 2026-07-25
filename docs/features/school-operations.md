# Operacje szkoly

Sekcja **Szkoly > Operacje** zbiera biezaca prace biura: sprawy wymagajace
reakcji, kursantow czekajacych na instruktora, planowanie pierwszej jazdy,
propozycje przypisan i jazdy do rozliczenia. Kazda zakladka jest widoczna tylko
dla pracownika z odpowiednim uprawnieniem.

## Do zrobienia

Domyslna zakladka pokazuje kafle z najwazniejszymi sprawami. Kafel **Skrzynka
spraw operacyjnych** jest podgladem: prezentuje kilka najpilniejszych spraw i
prowadzi do pelnej skrzynki. Pracownik bez uprawnien operacyjnych widzi w tym
miejscu informacje o braku dostepu, nie pusta liste.

## Skrzynka spraw

Zakladka **Skrzynka** pokazuje wszystkie sprawy, jakie widzi dany pracownik,
pogrupowane wedlug terminu: **Przeterminowane**, **Dzis**, **W tym tygodniu**,
**Pozniej**. Sprawy sa uporzadkowane od najpilniejszych: najpierw kubelek, potem
oznaczenie pilnosci, na koncu sam termin.

Skrzynka zbiera sprawy z calego panelu - brak dokumentacji jazdy, brak podpisu
wpisu, propozycje instruktora do decyzji, jazdy do rozliczenia, zblizajace sie
egzaminy i konczace sie dokumenty pojazdow. Kazda pozycja jest klikalna i
prowadzi do wlasciwego kontekstu pracy.

### Filtry i powrot do stanu

Nad lista sa dwa filtry:

- **Termin** - jeden z czterech kubelkow; przy kazdym widac, ile spraw w nim
  czeka. Liczniki dotycza calej skrzynki, nie biezacego filtra, wiec po
  zawezeniu widoku dalej wiadomo, ile spraw zostalo poza nim.
- **Priorytet** - **Tylko pilne**, czyli sprawy przeterminowane albo z terminem
  w ciagu najblizszej doby. Pilnosc przecina sie z terminami, dlatego jest
  osobnym filtrem, a nie kolejnym kubelkiem.

Filtry i numer strony sa zapisane w adresie strony. Przejscie do sprawy i powrot
przegladarka wraca do tego samego, przefiltrowanego widoku, a link mozna wyslac
wspolpracownikowi.

Dluga lista jest stronicowana. Gdy filtry nic nie zwracaja, skrzynka mowi wprost,
ze to wynik filtrow, i proponuje ich zmiane - inaczej niz przy naprawde pustej
skrzynce, ktora oznacza, ze nic nie wymaga reakcji.

## Zakres pracownika

Skrzynka pokazuje wylacznie sprawy z uprawnien danego pracownika: typ sprawy,
ktorego nie wolno mu ogladac, nie pojawia sie wcale, a instruktor widzi
dokumentacje wlasnych jazd, nie calej szkoly.
