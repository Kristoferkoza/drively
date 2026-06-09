import { theoryTopics, type TheoryTopic } from './data';

const currencyFormatter = new Intl.NumberFormat('pl-PL', {
    style: 'currency',
    currency: 'PLN',
    maximumFractionDigits: 0,
});

interface TheoryStudyPlanStep {
    id: string;
    title: string;
    description: string;
    tasks: string[];
}

interface BuildTheoryStudyPlanParams {
    days: number;
    dailyMinutes: number;
    selectedTopics: TheoryTopic[];
}

const parseAmount = (value: string) => {
    const parsed = Number(value.replace(',', '.'));

    if (Number.isNaN(parsed) || parsed < 0) return 0;

    return Math.round(parsed);
};

const formatCurrency = (value: number) => currencyFormatter.format(value);

const getReadinessSummary = (score: number) => {
    if (score >= 80) {
        return {
            label: 'Wysoka gotowość',
            description:
                'Wynik wygląda dobrze. Warto utrzymać rytm, zrobić jedną spokojną symulację i nie dokładać chaotycznie nowych tematów.',
            variant: 'success' as const,
        };
    }

    if (score >= 55) {
        return {
            label: 'Średnia gotowość',
            description:
                'Masz solidną bazę, ale przed terminem wybierz dwa największe ryzyka i przećwicz je z instruktorem.',
            variant: 'warning' as const,
        };
    }

    return {
        label: 'Niska gotowość',
        description:
            'Lepiej zaplanować dodatkową jazdę, uporządkować teorię i przełożyć nacisk z terminu egzaminu na konkretne braki.',
        variant: 'destructive' as const,
    };
};

const buildTheoryStudyPlan = ({
    days,
    dailyMinutes,
    selectedTopics,
}: BuildTheoryStudyPlanParams): TheoryStudyPlanStep[] => {
    const normalizedDays = Math.max(1, days);
    const normalizedMinutes = Math.max(10, dailyMinutes);
    const topics =
        selectedTopics.length > 0 ? selectedTopics : theoryTopics.slice(0, 2);
    const isCompressedPlan = normalizedDays < topics.length + 2;
    const dayWindow = Math.max(
        1,
        Math.floor(normalizedDays / (topics.length + 2)),
    );

    return [
        {
            id: 'diagnosis',
            title: isCompressedPlan
                ? 'Blok 1: diagnoza błędów'
                : `Dni 1-${Math.max(1, dayWindow)}: diagnoza błędów`,
            description:
                'Zacznij od krótkiego testu próbnego i zapisz tematy, w których odpowiedzi zmieniasz albo zgadujesz.',
            tasks: [
                `Zrób jedną sesję testową po ${normalizedMinutes} minut bez sprawdzania odpowiedzi w trakcie.`,
                'Wypisz trzy typy pytań, które powtarzają się w błędach.',
                'Nie ucz się całej bazy naraz - wybierz priorytety na kolejne bloki.',
            ],
        },
        ...topics.map((topic, index) => {
            const startDay = dayWindow * (index + 1) + 1;
            const endDay = Math.min(normalizedDays, startDay + dayWindow - 1);

            return {
                id: topic.id,
                title: isCompressedPlan
                    ? `Blok ${index + 2}: ${topic.label}`
                    : `Dni ${startDay}-${Math.max(startDay, endDay)}: ${topic.label}`,
                description: topic.description,
                tasks: topic.tasks,
            };
        }),
        {
            id: 'mock-exam',
            title: isCompressedPlan
                ? 'Ostatni blok: egzamin próbny i lekka powtórka'
                : 'Końcówka planu: egzamin próbny i lekka powtórka',
            description:
                'Ostatni etap ma potwierdzić gotowość, a nie uruchamiać chaotyczne nadrabianie wszystkiego naraz.',
            tasks: [
                'Zrób pełny egzamin próbny w warunkach podobnych do państwowego.',
                'Wróć tylko do błędów z wybranych tematów, nie do całej bazy pytań.',
                'Dzień przed egzaminem zostaw krótszą powtórkę i przygotuj dokument tożsamości.',
            ],
        },
    ];
};

export {
    buildTheoryStudyPlan,
    formatCurrency,
    getReadinessSummary,
    parseAmount,
    type TheoryStudyPlanStep,
};
