import { safeGet } from '@/utils/safe-get';

// The exam page creates the session with the mode the address carries, so the
// choice made beside the start button is the one the server receives.
const SEARCH_PARAM = 'tryb';
const SEARCH_VALUE = 'przyspieszony';

export const withAcceleratedExam = (href: string, accelerated: boolean) => {
    if (!accelerated) {
        return href;
    }

    const [path, query = ''] = href.split('?');
    const params = new URLSearchParams(query);
    params.set(SEARCH_PARAM, SEARCH_VALUE);
    return `${path}?${params.toString()}`;
};

export const isAcceleratedExamRequested = (
    searchParams: Record<string, string | string[] | undefined>,
) => safeGet(searchParams, SEARCH_PARAM) === SEARCH_VALUE;

export const getAcceleratedExamExplanation = (
    canUseAcceleratedExam: boolean,
    unavailableHint: string,
): string[] => [
    'Odpowiedź zaznaczysz od razu, bez osobnej fazy czytania pytania. Czas na pytanie jest ten sam, a wynik liczy się tak samo.',
    'Taki egzamin nie odwzorowuje jednak fazy czytania z prawdziwego egzaminu.',
    ...(canUseAcceleratedExam ? [] : [`${unavailableHint}.`]),
];

// An unfinished attempt resumes in the mode it began with, so a switch flipped since
// then applies only to the next one; saying so beats a reading phase nobody expected.
export const getResumedExamModeNotice = (
    requestedAccelerated: boolean,
    sessionAccelerated: boolean,
): string | null =>
    requestedAccelerated === sessionAccelerated
        ? null
        : `Wznowiono niedokończony egzamin w trybie ${sessionAccelerated ? 'przyspieszonym' : 'zwykłym'}. Tryb ustala się przy rozpoczęciu, więc zmiana zadziała w następnym podejściu.`;
