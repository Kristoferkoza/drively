import { safeGet } from '@/utils/safe-get';

import { formatClock } from '../egzamin-probny/lib/utils';
import type { InProgressExam } from './theory-summary';

// Every control that starts a mock exam reads the backend's canCreateExamSession through this.
export const getExamStartLabel = (canCreateExamSession: boolean) =>
    canCreateExamSession ? 'Rozpocznij egzamin' : 'Limit na dziś wykorzystany';

export const getExamResumeLabel = ({
    currentIndex,
    totalQuestions,
    remainingSeconds,
}: InProgressExam) =>
    `Wznów egzamin (pytanie ${currentIndex + 1} z ${totalQuestions}, zostało ${formatClock(remainingSeconds)})`;

// The attempt travels in the address, so a resume works on a device that never
// stored it, and starting a second attempt is never the fallback.
const SESSION_SEARCH_PARAM = 'podejscie';

export const withResumedExamSession = (href: string, sessionId: string) => {
    const [path, query = ''] = href.split('?');
    const params = new URLSearchParams(query);
    params.set(SESSION_SEARCH_PARAM, sessionId);
    return `${path}?${params.toString()}`;
};

export const getRequestedExamSessionId = (
    searchParams: Record<string, string | string[] | undefined>,
): string | null => {
    const value = safeGet(searchParams, SESSION_SEARCH_PARAM);
    return typeof value === 'string' && value ? value : null;
};
