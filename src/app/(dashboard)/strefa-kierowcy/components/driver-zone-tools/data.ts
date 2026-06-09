interface CostInput {
    id: string;
    label: string;
    value: number;
}

interface ChecklistItem {
    id: string;
    label: string;
    description: string;
}

interface ReadinessInput {
    id: string;
    label: string;
    value: number;
    suffix: string;
    max: number;
}

interface PracticeTopic {
    id: string;
    label: string;
    plan: string[];
    questions: string[];
}

interface TheoryTopic {
    id: string;
    label: string;
    description: string;
    tasks: string[];
}

const courseCostDefaults: CostInput[] = [
    { id: 'course', label: 'Kurs podstawowy', value: 3600 },
    { id: 'medical', label: 'Badanie lekarskie', value: 200 },
    { id: 'photo', label: 'Zdjęcie do dokumentu', value: 50 },
    { id: 'theoryExam', label: 'Egzamin teoretyczny', value: 50 },
    { id: 'practicalExam', label: 'Egzamin praktyczny', value: 200 },
    { id: 'document', label: 'Wydanie prawa jazdy', value: 100 },
];

const retakeCostDefaults: CostInput[] = [
    { id: 'retakeExam', label: 'Ponowny egzamin praktyczny', value: 200 },
    { id: 'extraLessons', label: 'Jazdy dodatkowe', value: 360 },
    { id: 'transport', label: 'Dojazd / dzień wolny / rezerwa', value: 80 },
];

const checklistItems: ChecklistItem[] = [
    {
        id: 'pkk',
        label: 'PKK i dokumenty startowe',
        description:
            'Profil kandydata, zdjęcie, badanie i dane do szkoły jazdy.',
    },
    {
        id: 'theory',
        label: 'Teoria i testy',
        description:
            'Plan powtórek, znaki, pierwszeństwo i błędy z próbnych testów.',
    },
    {
        id: 'drives',
        label: 'Jazdy praktyczne',
        description:
            'Manewry, miasto, ronda, parkowanie i jazda w trudniejszych warunkach.',
    },
    {
        id: 'examDay',
        label: 'Dzień egzaminu',
        description:
            'Dokument tożsamości, okulary, dojazd, zapas czasu i spokojna rutyna.',
    },
    {
        id: 'afterExam',
        label: 'Po wyniku egzaminu',
        description:
            'Analiza błędów albo formalności po zdaniu i plan pierwszych jazd.',
    },
];

const readinessDefaults: ReadinessInput[] = [
    {
        id: 'hours',
        label: 'Zrealizowane godziny jazd',
        value: 24,
        suffix: 'h',
        max: 30,
    },
    {
        id: 'maneuvers',
        label: 'Pewność manewrów',
        value: 7,
        suffix: '/10',
        max: 10,
    },
    { id: 'city', label: 'Jazda po mieście', value: 7, suffix: '/10', max: 10 },
    { id: 'theory', label: 'Teoria i znaki', value: 8, suffix: '/10', max: 10 },
    {
        id: 'stress',
        label: 'Opanowanie stresu',
        value: 6,
        suffix: '/10',
        max: 10,
    },
];

const practiceTopics: PracticeTopic[] = [
    {
        id: 'parking',
        label: 'Parkowanie',
        plan: [
            '10 minut: powtórka punktów obserwacyjnych i ustawienia auta.',
            '25 minut: parkowanie równoległe i prostopadłe z korektą po każdym błędzie.',
            '10 minut: omówienie, który moment manewru wymaga największej kontroli.',
        ],
        questions: [
            'Po czym mam poznać, że zaczynam skręt za wcześnie albo za późno?',
            'Które punkty obserwacyjne są dla mnie najważniejsze w tym manewrze?',
            'Jak bezpiecznie przerwać manewr, jeśli widzę, że tor jazdy jest zły?',
        ],
    },
    {
        id: 'roundabouts',
        label: 'Ronda i skrzyżowania',
        plan: [
            '15 minut: analiza znaków, pasów i decyzji przed wjazdem.',
            '25 minut: przejazd przez różne typy rond i skrzyżowań w mieście.',
            '10 minut: zapisanie dwóch zasad, które mają działać na egzaminie.',
        ],
        questions: [
            'Kiedy mam zdecydować o pasie ruchu, zanim wjadę na skrzyżowanie?',
            'Jak odróżnić błąd sygnalizacji od błędu wyboru pasa?',
            'Które skrzyżowania w mieście egzaminacyjnym warto powtórzyć?',
        ],
    },
    {
        id: 'observation',
        label: 'Obserwacja i martwe pole',
        plan: [
            '10 minut: przypomnienie sekwencji lusterko, kierunkowskaz, martwe pole.',
            '25 minut: zmiana pasa, omijanie i włączanie się do ruchu.',
            '10 minut: omówienie momentów, w których obserwacja była spóźniona.',
        ],
        questions: [
            'W których sytuacjach najczęściej patrzę za późno?',
            'Jak mam trenować martwe pole bez mechanicznego odwracania głowy?',
            'Co egzaminator najłatwiej uzna za brak obserwacji?',
        ],
    },
    {
        id: 'stress',
        label: 'Stres egzaminacyjny',
        plan: [
            '10 minut: ustalenie rutyny startowej i kolejności kontroli auta.',
            '25 minut: symulacja egzaminu bez podpowiedzi instruktora.',
            '10 minut: spokojna analiza błędów bez dokładania nowych tematów.',
        ],
        questions: [
            'Które błędy wynikają z braku umiejętności, a które ze stresu?',
            'Co powinienem zrobić po pierwszym drobnym błędzie na egzaminie?',
            'Jaką krótką rutynę mogę powtarzać przed ruszeniem?',
        ],
    },
];

const theoryTopics: TheoryTopic[] = [
    {
        id: 'priority',
        label: 'Pierwszeństwo i skrzyżowania',
        description:
            'Reguły kolejności przejazdu, sygnały i znaki przy skrzyżowaniach.',
        tasks: [
            'Rozwiąż serię pytań tylko z pierwszeństwa i zapisz trzy pomyłki.',
            'Narysuj dwa skrzyżowania, w których najczęściej zmieniasz odpowiedź.',
            'Powtórz znaki regulujące pierwszeństwo bez podpowiedzi z aplikacji.',
        ],
    },
    {
        id: 'signs',
        label: 'Znaki i sygnały drogowe',
        description: 'Znaki zakazu, nakazu, ostrzegawcze i sygnały świetlne.',
        tasks: [
            'Zrób krótką powtórkę znaków, które mylisz przez podobny kształt lub kolor.',
            'Ułóż własną listę pięciu znaków, które wymagają doprecyzowania z instruktorem.',
            'Rozwiąż serię pytań z samych znaków i wróć do błędnych odpowiedzi następnego dnia.',
        ],
    },
    {
        id: 'speed',
        label: 'Prędkość i sytuacje szczególne',
        description:
            'Limity, warunki jazdy, piesi, przejazdy kolejowe i strefy zamieszkania.',
        tasks: [
            'Wypisz limity prędkości, które zależą od miejsca i typu drogi.',
            'Przerób pytania o pieszych, przejazdy kolejowe i strefę zamieszkania.',
            'Zaznacz sytuacje, w których bezpieczna odpowiedź nie oznacza automatycznie najniższej prędkości.',
        ],
    },
    {
        id: 'technical',
        label: 'Pojazd, światła i wyposażenie',
        description:
            'Kontrolki, światła, obowiązkowe wyposażenie i podstawowe czynności kierowcy.',
        tasks: [
            'Powtórz kontrolki i światła, które mogą pojawić się w pytaniach podstawowych.',
            'Sprawdź różnicę między usterką wymagającą zatrzymania a informacją ostrzegawczą.',
            'Połącz pytania techniczne z praktyczną kontrolą auta przed jazdą.',
        ],
    },
    {
        id: 'firstAid',
        label: 'Pierwsza pomoc i bezpieczeństwo',
        description:
            'Postępowanie po wypadku, zabezpieczenie miejsca i podstawowe zasady pomocy.',
        tasks: [
            'Powtórz kolejność działań po zauważeniu wypadku.',
            'Rozwiąż pytania o zabezpieczenie miejsca i wezwanie pomocy.',
            'Sprawdź, które odpowiedzi brzmią intuicyjnie, ale są niezgodne z procedurą.',
        ],
    },
];

export {
    checklistItems,
    courseCostDefaults,
    practiceTopics,
    readinessDefaults,
    retakeCostDefaults,
    theoryTopics,
    type ChecklistItem,
    type CostInput,
    type PracticeTopic,
    type ReadinessInput,
    type TheoryTopic,
};
