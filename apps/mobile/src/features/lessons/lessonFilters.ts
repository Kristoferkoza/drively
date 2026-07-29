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

/**
 * The four questions an instructor asks their lesson list, in the order they
 * matter.
 *
 * "Do rozliczenia" comes first and is the reason the screen exists: a lesson
 * that already happened but is still marked as scheduled is unfinished work,
 * and nothing else on the phone says so. The backend answers it with
 * `status=SCHEDULED&scope=past` - the same pair the panel's settlements tab
 * uses, so the two cannot drift into different definitions of "outstanding".
 *
 * "Zamknięte inaczej" groups cancellations, no-shows and expired proposals:
 * three ways a lesson did not happen, none of which is a result worth its own
 * tab, but all of which the instructor occasionally has to look up.
 */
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
