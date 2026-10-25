import { type LessonListFilter } from './listApi';

export type LessonFilterKey =
    'settlement' | 'upcoming' | 'completed' | 'closed';

export type LessonFilterOption = {
    key: LessonFilterKey;
    label: string;
    query: LessonListFilter;
    emptyTitle: string;
    emptyDescription: string;
    /** Follows "Pokazano 50 z N." once the list is cut off, so it names the order. */
    truncatedHint: string;
};

// The settlement filter comes first and is the reason the screen exists: a lesson
// that happened but is still scheduled is unfinished work. The backend owns that
// rule, so the query names the queue rather than rebuilding it from a status.
export const LESSON_FILTERS: [LessonFilterOption, ...LessonFilterOption[]] = [
    {
        key: 'settlement',
        label: 'Do potwierdzenia',
        query: { scope: 'settlement' },
        emptyTitle: 'Nic do potwierdzenia',
        emptyDescription:
            'Każda odbyta jazda jest zamknięta. Nowe pojawią się tu po terminie.',
        truncatedHint: 'Potwierdź najstarsze, żeby zobaczyć resztę.',
    },
    {
        key: 'upcoming',
        label: 'Nadchodzące',
        query: { status: ['SCHEDULED', 'PROPOSED'], scope: 'upcoming' },
        emptyTitle: 'Brak zaplanowanych jazd',
        emptyDescription: 'Nie masz przed sobą żadnej umówionej jazdy.',
        truncatedHint: 'Najbliższe są na górze.',
    },
    {
        key: 'completed',
        label: 'Zakończone',
        // `past` only reorders these statuses: the backend counts every one of
        // them as history and puts the newest first, where the list defaults to oldest.
        query: { status: ['COMPLETED'], scope: 'past' },
        emptyTitle: 'Brak zakończonych jazd',
        emptyDescription: 'Żadna jazda nie została jeszcze zamknięta.',
        truncatedHint: 'Najnowsze są na górze.',
    },
    {
        key: 'closed',
        label: 'Zamknięte inaczej',
        query: { status: ['CANCELLED', 'NO_SHOW', 'EXPIRED'], scope: 'past' },
        emptyTitle: 'Brak takich jazd',
        emptyDescription:
            'Żadna jazda nie została odwołana ani zamknięta nieobecnością.',
        truncatedHint: 'Najnowsze są na górze.',
    },
];

export function getLessonFilter(key: LessonFilterKey): LessonFilterOption {
    // The default is the reason the screen exists, not the first alphabetically.
    return (
        LESSON_FILTERS.find((option) => option.key === key) ?? LESSON_FILTERS[0]
    );
}
