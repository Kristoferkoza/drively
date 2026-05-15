import type {
    MockExamAnswerKey,
    MockExamMedia,
    MockExamQuestion,
    MockExamQuestionOption,
    MockExamScope,
} from './mock-exam.types';

type MockExamQuestionPoints = 1 | 2 | 3;
type BinaryAnswerKey = Extract<MockExamAnswerKey, 'TAK' | 'NIE'>;
type SpecialistAnswerKey = Extract<MockExamAnswerKey, 'A' | 'B' | 'C'>;

interface BasicQuestionSource {
    id: string;
    text: string;
    correctAnswer: BinaryAnswerKey;
    media?: MockExamMedia;
}

interface SpecialistQuestionSource {
    id: string;
    text: string;
    options: readonly [string, string, string];
    correctAnswer: SpecialistAnswerKey;
    media?: MockExamMedia;
}

const YES_NO_OPTIONS: MockExamQuestionOption[] = [
    { key: 'TAK', label: 'Tak' },
    { key: 'NIE', label: 'Nie' },
];

const MEDIA = {
    crosswalkApproachVideo: {
        type: 'video',
        src: '/theory/mock-exam/crosswalk-approach.webm',
        mimeType: 'video/webm',
        title: 'Dojazd do przejścia dla pieszych',
        description:
            'Krótki materiał pokazuje pojazd zbliżający się do oznakowanego przejścia dla pieszych.',
        alt: 'Nagranie przedstawiające samochód zbliżający się do przejścia dla pieszych.',
    },
    laneChangeVideo: {
        type: 'video',
        src: '/theory/mock-exam/lane-change.webm',
        mimeType: 'video/webm',
        title: 'Zmiana pasa ruchu',
        description:
            'Krótki materiał pokazuje ocenę sytuacji przed zmianą pasa ruchu w ruchu miejskim.',
        alt: 'Nagranie przedstawiające samochód przygotowujący się do zmiany pasa ruchu.',
    },
    priorityIntersection: {
        type: 'image',
        src: '/theory/mock-exam/priority-intersection.svg',
        title: 'Skrzyżowanie z drogą podporządkowaną',
        description:
            'Schematyczny widok skrzyżowania z oznakowaniem pierwszeństwa przejazdu.',
        alt: 'Schemat skrzyżowania z drogą podporządkowaną i znakami pierwszeństwa.',
    },
    railCrossing: {
        type: 'image',
        src: '/theory/mock-exam/rail-crossing.svg',
        title: 'Przejazd kolejowy',
        description:
            'Schemat przejazdu kolejowego z sygnalizacją i zamykającą się zaporą.',
        alt: 'Schemat przejazdu kolejowego z czerwonym sygnałem i opuszczoną zaporą.',
    },
    roundaboutLanes: {
        type: 'image',
        src: '/theory/mock-exam/roundabout-lanes.svg',
        title: 'Ruch na rondzie',
        description:
            'Schemat ronda z pasami ruchu i kierunkami opuszczania skrzyżowania.',
        alt: 'Schemat ronda z zaznaczonymi pasami ruchu.',
    },
    schoolBusStop: {
        type: 'image',
        src: '/theory/mock-exam/school-bus-stop.svg',
        title: 'Przystanek przy szkole',
        description:
            'Schemat sytuacji przy przystanku autobusowym w pobliżu szkoły.',
        alt: 'Schemat autobusu zatrzymanego przy przystanku obok przejścia dla pieszych.',
    },
    badWeatherRoad: {
        type: 'image',
        src: '/theory/mock-exam/bad-weather-road.svg',
        title: 'Trudne warunki drogowe',
        description:
            'Schemat jazdy w czasie deszczu przy ograniczonej widoczności.',
        alt: 'Schemat drogi podczas deszczu z ograniczoną widocznością.',
    },
    dashboardWarning: {
        type: 'image',
        src: '/theory/mock-exam/dashboard-warning.svg',
        title: 'Kontrolki ostrzegawcze',
        description:
            'Schemat deski rozdzielczej z podświetloną kontrolką ostrzegawczą.',
        alt: 'Schemat deski rozdzielczej z kontrolką ciśnienia oleju.',
    },
    childSeat: {
        type: 'image',
        src: '/theory/mock-exam/child-seat.svg',
        title: 'Przewożenie dziecka',
        description:
            'Schemat fotelika dziecięcego zamontowanego na siedzeniu samochodu.',
        alt: 'Schemat dziecka przewożonego w foteliku bezpieczeństwa.',
    },
    tireCondition: {
        type: 'image',
        src: '/theory/mock-exam/tire-condition.svg',
        title: 'Stan ogumienia',
        description: 'Schemat opony z zaznaczonym bieżnikiem i ciśnieniem.',
        alt: 'Schemat opony z oznaczeniem bieżnika i ciśnienia powietrza.',
    },
} satisfies Record<string, MockExamMedia>;

const MOCK_EXAM_BLUEPRINT = [
    { scope: 'basic', points: 3, count: 10 },
    { scope: 'basic', points: 2, count: 6 },
    { scope: 'basic', points: 1, count: 4 },
    { scope: 'specialist', points: 3, count: 6 },
    { scope: 'specialist', points: 2, count: 4 },
    { scope: 'specialist', points: 1, count: 2 },
] as const satisfies ReadonlyArray<{
    scope: MockExamScope;
    points: MockExamQuestionPoints;
    count: number;
}>;

function cloneMedia(media?: MockExamMedia) {
    return media ? { ...media } : undefined;
}

function createBasicQuestions(
    points: MockExamQuestionPoints,
    questions: readonly BasicQuestionSource[],
): MockExamQuestion[] {
    return questions.map((question) => ({
        id: `basic-${points}-${question.id}`,
        scope: 'basic',
        points,
        text: question.text,
        options: YES_NO_OPTIONS,
        correctAnswer: question.correctAnswer,
        media: cloneMedia(question.media),
    }));
}

function createSpecialistQuestions(
    points: MockExamQuestionPoints,
    questions: readonly SpecialistQuestionSource[],
): MockExamQuestion[] {
    return questions.map((question) => ({
        id: `specialist-${points}-${question.id}`,
        scope: 'specialist',
        points,
        text: question.text,
        options: [
            { key: 'A', label: question.options[0] },
            { key: 'B', label: question.options[1] },
            { key: 'C', label: question.options[2] },
        ],
        correctAnswer: question.correctAnswer,
        media: cloneMedia(question.media),
    }));
}

const BASIC_QUESTIONS_3_POINTS: BasicQuestionSource[] = [
    {
        id: 'pedestrian-crossing-approach',
        text: 'Czy zbliżając się do przejścia dla pieszych masz obowiązek zachować szczególną ostrożność?',
        correctAnswer: 'TAK',
        media: MEDIA.crosswalkApproachVideo,
    },
    {
        id: 'red-traffic-light',
        text: 'Czy wolno Ci wjechać za sygnalizator, jeżeli nadawany jest sygnał czerwony?',
        correctAnswer: 'NIE',
    },
    {
        id: 'blocked-intersection',
        text: 'Czy wolno wjechać na skrzyżowanie, jeżeli po drugiej stronie nie ma miejsca do kontynuowania jazdy?',
        correctAnswer: 'NIE',
        media: MEDIA.priorityIntersection,
    },
    {
        id: 'handheld-phone',
        text: 'Czy podczas jazdy wolno korzystać z telefonu wymagającego trzymania słuchawki lub mikrofonu w ręku?',
        correctAnswer: 'NIE',
    },
    {
        id: 'emergency-vehicle',
        text: 'Czy masz obowiązek ułatwić przejazd pojazdowi uprzywilejowanemu wysyłającemu jednocześnie sygnały świetlne i dźwiękowe?',
        correctAnswer: 'TAK',
    },
    {
        id: 'rail-crossing-red-signal',
        text: 'Czy przy czerwonym sygnale nadawanym przed przejazdem kolejowym masz obowiązek zatrzymać pojazd?',
        correctAnswer: 'TAK',
        media: MEDIA.railCrossing,
    },
    {
        id: 'overtaking-before-crossing',
        text: 'Czy wolno wyprzedzać pojazd bezpośrednio przed przejściem dla pieszych na jezdni z ruchem w obu kierunkach?',
        correctAnswer: 'NIE',
    },
    {
        id: 'speed-to-conditions',
        text: 'Czy kierujący powinien dostosować prędkość do warunków atmosferycznych, widoczności i natężenia ruchu?',
        correctAnswer: 'TAK',
        media: MEDIA.badWeatherRoad,
    },
    {
        id: 'safe-distance',
        text: 'Czy zachowanie bezpiecznego odstępu od poprzedzającego pojazdu zmniejsza ryzyko najechania na jego tył?',
        correctAnswer: 'TAK',
    },
    {
        id: 'stop-sign',
        text: 'Czy znak STOP zobowiązuje Cię do zatrzymania pojazdu przed wjazdem na skrzyżowanie?',
        correctAnswer: 'TAK',
    },
    {
        id: 'closed-rail-barrier',
        text: 'Czy wolno objechać opuszczone zapory na przejeździe kolejowym, jeżeli nie widzisz nadjeżdżającego pociągu?',
        correctAnswer: 'NIE',
        media: MEDIA.railCrossing,
    },
    {
        id: 'injured-accident-help',
        text: 'Czy będąc uczestnikiem wypadku, w którym są osoby ranne, masz obowiązek udzielić niezbędnej pomocy i wezwać służby?',
        correctAnswer: 'TAK',
    },
    {
        id: 'seat-belts-driver',
        text: 'Czy kierujący samochodem osobowym ma obowiązek korzystania z pasów bezpieczeństwa, jeżeli nie jest z tego zwolniony?',
        correctAnswer: 'TAK',
    },
    {
        id: 'fog-high-beams',
        text: 'Czy podczas jazdy we mgle światła drogowe zwykle poprawiają widoczność kierującemu?',
        correctAnswer: 'NIE',
        media: MEDIA.badWeatherRoad,
    },
    {
        id: 'uncontrolled-right-hand-rule',
        text: 'Czy na skrzyżowaniu równorzędnym masz obowiązek ustąpić pierwszeństwa pojazdowi nadjeżdżającemu z prawej strony?',
        correctAnswer: 'TAK',
        media: MEDIA.priorityIntersection,
    },
    {
        id: 'lane-change-safety',
        text: 'Czy przed zmianą pasa ruchu należy upewnić się, że manewr nie spowoduje zagrożenia dla innych uczestników ruchu?',
        correctAnswer: 'TAK',
        media: MEDIA.laneChangeVideo,
    },
    {
        id: 'alcohol-driving',
        text: 'Czy wolno kierować pojazdem po spożyciu alkoholu w ilości powodującej stan nietrzeźwości?',
        correctAnswer: 'NIE',
    },
    {
        id: 'cyclist-overtake-distance',
        text: 'Czy podczas wyprzedzania rowerzysty należy zachować bezpieczny odstęp boczny?',
        correctAnswer: 'TAK',
    },
    {
        id: 'yellow-light-speed-up',
        text: 'Czy sygnał żółty na sygnalizatorze oznacza, że należy przyspieszyć, aby zdążyć przejechać przez skrzyżowanie?',
        correctAnswer: 'NIE',
    },
    {
        id: 'school-bus-caution',
        text: 'Czy zbliżając się do autobusu stojącego przy przystanku w pobliżu szkoły, należy zachować szczególną ostrożność?',
        correctAnswer: 'TAK',
        media: MEDIA.schoolBusStop,
    },
    {
        id: 'pedestrian-visible-on-crosswalk',
        text: 'Czy masz obowiązek ustąpić pierwszeństwa pieszemu znajdującemu się na przejściu dla pieszych?',
        correctAnswer: 'TAK',
        media: MEDIA.crosswalkApproachVideo,
    },
    {
        id: 'reverse-on-motorway',
        text: 'Czy na autostradzie wolno cofać pojazdem, jeżeli minąłeś właściwy zjazd?',
        correctAnswer: 'NIE',
    },
];

const BASIC_QUESTIONS_2_POINTS: BasicQuestionSource[] = [
    {
        id: 'daily-dipped-beam',
        text: 'Czy kierujący samochodem osobowym ma obowiązek używania świateł mijania albo świateł do jazdy dziennej w czasie jazdy?',
        correctAnswer: 'TAK',
    },
    {
        id: 'signal-before-turn',
        text: 'Czy zamiar zmiany kierunku jazdy należy zasygnalizować zawczasu i wyraźnie?',
        correctAnswer: 'TAK',
        media: MEDIA.laneChangeVideo,
    },
    {
        id: 'horn-in-built-up-area',
        text: 'Czy w obszarze zabudowanym wolno używać sygnału dźwiękowego tylko po to, aby ponaglić innego kierującego?',
        correctAnswer: 'NIE',
    },
    {
        id: 'disabled-parking',
        text: 'Czy wolno zaparkować na miejscu przeznaczonym dla osoby niepełnosprawnej bez wymaganych uprawnień?',
        correctAnswer: 'NIE',
    },
    {
        id: 'fog-lights-clear-weather',
        text: 'Czy tylnych świateł przeciwmgłowych można używać przy dobrej przejrzystości powietrza?',
        correctAnswer: 'NIE',
        media: MEDIA.badWeatherRoad,
    },
    {
        id: 'speed-limit-sign',
        text: 'Czy po minięciu znaku ograniczenia prędkości do 30 km/h możesz jechać szybciej, jeżeli droga jest pusta?',
        correctAnswer: 'NIE',
    },
    {
        id: 'parking-before-crosswalk',
        text: 'Czy zatrzymanie pojazdu bezpośrednio przed przejściem dla pieszych może ograniczyć widoczność pieszych innym kierującym?',
        correctAnswer: 'TAK',
        media: MEDIA.crosswalkApproachVideo,
    },
    {
        id: 'hazards-for-illegal-stop',
        text: 'Czy włączenie świateł awaryjnych uprawnia do zatrzymania pojazdu w miejscu, w którym jest to zabronione?',
        correctAnswer: 'NIE',
    },
    {
        id: 'child-restraint',
        text: 'Czy dziecko wymagające urządzenia przytrzymującego powinno być przewożone w odpowiednio dobranym foteliku albo innym urządzeniu ochronnym?',
        correctAnswer: 'TAK',
        media: MEDIA.childSeat,
    },
    {
        id: 'snow-covered-windows',
        text: 'Czy przed rozpoczęciem jazdy należy usunąć z szyb, lusterek i świateł śnieg ograniczający widoczność?',
        correctAnswer: 'TAK',
    },
    {
        id: 'roundabout-indicator-exit',
        text: 'Czy opuszczając rondo należy zasygnalizować zamiar zmiany kierunku jazdy?',
        correctAnswer: 'TAK',
        media: MEDIA.roundaboutLanes,
    },
    {
        id: 'bus-lane-without-permission',
        text: 'Czy samochodem osobowym wolno korzystać z pasa oznaczonego wyłącznie dla autobusów, jeżeli znaki nie dopuszczają takiej możliwości?',
        correctAnswer: 'NIE',
    },
    {
        id: 'overtaking-sign-ban',
        text: 'Czy znak zakaz wyprzedzania zabrania wyprzedzania pojazdów silnikowych wielośladowych?',
        correctAnswer: 'TAK',
    },
    {
        id: 'dirty-lights-night',
        text: 'Czy zabrudzone reflektory mogą zmniejszyć widoczność pojazdu i oświetlenie drogi?',
        correctAnswer: 'TAK',
    },
];

const BASIC_QUESTIONS_1_POINT: BasicQuestionSource[] = [
    {
        id: 'adjust-mirrors',
        text: 'Czy przed rozpoczęciem jazdy warto ustawić lusterka tak, aby ograniczyć martwe pola obserwacji?',
        correctAnswer: 'TAK',
    },
    {
        id: 'low-tire-pressure',
        text: 'Czy zbyt niskie ciśnienie w oponach może pogorszyć prowadzenie pojazdu i wydłużyć drogę hamowania?',
        correctAnswer: 'TAK',
        media: MEDIA.tireCondition,
    },
    {
        id: 'illegible-plates',
        text: 'Czy wolno jechać pojazdem z tablicami rejestracyjnymi zasłoniętymi w sposób uniemożliwiający ich odczytanie?',
        correctAnswer: 'NIE',
    },
    {
        id: 'eco-smooth-driving',
        text: 'Czy płynna jazda i przewidywanie sytuacji na drodze mogą zmniejszyć zużycie paliwa?',
        correctAnswer: 'TAK',
    },
    {
        id: 'navigation-distraction',
        text: 'Czy obsługiwanie nawigacji w czasie jazdy może odwrócić uwagę od sytuacji na drodze?',
        correctAnswer: 'TAK',
    },
    {
        id: 'engine-oil-check',
        text: 'Czy regularna kontrola poziomu oleju silnikowego pomaga zapobiegać awarii pojazdu?',
        correctAnswer: 'TAK',
        media: MEDIA.dashboardWarning,
    },
    {
        id: 'loose-cabin-items',
        text: 'Czy luźno leżące przedmioty w kabinie mogą stwarzać zagrożenie podczas gwałtownego hamowania?',
        correctAnswer: 'TAK',
    },
    {
        id: 'seat-position',
        text: 'Czy prawidłowe ustawienie fotela ułatwia skuteczne operowanie pedałami i kierownicą?',
        correctAnswer: 'TAK',
    },
    {
        id: 'fuel-reserve-ignore',
        text: 'Czy świecącą się rezerwę paliwa można zawsze ignorować, ponieważ nie ma wpływu na bezpieczeństwo podróży?',
        correctAnswer: 'NIE',
    },
    {
        id: 'route-planning',
        text: 'Czy zaplanowanie trasy przed jazdą może ograniczyć stres i liczbę gwałtownych manewrów?',
        correctAnswer: 'TAK',
    },
];

const SPECIALIST_QUESTIONS_3_POINTS: SpecialistQuestionSource[] = [
    {
        id: 'abs-emergency-braking',
        text: 'Jak powinien zachować się kierujący samochodem wyposażonym w ABS podczas hamowania awaryjnego?',
        options: [
            'Nacisnąć mocno pedał hamulca i kierować pojazdem w wybranym kierunku',
            'Pulsacyjnie naciskać pedał hamulca, aby zastąpić działanie ABS',
            'Wyłączyć zapłon, aby szybciej zatrzymać pojazd',
        ],
        correctAnswer: 'A',
    },
    {
        id: 'aquaplaning-reaction',
        text: 'Co jest najwłaściwszą reakcją na zjawisko aquaplaningu?',
        options: [
            'Gwałtownie skręcić kierownicą w stronę pobocza',
            'Dodać gazu, aby szybciej przeciąć warstwę wody',
            'Utrzymać kierunek jazdy i łagodnie zmniejszać prędkość',
        ],
        correctAnswer: 'C',
        media: MEDIA.badWeatherRoad,
    },
    {
        id: 'tire-blowout',
        text: 'Jak najbezpieczniej zareagować w razie nagłego pęknięcia opony podczas jazdy?',
        options: [
            'Mocno chwycić kierownicę, utrzymać tor jazdy i stopniowo wytracać prędkość',
            'Natychmiast zaciągnąć hamulec postojowy',
            'Gwałtownie skręcić w kierunku pobocza',
        ],
        correctAnswer: 'A',
        media: MEDIA.tireCondition,
    },
    {
        id: 'oil-pressure-warning',
        text: 'Co powinieneś zrobić po zapaleniu się czerwonej kontrolki ciśnienia oleju w czasie jazdy?',
        options: [
            'Kontynuować jazdę do końca trasy',
            'Bezpiecznie zatrzymać pojazd i wyłączyć silnik',
            'Zwiększyć obroty silnika, aby podnieść ciśnienie oleju',
        ],
        correctAnswer: 'B',
        media: MEDIA.dashboardWarning,
    },
    {
        id: 'engine-overheat',
        text: 'Które zachowanie jest właściwe, gdy wskaźnik temperatury silnika pokazuje przegrzanie?',
        options: [
            'Zatrzymać się w bezpiecznym miejscu i nie kontynuować jazdy bez ustalenia przyczyny',
            'Jechać szybciej, aby zwiększyć przepływ powietrza przez chłodnicę',
            'Wyłączyć światła mijania i kontynuować jazdę',
        ],
        correctAnswer: 'A',
        media: MEDIA.dashboardWarning,
    },
    {
        id: 'child-seat-airbag',
        text: 'Jak należy postąpić, przewożąc dziecko tyłem do kierunku jazdy na przednim siedzeniu z aktywną poduszką powietrzną pasażera?',
        options: [
            'Można jechać bez zmian, jeżeli fotelik jest przypięty pasem',
            'Nie wolno tak przewozić dziecka przy aktywnej poduszce powietrznej',
            'Wystarczy odsunąć fotelik maksymalnie do tyłu',
        ],
        correctAnswer: 'B',
        media: MEDIA.childSeat,
    },
    {
        id: 'load-security',
        text: 'Jak należy przewozić bagaż w samochodzie osobowym?',
        options: [
            'Tak, aby nie ograniczał widoczności i nie przemieszczał się podczas jazdy',
            'Dowolnie, jeżeli mieści się w kabinie',
            'Wyłącznie na tylnym siedzeniu bez zabezpieczenia',
        ],
        correctAnswer: 'A',
    },
    {
        id: 'brake-failure',
        text: 'Co powinien zrobić kierujący, gdy podczas jazdy zauważy wyraźny spadek skuteczności hamulców?',
        options: [
            'Jechać dalej, unikając tylko stromych zjazdów',
            'Zwiększyć prędkość, aby szybciej dojechać do celu',
            'Bezpiecznie zatrzymać pojazd i nie kontynuować jazdy bez usunięcia usterki',
        ],
        correctAnswer: 'C',
    },
    {
        id: 'accident-scene-first',
        text: 'Jaka czynność jest szczególnie ważna po zatrzymaniu się przy miejscu wypadku, zanim zaczniesz pomagać poszkodowanym?',
        options: [
            'Zabezpieczenie miejsca zdarzenia przed kolejnym zagrożeniem',
            'Przestawienie wszystkich pojazdów bez względu na stan poszkodowanych',
            'Usunięcie śladów z jezdni, aby nie blokować ruchu',
        ],
        correctAnswer: 'A',
    },
    {
        id: 'trailer-sway',
        text: 'Co należy zrobić, gdy przyczepa zaczyna gwałtownie kołysać pojazdem?',
        options: [
            'Gwałtownie przyspieszyć, aby napiąć zestaw',
            'Zachować spokój, trzymać kierunek i stopniowo zmniejszać prędkość',
            'Natychmiast wykonać szybki skręt kierownicą',
        ],
        correctAnswer: 'B',
    },
    {
        id: 'night-rain-visibility',
        text: 'Które działanie poprawia widoczność podczas jazdy nocą w deszczu?',
        options: [
            'Utrzymywanie czystej szyby, sprawnych wycieraczek i prawidłowych świateł',
            'Jazda wyłącznie na światłach pozycyjnych',
            'Wyłączenie nawiewu, aby para szybciej zniknęła z szyb',
        ],
        correctAnswer: 'A',
        media: MEDIA.badWeatherRoad,
    },
    {
        id: 'roundabout-lane-choice',
        text: 'Co powinieneś uwzględnić, wybierając pas ruchu przed wjazdem na rondo z wyznaczonymi pasami?',
        options: [
            'Wyłącznie to, który pas jest aktualnie pusty',
            'Planowany kierunek jazdy oraz oznakowanie poziome i pionowe',
            'Tylko położenie najbliższego autobusu',
        ],
        correctAnswer: 'B',
        media: MEDIA.roundaboutLanes,
    },
    {
        id: 'pedestrian-night-clothing',
        text: 'Dlaczego po zmroku należy szczególnie uważnie obserwować pobocze poza obszarem zabudowanym?',
        options: [
            'Pieszy może być słabo widoczny, zwłaszcza bez elementów odblaskowych',
            'Piesi zawsze mają obowiązek iść środkiem jezdni',
            'Po zmroku nie obowiązują ograniczenia prędkości',
        ],
        correctAnswer: 'A',
    },
    {
        id: 'skid-front-wheel',
        text: 'Co zwykle pomaga odzyskać przyczepność przy poślizgu kół przednich w zakręcie?',
        options: [
            'Jeszcze mocniejsze skręcenie kierownicy',
            'Dodanie gazu do maksimum',
            'Zmniejszenie prędkości i ograniczenie gwałtownych ruchów kierownicą',
        ],
        correctAnswer: 'C',
        media: MEDIA.badWeatherRoad,
    },
];

const SPECIALIST_QUESTIONS_2_POINTS: SpecialistQuestionSource[] = [
    {
        id: 'downhill-engine-braking',
        text: 'Jak ograniczyć przegrzewanie hamulców podczas długiego zjazdu ze wzniesienia?',
        options: [
            'Jechać na luzie i hamować wyłącznie pedałem hamulca',
            'Wykorzystać hamowanie silnikiem i odpowiednio dobrany bieg',
            'Wyłączyć silnik na czas zjazdu',
        ],
        correctAnswer: 'B',
    },
    {
        id: 'tread-depth',
        text: 'Jaki stan ogumienia powinien skłonić kierującego do wymiany opony?',
        options: [
            'Widoczne uszkodzenia albo zbyt mała głębokość bieżnika',
            'Wyłącznie zabrudzenie boku opony',
            'Inny kolor wentyla niż w pozostałych kołach',
        ],
        correctAnswer: 'A',
        media: MEDIA.tireCondition,
    },
    {
        id: 'rear-fog-light',
        text: 'Kiedy można używać tylnego światła przeciwmgłowego?',
        options: [
            'Zawsze po zmroku w obszarze zabudowanym',
            'Gdy zmniejszona przejrzystość powietrza uzasadnia jego użycie zgodnie z przepisami',
            'Zawsze podczas jazdy w kolumnie pojazdów',
        ],
        correctAnswer: 'B',
        media: MEDIA.badWeatherRoad,
    },
    {
        id: 'abs-vibration',
        text: 'Co oznacza pulsowanie pedału hamulca podczas intensywnego hamowania samochodem z ABS?',
        options: [
            'Prawidłowe działanie układu ABS',
            'Konieczność natychmiastowego puszczenia hamulca',
            'Włączenie świateł awaryjnych przez system',
        ],
        correctAnswer: 'A',
    },
    {
        id: 'winter-distance',
        text: 'Jak powinieneś zmienić styl jazdy na śliskiej nawierzchni?',
        options: [
            'Zwiększyć odstęp i wykonywać manewry płynniej',
            'Zmniejszyć odstęp, aby łatwiej obserwować poprzedzający pojazd',
            'Hamować gwałtownie przed każdym zakrętem',
        ],
        correctAnswer: 'A',
        media: MEDIA.badWeatherRoad,
    },
    {
        id: 'parking-hill',
        text: 'Co warto zrobić, parkując samochód na pochyłości?',
        options: [
            'Zabezpieczyć pojazd przed stoczeniem, używając hamulca postojowego i odpowiedniego biegu',
            'Pozostawić skrzynię biegów wyłącznie w położeniu neutralnym',
            'Otworzyć drzwi kierowcy, aby pojazd był lepiej widoczny',
        ],
        correctAnswer: 'A',
    },
    {
        id: 'air-conditioning-fogging',
        text: 'Które działanie pomaga szybko ograniczyć parowanie szyb w samochodzie?',
        options: [
            'Skierowanie nawiewu na szyby i użycie osuszania powietrza, jeżeli pojazd je posiada',
            'Wyłączenie całej wentylacji',
            'Otwarcie schowka pasażera',
        ],
        correctAnswer: 'A',
    },
    {
        id: 'battery-warning',
        text: 'Co może oznaczać zapalenie się kontrolki ładowania akumulatora podczas jazdy?',
        options: [
            'Usterkę układu ładowania wymagającą kontroli',
            'Informację o pełnym naładowaniu akumulatora',
            'Automatyczne włączenie trybu sportowego',
        ],
        correctAnswer: 'A',
        media: MEDIA.dashboardWarning,
    },
    {
        id: 'loaded-car-braking',
        text: 'Jak załadowany samochód wpływa na hamowanie?',
        options: [
            'Może wydłużyć drogę hamowania i zmienić zachowanie pojazdu',
            'Zawsze skraca drogę hamowania',
            'Nie ma żadnego wpływu na prowadzenie pojazdu',
        ],
        correctAnswer: 'A',
    },
    {
        id: 'parking-sensors',
        text: 'Jak należy traktować czujniki parkowania i kamerę cofania?',
        options: [
            'Jako pomoc, która nie zwalnia z obserwacji otoczenia',
            'Jako pełne zastępstwo lusterek i obserwacji przez szyby',
            'Jako urządzenia służące wyłącznie do jazdy na autostradzie',
        ],
        correctAnswer: 'A',
    },
];

const SPECIALIST_QUESTIONS_1_POINT: SpecialistQuestionSource[] = [
    {
        id: 'tire-pressure-cold',
        text: 'Kiedy najlepiej sprawdzać ciśnienie w oponach?',
        options: [
            'Po długiej szybkiej jeździe',
            'Przy zimnych oponach, zgodnie z zaleceniami producenta',
            'Wyłącznie po zatankowaniu pojazdu',
        ],
        correctAnswer: 'B',
        media: MEDIA.tireCondition,
    },
    {
        id: 'eco-gear',
        text: 'Który styl jazdy zwykle sprzyja mniejszemu zużyciu paliwa?',
        options: [
            'Częste gwałtowne przyspieszanie i hamowanie',
            'Płynne przyspieszanie oraz przewidywanie sytuacji na drodze',
            'Jazda wyłącznie na niskich biegach przy wysokich obrotach',
        ],
        correctAnswer: 'B',
    },
    {
        id: 'washer-fluid',
        text: 'Dlaczego należy dbać o odpowiedni poziom płynu do spryskiwaczy?',
        options: [
            'Pomaga utrzymać dobrą widoczność przez szybę',
            'Zwiększa moc silnika',
            'Zastępuje płyn hamulcowy w awaryjnej sytuacji',
        ],
        correctAnswer: 'A',
    },
    {
        id: 'mirror-blind-spot',
        text: 'Co oprócz spojrzenia w lusterka pomaga ograniczyć ryzyko przy zmianie pasa?',
        options: [
            'Sprawdzenie martwego pola i obserwacja sytuacji obok pojazdu',
            'Zamknięcie szyb bocznych',
            'Włączenie ogrzewania tylnej szyby',
        ],
        correctAnswer: 'A',
        media: MEDIA.laneChangeVideo,
    },
    {
        id: 'fatigue-breaks',
        text: 'Co pomaga ograniczyć zmęczenie podczas dłuższej jazdy?',
        options: [
            'Regularne przerwy i odpoczynek',
            'Jazda bez zatrzymywania aż do celu',
            'Zwiększanie prędkości, aby szybciej zakończyć podróż',
        ],
        correctAnswer: 'A',
    },
    {
        id: 'clean-plates',
        text: 'Dlaczego warto utrzymywać tablice rejestracyjne i światła w czystości?',
        options: [
            'Dla czytelności oznaczeń pojazdu i lepszej widoczności świateł',
            'Wyłącznie ze względów estetycznych',
            'Aby zmniejszyć ciśnienie w oponach',
        ],
        correctAnswer: 'A',
    },
];

const QUESTION_BANK: MockExamQuestion[] = [
    ...createBasicQuestions(3, BASIC_QUESTIONS_3_POINTS),
    ...createBasicQuestions(2, BASIC_QUESTIONS_2_POINTS),
    ...createBasicQuestions(1, BASIC_QUESTIONS_1_POINT),
    ...createSpecialistQuestions(3, SPECIALIST_QUESTIONS_3_POINTS),
    ...createSpecialistQuestions(2, SPECIALIST_QUESTIONS_2_POINTS),
    ...createSpecialistQuestions(1, SPECIALIST_QUESTIONS_1_POINT),
];

function shuffle<T>(items: readonly T[]): T[] {
    const copy = [...items];

    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        // eslint-disable-next-line security/detect-object-injection
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }

    return copy;
}

function pickQuestions(
    scope: MockExamScope,
    points: MockExamQuestionPoints,
    count: number,
) {
    const matchingQuestions = QUESTION_BANK.filter(
        (question) => question.scope === scope && question.points === points,
    );

    if (matchingQuestions.length < count) {
        throw new Error(
            `Not enough mock exam questions for ${scope} questions worth ${points} points.`,
        );
    }

    return shuffle(matchingQuestions).slice(0, count);
}

export function pickMockExamQuestions() {
    const selectedQuestions = MOCK_EXAM_BLUEPRINT.flatMap((entry) =>
        pickQuestions(entry.scope, entry.points, entry.count),
    );

    const basicQuestions = selectedQuestions.filter(
        (question) => question.scope === 'basic',
    );
    const specialistQuestions = selectedQuestions.filter(
        (question) => question.scope === 'specialist',
    );

    return [...shuffle(basicQuestions), ...shuffle(specialistQuestions)];
}
