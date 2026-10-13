import { type LessonListFilter } from './listApi';

export type LessonFilterKey =
    'settlement' | 'upcoming' | 'completed' | 'closed';

export type LessonFilterOption = {
    key: LessonFilterKey;
    label: string;
    query: LessonListFilter;
    emptyTitle: string;
    emptyDescription: string;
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
    },
    {
        key: 'upcoming',
        label: 'Nadchodzące',
        query: { status: ['SCHEDULED', 'PROPOSED'], scope: 'upcoming' },
        emptyTitle: 'Brak zaplanowanych jazd',
        emptyDescription: 'Nie masz przed sobą żadnej umówionej jazdy.',
    },
    {
        key: 'completed',
        label: 'Zakończone',
        query: { status: ['COMPLETED'] },
        emptyTitle: 'Brak zakończonych jazd',
        emptyDescription: 'Żadna jazda nie została jeszcze zamknięta.',
    },
    {
        key: 'closed',
        label: 'Zamknięte inaczej',
        query: { status: ['CANCELLED', 'NO_SHOW', 'EXPIRED'] },
        emptyTitle: 'Brak takich jazd',
        emptyDescription:
            'Żadna jazda nie została odwołana ani zamknięta nieobecnością.',
    },
];

export function getLessonFilter(key: LessonFilterKey): LessonFilterOption {
    // The default is the reason the screen exists, not the first alphabetically.
    return (
        LESSON_FILTERS.find((option) => option.key === key) ?? LESSON_FILTERS[0]
    );
}
