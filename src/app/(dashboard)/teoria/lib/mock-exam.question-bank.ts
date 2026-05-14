import type {
    MockExamMedia,
    MockExamQuestion,
    MockExamQuestionOption,
    MockExamScope,
} from './mock-exam.types';

type MockExamQuestionPoints = 1 | 2 | 3;

const YES_NO_OPTIONS: MockExamQuestionOption[] = [
    { key: 'TAK', label: 'Tak' },
    { key: 'NIE', label: 'Nie' },
];

const intersectionVideoMedia: MockExamMedia = {
    type: 'video',
    mimeType: 'video/mp4',
    title: 'Sytuacja na skrzyżowaniu',
    description:
        'Placeholder pod nagranie pokazujące zachowanie kierujących przed skrzyżowaniem.',
    alt: 'Nagranie przedstawiające sytuację drogową na skrzyżowaniu.',
};

const driverPerspectiveImageMedia: MockExamMedia = {
    type: 'image',
    title: 'Widok z perspektywy kierowcy',
    description:
        'Placeholder pod zdjęcie, które można później zastąpić właściwym materiałem egzaminacyjnym.',
    alt: 'Zdjęcie przedstawiające widok z perspektywy kierowcy.',
};

const cityManeuverVideoMedia: MockExamMedia = {
    type: 'video',
    mimeType: 'video/mp4',
    title: 'Manewr w ruchu miejskim',
    description:
        'Placeholder pod krótkie nagranie z manewrem wymagającym oceny sytuacji.',
    alt: 'Nagranie przedstawiające manewr w ruchu miejskim.',
};

const roadConditionsImageMedia: MockExamMedia = {
    type: 'image',
    title: 'Warunki na drodze',
    description:
        'Placeholder pod zdjęcie pokazujące oznakowanie, pogodę lub geometrię drogi.',
    alt: 'Zdjęcie przedstawiające warunki na drodze.',
};

function getMockMediaDescriptor(mediaIndex: number): MockExamMedia {
    switch (mediaIndex) {
        case 0:
            return intersectionVideoMedia;
        case 1:
            return driverPerspectiveImageMedia;
        case 2:
            return cityManeuverVideoMedia;
        default:
            return roadConditionsImageMedia;
    }
}

function getMockMedia(index: number, scope: MockExamScope): MockExamMedia {
    const offset = scope === 'basic' ? 0 : 1;
    const mediaIndex = (index + offset) % 4;

    return {
        ...getMockMediaDescriptor(mediaIndex),
    };
}

const basicTemplates: Array<{
    text: string;
    correctAnswer: 'TAK' | 'NIE';
}> = [
    {
        text: 'Czy przed zmianą pasa ruchu należy upewnić się, że manewr nie spowoduje zagrożenia?',
        correctAnswer: 'TAK',
    },
    {
        text: 'Czy wolno wjechać na skrzyżowanie, jeśli po drugiej stronie nie ma miejsca do kontynuowania jazdy?',
        correctAnswer: 'NIE',
    },
    {
        text: 'Czy zbliżając się do przejścia dla pieszych należy zachować szczególną ostrożność?',
        correctAnswer: 'TAK',
    },
    {
        text: 'Czy możesz korzystać z telefonu trzymanego w dłoni podczas jazdy?',
        correctAnswer: 'NIE',
    },
    {
        text: 'Czy kierujący ma obowiązek obserwować znaki pionowe i poziome podczas jazdy?',
        correctAnswer: 'TAK',
    },
    {
        text: 'Czy wolno wyprzedzać bez upewnienia się, że masz dostateczną widoczność i miejsce?',
        correctAnswer: 'NIE',
    },
    {
        text: 'Czy kierowca powinien dostosować prędkość do warunków atmosferycznych i natężenia ruchu?',
        correctAnswer: 'TAK',
    },
    {
        text: 'Czy można ignorować światło żółte, jeśli kierujący się spieszy?',
        correctAnswer: 'NIE',
    },
    {
        text: 'Czy przed ruszeniem należy upewnić się, że drzwi pojazdu są zamknięte?',
        correctAnswer: 'TAK',
    },
    {
        text: 'Czy można zatrzymać pojazd na przejeździe kolejowym?',
        correctAnswer: 'NIE',
    },
];

const specialistTemplates: Array<{
    text: string;
    options: [string, string, string];
    correctAnswer: 'A' | 'B' | 'C';
}> = [
    {
        text: 'Która czynność najlepiej zmniejsza ryzyko poślizgu na mokrej nawierzchni?',
        options: [
            'Gwałtowne hamowanie przed zakrętem',
            'Płynne operowanie gazem i kierownicą',
            'Jazda ze stale wciśniętym sprzęgłem',
        ],
        correctAnswer: 'B',
    },
    {
        text: 'Który wskaźnik na desce rozdzielczej powinien skłonić Cię do natychmiastowego zatrzymania pojazdu?',
        options: [
            'Kontrolka ciśnienia oleju',
            'Wskaźnik temperatury zewnętrznej',
            'Kontrolka świateł pozycyjnych',
        ],
        correctAnswer: 'A',
    },
    {
        text: 'Jak należy przewozić dziecko wymagające fotelika bezpieczeństwa?',
        options: [
            'Na kolanach pasażera',
            'W odpowiednio dobranym foteliku lub urządzeniu przytrzymującym',
            'Wyłącznie na tylnym siedzeniu bez pasów',
        ],
        correctAnswer: 'B',
    },
    {
        text: 'Co jest najwłaściwszą reakcją na zjawisko aquaplaningu?',
        options: [
            'Wykonać gwałtowny skręt kierownicą',
            'Dodać gazu, aby odzyskać sterowność',
            'Utrzymać kierunek i łagodnie zmniejszać prędkość',
        ],
        correctAnswer: 'C',
    },
    {
        text: 'Które działanie poprawia widoczność podczas jazdy nocą w deszczu?',
        options: [
            'Utrzymywanie czystej szyby i sprawnych wycieraczek',
            'Wyłączanie nawiewu, aby oszczędzać paliwo',
            'Jazda wyłącznie na światłach pozycyjnych',
        ],
        correctAnswer: 'A',
    },
    {
        text: 'Jak najbezpieczniej przygotować się do hamowania awaryjnego?',
        options: [
            'Trzymać nogę stale na sprzęgle',
            'Zachować odpowiedni odstęp od poprzedzającego pojazdu',
            'Jechac możliwie blisko poprzedzającego auta',
        ],
        correctAnswer: 'B',
    },
    {
        text: 'Co należy zrobić, gdy samochód zaczyna ściągać na jedną stronę podczas hamowania?',
        options: [
            'Sprawdzić stan układu hamulcowego w serwisie',
            'Zwiększyć ciśnienie w klimatyzacji',
            'Wyłączyć radio i kontynuować jazdę',
        ],
        correctAnswer: 'A',
    },
    {
        text: 'Jakie działanie najbardziej ogranicza zmęczenie podczas dłuższej jazdy?',
        options: [
            'Regularne przerwy i przewietrzanie kabiny',
            'Głośna muzyka i przyspieszanie',
            'Jazda bez żadnych postojów aż do celu',
        ],
        correctAnswer: 'A',
    },
];

function shuffle<T>(items: T[]): T[] {
    const copy = [...items];

    for (let i = copy.length - 1; i > 0; i -= 1) {
        const j = Math.floor(Math.random() * (i + 1));
        // eslint-disable-next-line security/detect-object-injection
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }

    return copy;
}

function createBasicQuestion(
    index: number,
    points: MockExamQuestionPoints,
): MockExamQuestion {
    const template = basicTemplates[index % basicTemplates.length];

    return {
        id: `basic-${points}-${index + 1}`,
        scope: 'basic',
        points,
        text: template.text,
        options: YES_NO_OPTIONS,
        correctAnswer: template.correctAnswer,
        media: index % 3 !== 1 ? getMockMedia(index, 'basic') : undefined,
    };
}

function createSpecialistQuestion(
    index: number,
    points: MockExamQuestionPoints,
): MockExamQuestion {
    const template = specialistTemplates[index % specialistTemplates.length];

    return {
        id: `specialist-${points}-${index + 1}`,
        scope: 'specialist',
        points,
        text: template.text,
        options: [
            { key: 'A', label: template.options[0] },
            { key: 'B', label: template.options[1] },
            { key: 'C', label: template.options[2] },
        ],
        correctAnswer: template.correctAnswer,
        media: index % 4 !== 0 ? getMockMedia(index, 'specialist') : undefined,
    };
}

const QUESTION_BANK: MockExamQuestion[] = [
    ...Array.from({ length: 14 }, (_, index) => createBasicQuestion(index, 3)),
    ...Array.from({ length: 10 }, (_, index) => createBasicQuestion(index, 2)),
    ...Array.from({ length: 8 }, (_, index) => createBasicQuestion(index, 1)),
    ...Array.from({ length: 8 }, (_, index) =>
        createSpecialistQuestion(index, 3),
    ),
    ...Array.from({ length: 6 }, (_, index) =>
        createSpecialistQuestion(index, 2),
    ),
    ...Array.from({ length: 4 }, (_, index) =>
        createSpecialistQuestion(index, 1),
    ),
];

function pickQuestions(
    scope: 'basic' | 'specialist',
    points: MockExamQuestionPoints,
    count: number,
) {
    return shuffle(
        QUESTION_BANK.filter(
            (question) =>
                question.scope === scope && question.points === points,
        ),
    ).slice(0, count);
}

export function pickMockExamQuestions() {
    return [
        ...pickQuestions('basic', 3, 10),
        ...pickQuestions('basic', 2, 6),
        ...pickQuestions('basic', 1, 4),
        ...pickQuestions('specialist', 3, 6),
        ...pickQuestions('specialist', 2, 4),
        ...pickQuestions('specialist', 1, 2),
    ];
}
