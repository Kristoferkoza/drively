import { formatDuration } from '@/lib/date';
import { theoryRoutes } from '@/lib/routes';

import { type InProgressExam } from './api';

// Word for word the web's getExamResumeLabel; the time is the server's snapshot at read time.
export const examResumeLabel = ({
    currentIndex,
    totalQuestions,
    remainingSeconds,
}: InProgressExam) =>
    `Wznów egzamin (pytanie ${currentIndex + 1} z ${totalQuestions}, zostało ${formatDuration(remainingSeconds)})`;

// The attempt travels in the address, as on the web, so a phone that never
// stored it resumes the same question instead of starting a second attempt.
export const examResumeHref = (
    licenseCategory: string,
    { sessionId }: InProgressExam,
) =>
    `${theoryRoutes.exam.format()}?licenseCategory=${encodeURIComponent(licenseCategory)}&podejscie=${encodeURIComponent(sessionId)}`;
