/**
 * Instructions for one step of the road to a licence (L26-DZ-05).
 *
 * Owner's ruling of 2026-08-01 (decision A2), first item of the scope. The
 * journey page already named the seven steps; naming a step is not telling
 * somebody how to take it, and "wyrób PKK" is exactly the kind of instruction
 * that reads as obvious to whoever wrote it and as a wall to whoever has never
 * done it.
 *
 * Every guide answers the same three questions, in the same order, because a
 * learner reads these one after another and a page that reorders itself makes
 * them hunt: what do I do now, what do I need for it, what happens next.
 *
 * The content is product copy and lives here rather than in the CMS side of the
 * driver zone: it changes when the process changes, not when an editor publishes
 * an article, and it must exist for every step or the path has a dead one.
 */

export interface LearnerJourneyStepGuideSection {
    title: string;
    items: string[];
}

export interface LearnerJourneyStepGuide {
    /** Ties the guide to its card in `learnerJourneySteps`. */
    stepId: string;
    /** Polish URL segment, per the language convention. */
    slug: string;
    title: string;
    lead: string;
    now: LearnerJourneyStepGuideSection;
    needs: LearnerJourneyStepGuideSection;
    next: LearnerJourneyStepGuideSection;
    /** What somebody who has done this before would tell you. */
    tips: string[];
}

export const learnerJourneyStepGuides: LearnerJourneyStepGuide[] = [
    {
        stepId: 'goal',
        slug: 'wybor-kategorii',
        title: 'Wybór kategorii i celu kursu',
        lead: 'Zanim zapiszesz się na kurs, rozstrzygnij dwie rzeczy: jaką kategorię chcesz zdobyć i w jakim tempie. Od tego zależy cena, długość kursu i to, kiedy w ogóle możesz zacząć.',
        now: {
            title: 'Co teraz',
            items: [
                'Ustal kategorię. Do samochodu osobowego to kat. B; skuter i motocykl mają własne kategorie (AM, A1, A2, A), a przyczepa powyżej dopuszczalnej masy zestawu wymaga B+E.',
                'Sprawdź, kiedy możesz zacząć. Kurs na kat. B wolno rozpocząć na trzy miesiące przed osiągnięciem wymaganego wieku, a egzamin zdaje się już po urodzinach.',
                'Zdecyduj o tempie. Kurs standardowy rozkłada jazdy na kilka tygodni, ekspresowy ściska je w kilkanaście dni i kosztuje więcej. Weekendowy jest dla kogoś, kto pracuje.',
                'Policz budżet z góry: kurs, badanie lekarskie, egzamin państwowy i opłata za wydanie dokumentu to cztery osobne kwoty, nie jedna.',
            ],
        },
        needs: {
            title: 'Czego potrzebujesz',
            items: [
                'Numeru PESEL, bo bez niego nie powstanie profil kandydata na kierowcę.',
                'Decyzji o mieście, w którym chcesz jeździć: egzamin zdaje się w konkretnym WORD-zie i warto ćwiczyć tam, gdzie potem pojedziesz.',
                'Kilkunastu minut na porównanie ofert. To jedyny moment, w którym cena kursu jeszcze cokolwiek zmienia.',
            ],
        },
        next: {
            title: 'Co dalej',
            items: [
                'Następny krok to formalności: badanie lekarskie i profil kandydata na kierowcę.',
                'PKK wyrabia się przed zapisem do szkoły, więc zacznij od niego, a nie od podpisania umowy.',
            ],
        },
        tips: [
            'Kategoria B nie obejmuje motocykla ani ciężkiej przyczepy. Jeśli planujesz jedno i drugie, sprawdź, czy szkoła prowadzi obie kategorie, bo drugi kurs w tej samej szkole bywa tańszy.',
            'Cena „od" na ulotce zwykle nie zawiera egzaminu wewnętrznego i jazd dodatkowych. Pytaj o cenę całego kursu, nie o cenę godziny.',
        ],
    },
    {
        stepId: 'formalities',
        slug: 'pkk-i-badania',
        title: 'PKK i badanie lekarskie',
        lead: 'Profil kandydata na kierowcę (PKK) to elektroniczny wniosek, bez którego żadna szkoła nie zapisze Cię na kurs, a WORD nie przyjmie na egzamin. Wyrabia się go raz i służy do końca procesu.',
        now: {
            title: 'Co teraz',
            items: [
                'Zrób badanie lekarskie u lekarza uprawnionego do badań kierowców. Nie każdy lekarz rodzinny nim jest, więc pytaj wprost o orzeczenie dla kandydata na kierowcę.',
                'Przygotuj zdjęcie w formacie jak do dowodu: aktualne, na jasnym tle, twarz na wprost.',
                'Złóż wniosek o PKK w wydziale komunikacji starostwa albo urzędu miasta właściwego dla Twojego miejsca zamieszkania. Część urzędów przyjmuje wniosek elektronicznie.',
                'Odbierz numer PKK. To ciąg cyfr, który podajesz szkole jazdy przy zapisie.',
            ],
        },
        needs: {
            title: 'Czego potrzebujesz',
            items: [
                'Orzeczenia lekarskiego o braku przeciwwskazań zdrowotnych do kierowania pojazdem.',
                'Dokumentu tożsamości i jednego zdjęcia.',
                'Zgody rodzica albo opiekuna, jeśli nie masz jeszcze pełnoletności.',
                'Cierpliwości: urząd ma czas na wydanie profilu, więc nie planuj pierwszej jazdy na następny dzień.',
            ],
        },
        next: {
            title: 'Co dalej',
            items: [
                'Z numerem PKK wybierasz szkołę jazdy i podpisujesz umowę.',
                'Ten sam numer wędruje potem do WORD-u przy zapisie na egzamin, więc zapisz go sobie w telefonie.',
            ],
        },
        tips: [
            'Badanie lekarskie robi się przed wnioskiem o PKK, nie po. Urząd potrzebuje orzeczenia, żeby profil w ogóle utworzyć.',
            'Jeśli nosisz okulary albo soczewki, weź je na badanie. Wpis o obowiązku korekcji wzroku trafia potem na prawo jazdy i jego brak przy egzaminie bywa problemem.',
            'PKK jest przypisany do Ciebie, a nie do szkoły. Zmiana szkoły w trakcie kursu nie wymaga wyrabiania nowego profilu.',
        ],
    },
    {
        stepId: 'school',
        slug: 'wybor-szkoly',
        title: 'Wybór szkoły jazdy',
        lead: 'Szkoła decyduje o tym, ile razy podejdziesz do egzaminu, a nie tylko o tym, ile zapłacisz. Trzy rzeczy odróżniają od siebie oferty, które na pierwszy rzut oka wyglądają tak samo.',
        now: {
            title: 'Co teraz',
            items: [
                'Porównaj zdawalność, a nie samą cenę. Procent zdanych egzaminów praktycznych mówi o szkole więcej niż każda inna liczba w ofercie.',
                'Sprawdź, czy szkoła jeździ autem tego samego typu, co WORD w Twoim mieście, i czy ćwiczy na trasach egzaminacyjnych.',
                'Zapytaj o cenę jazdy dodatkowej. Prawie każdy dobiera kilka godzin ponad ustawowe minimum i to jest realny koszt kursu.',
                'Przeczytaj opinie pod kątem organizacji: odwoływane jazdy i brak terminów kosztują więcej czasu niż różnica w cenie.',
            ],
        },
        needs: {
            title: 'Czego potrzebujesz',
            items: [
                'Numeru PKK, bez niego zapis jest niemożliwy.',
                'Dokumentu tożsamości do podpisania umowy.',
                'Zaliczki albo pierwszej raty, w zależności od tego, jak szkoła rozlicza kurs.',
            ],
        },
        next: {
            title: 'Co dalej',
            items: [
                'Po zapisie zaczyna się część teoretyczna, stacjonarnie albo online.',
                'Praktykę można zwykle zacząć równolegle z teorią, więc od razu ustal z instruktorem pierwsze terminy.',
            ],
        },
        tips: [
            'Umowa jest dokumentem, a nie formalnością. Sprawdź w niej zasady zwrotu przy rezygnacji i to, jak długo szkoła gwarantuje cenę jazd dodatkowych.',
            'Szkoła bliżej domu wygrywa z tańszą po drugiej stronie miasta częściej, niż się wydaje: trzydzieści godzin jazd to trzydzieści dojazdów.',
        ],
    },
    {
        stepId: 'theory',
        slug: 'teoria',
        title: 'Teoria i egzamin teoretyczny',
        lead: 'Teoria to jedyna część kursu, którą możesz zrobić szybciej niż ktokolwiek Ci każe. Egzamin państwowy z teorii zdaje się w WORD-zie i można go zaliczyć jeszcze w trakcie jazd.',
        now: {
            title: 'Co teraz',
            items: [
                'Odbądź część teoretyczną kursu: stacjonarnie w szkole albo w formie e-learningu, jeśli szkoła ją oferuje.',
                'Rozwiązuj oficjalną bazę pytań egzaminacyjnych, a nie przypadkowe testy z internetu. Na egzaminie zobaczysz pytania właśnie z niej.',
                'Naucz się rozpoznawać pytania z filmami. Odpowiadasz na nie z pamięci, bo materiału nie da się cofnąć.',
                'Zapisz się na egzamin teoretyczny w WORD, gdy trafiasz stabilnie powyżej progu zdawalności na testach próbnych.',
            ],
        },
        needs: {
            title: 'Czego potrzebujesz',
            items: [
                'Numeru PKK do zapisu na egzamin.',
                'Opłaty za egzamin teoretyczny, wnoszonej do WORD-u przed terminem.',
                'Dokumentu tożsamości w dniu egzaminu, bez niego nie zostaniesz wpuszczony na salę.',
            ],
        },
        next: {
            title: 'Co dalej',
            items: [
                'Zdana teoria otwiera drogę do egzaminu praktycznego.',
                'Kolejny krok to jazdy: liczy się nie tylko liczba godzin, ale i to, czy jeździsz po trasach egzaminacyjnych.',
            ],
        },
        tips: [
            'Egzamin teoretyczny ma limit czasu na każde pytanie i nie da się wrócić do poprzedniego. Ćwicz w takim samym trybie, a nie bez zegara.',
            'Wynik teorii jest ważny bezterminowo, ale badanie lekarskie i PKK mają swoje terminy. Nie odkładaj praktyki na później bez sprawdzenia dat.',
        ],
    },
    {
        stepId: 'practice',
        slug: 'jazdy',
        title: 'Jazdy z instruktorem',
        lead: 'Ustawowe minimum godzin nie jest miarą gotowości, tylko warunkiem dopuszczenia. Ta część kursu decyduje o tym, ile razy podejdziesz do egzaminu praktycznego.',
        now: {
            title: 'Co teraz',
            items: [
                'Ustal z instruktorem cel każdej lekcji zamiast „pojeździmy". Godzina z jednym tematem uczy więcej niż trzy bez tematu.',
                'Poproś o jazdy po trasach egzaminacyjnych z Twojego WORD-u, gdy opanujesz już podstawy ruchu.',
                'Ćwicz manewry, które lubisz najmniej. To one wracają na egzaminie, a nie te, które wychodzą.',
                'Zapisuj po każdej jeździe, co poszło źle. Lista z trzech lekcji pokazuje wzorzec, którego po jednej nie widać.',
                'Przed rezerwacją egzaminu poproś o jazdę kontrolną w warunkach egzaminacyjnych, bez podpowiedzi instruktora.',
            ],
        },
        needs: {
            title: 'Czego potrzebujesz',
            items: [
                'Zaliczonej części teoretycznej kursu w szkole (egzamin państwowy z teorii możesz zdać równolegle).',
                'Realnego zapasu czasu: jazdy odwołane przez pogodę albo chorobę instruktora potrafią przesunąć koniec kursu o dwa tygodnie.',
                'Budżetu na jazdy dodatkowe. Ustawowe minimum wystarcza mniejszości kursantów i to jest normalne, a nie porażka.',
                'Zaliczonego egzaminu wewnętrznego w szkole, bo bez niego szkoła nie zamknie kursu w profilu PKK.',
            ],
        },
        next: {
            title: 'Co dalej',
            items: [
                'Po egzaminie wewnętrznym szkoła aktualizuje Twój profil PKK i dopiero wtedy WORD przyjmie zapis na egzamin praktyczny.',
                'Kolejny krok to ostatni tydzień przed egzaminem: powtórka najczęstszych błędów i sprawdzenie, co zabrać.',
            ],
        },
        tips: [
            'Umów jazdy o tej porze dnia, o której planujesz egzamin. Ten sam skrzyżowanie o 8 rano i o 14 to dwie różne sytuacje drogowe.',
            'Jeśli instruktor Ci nie odpowiada, poproś o zmianę zamiast kończyć kurs w milczeniu. Szkoły robią to rutynowo i nie jest to skarga.',
            'Jazda dodatkowa kupiona przed egzaminem jest tańsza niż drugie podejście do egzaminu razem z tygodniami czekania na termin.',
        ],
    },
    {
        stepId: 'exam',
        slug: 'egzamin-panstwowy',
        title: 'Egzamin państwowy w WORD',
        lead: 'Egzamin praktyczny sprawdza dwie rzeczy naraz: czy umiesz prowadzić i czy potrafisz pokazać, że obserwujesz drogę. Druga z nich odpada częściej niż pierwsza.',
        now: {
            title: 'Co teraz',
            items: [
                'Sprawdź w profilu PKK, czy szkoła zamknęła kurs. Bez tego zapis na egzamin praktyczny jest niemożliwy.',
                'Zapisz się na termin w WORD i wnieś opłatę egzaminacyjną. Terminy w dużych miastach potrafią być odległe, więc rezerwuj z zapasem.',
                'Powtórz zadania z placu manewrowego: przygotowanie pojazdu, sprawdzenie stanu technicznego i pierwszy manewr.',
                'Przećwiczyć obserwację na głos z instruktorem. Egzaminator ocenia to, co widzi, a nie to, co pomyślałeś.',
                'Zaplanuj dojazd tak, żeby być w WORD-zie kwadrans wcześniej, bez pośpiechu i bez szukania parkingu.',
            ],
        },
        needs: {
            title: 'Czego potrzebujesz',
            items: [
                'Dokumentu tożsamości ze zdjęciem, bez niego nie zostaniesz dopuszczony.',
                'Okularów albo soczewek, jeśli masz wpisaną korekcję wzroku.',
                'Opłaty za egzamin praktyczny, wniesionej przed terminem.',
                'Złożonego oświadczenia o miejscu zamieszkania na terytorium Polski. Od 3 września 2026 r. składa się je pod rygorem odpowiedzialności karnej, najpóźniej w dniu przystąpienia do egzaminu państwowego albo odbioru prawa jazdy (art. 11 ust. 1a ustawy o kierujących pojazdami). Jest częścią nowego wzoru wniosku, a urząd odnotowuje jego złożenie w profilu PKK.',
                'Spokojnej głowy: egzamin trwa około czterdziestu minut, a większość błędów krytycznych zdarza się w pierwszych pięciu.',
            ],
        },
        next: {
            title: 'Co dalej',
            items: [
                'Wynik pozytywny trafia do systemu i uruchamia wydanie prawa jazdy, o które wnioskujesz w urzędzie.',
                'Wynik negatywny nie kasuje niczego poza tym podejściem: PKK zostaje, teoria zostaje, umawiasz kolejny termin.',
                'Ostatni krok to odbiór dokumentu i okres próbny świeżego kierowcy.',
            ],
        },
        tips: [
            'Egzaminator nie może Cię zaskoczyć trasą, ale może polecić manewr w miejscu, którego nie ćwiczyłeś. Pytaj instruktora o zadania z placu, a nie tylko o miasto.',
            'Poprawka po niezdanym egzaminie kosztuje tyle co pierwsze podejście. Warto wrócić na jedną jazdę pomiędzy, zamiast umawiać termin od razu.',
            'Zabierz ze sobą wodę i coś do jedzenia. Poślizg w harmonogramie WORD-u o godzinę nie jest niczym niezwykłym.',
        ],
    },
    {
        stepId: 'after-passing',
        slug: 'odbior-i-okres-probny',
        title: 'Odbiór dokumentu i okres próbny',
        lead: 'Zdany egzamin to nie koniec formalności. Prawo jazdy trzeba jeszcze odebrać, a pierwsze dwa lata za kierownicą mają własne zasady, których złamanie kosztuje więcej niż zwykle.',
        now: {
            title: 'Co teraz',
            items: [
                'Złóż wniosek o wydanie prawa jazdy w tym samym wydziale komunikacji, który wydał Ci PKK, i wnieś opłatę za dokument.',
                'Sprawdź status wniosku, zanim pojedziesz po odbiór. Urzędy udostępniają to online i oszczędza to jednej wizyty.',
                'Odbierz dokument osobiście, z dowodem tożsamości.',
                'Sprawdź, czy dane i ewentualne kody ograniczeń (na przykład obowiązek jazdy w okularach) są na nim poprawne. Poprawka po latach jest dużo trudniejsza.',
                'Zaplanuj pierwsze samodzielne trasy na znanych drogach i o spokojnej porze, zanim wjedziesz w godziny szczytu.',
            ],
        },
        needs: {
            title: 'Czego potrzebujesz',
            items: [
                'Pozytywnego wyniku egzaminu państwowego w systemie.',
                'Wniosku o wydanie dokumentu i opłaty za jego wydanie.',
                'Dokumentu tożsamości przy odbiorze.',
                'Ubezpieczenia OC pojazdu, którym zaczniesz jeździć, oraz świadomości, że jako świeży kierowca zapłacisz za nie więcej.',
            ],
        },
        next: {
            title: 'Co dalej',
            items: [
                'Pierwsze prawo jazdy kat. B otwiera okres próbny: przez pierwsze dwa lata obowiązują ostrzejsze zasady, w tym zakaz prowadzenia po jakiejkolwiek ilości alkoholu.',
                'W tym czasie warto ustawić sobie przypomnienia o terminach, które łatwo przegapić.',
                'Kalkulator okresu próbnego w Strefie kierowcy policzy Twoje daty na podstawie dnia wydania dokumentu.',
            ],
        },
        tips: [
            'Pierwsze prawo jazdy kat. B nie jest wydawane na standardowe 15 lat: dostajesz je tylko na czas okresu próbnego (2 lata, 3 lata przy B17). Po jego zakończeniu trzeba wystąpić o nowy dokument i zapłacić za kolejny blankiet.',
            'Żadna naklejka ani listek nie są dziś wymagane: to przepis z nowelizacji 2018 r., który nigdy nie wszedł w życie. Ograniczenia okresu próbnego obowiązują niezależnie od tego, czy coś naklejasz na aucie.',
            'Pierwszy mandat w okresie próbnym waży więcej niż później: przy poważniejszych naruszeniach okres się wydłuża albo uprawnienia są cofane.',
        ],
    },
];

export const getLearnerJourneyStepGuide = (
    slug: string,
): LearnerJourneyStepGuide | undefined =>
    learnerJourneyStepGuides.find((guide) => guide.slug === slug);

export const getLearnerJourneyStepGuideByStepId = (
    stepId: string,
): LearnerJourneyStepGuide | undefined =>
    learnerJourneyStepGuides.find((guide) => guide.stepId === stepId);
