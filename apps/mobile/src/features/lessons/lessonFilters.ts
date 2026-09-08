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

// "Do rozliczenia" comes first and is the reason the screen exists: a lesson
// that already happened but is still marked as scheduled is unfinished work.
// The backend answers it with `status=SCHEDULED&scope=past`, the same pair the
// panel's settlements tab uses, so the two cannot drift apart. The last filter
// groups the three ways a lesson did not happen, none worth a tab of its own.
export const LESSON_FILTERS: LessonFilterOption[] = [
    {
        key: 'settlement',
        label: 'Do rozliczenia',
        query: { status: ['SCHEDULED'], scope: 'past' },
        emptyTitle: 'Nic do rozliczenia',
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
