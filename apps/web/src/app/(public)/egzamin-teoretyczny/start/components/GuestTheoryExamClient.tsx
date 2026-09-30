'use client';

import { useRouter } from 'next/navigation';

import { publicExamSessionClient } from '@/app/(dashboard)/teoria/egzamin-probny/api/exam-session-client';
import { ExamRun } from '@/app/(dashboard)/teoria/egzamin-probny/components/ExamRun';
import { useExamSession } from '@/app/(dashboard)/teoria/egzamin-probny/hooks/use-exam-session';
import { createNextPathHref } from '@/lib/auth/next-path';
import { authRoutes, getTheoryUnlockPath, publicRoutes } from '@/lib/routes';

import { GuestExamLimitState } from './GuestExamLimitState';

interface GuestTheoryExamClientProps {
    licenseCategoryCode: string;
}

const guestExamStorageScope = 'guest';
const theoryUnlockPath = getTheoryUnlockPath();

const isGuestDailyLimitError = (error: string): boolean => {
    const normalizedError = error.toLowerCase();

    return (
        normalizedError.includes('limit') ||
        normalizedError.includes('dziennie') ||
        normalizedError.includes('dzienne')
    );
};

export const GuestTheoryExamClient = ({
    licenseCategoryCode,
}: GuestTheoryExamClientProps) => {
    const router = useRouter();

    const exam = useExamSession({
        licenseCategoryCode,
        apiClient: publicExamSessionClient,
        storageScope: guestExamStorageScope,
    });

    return (
        <ExamRun
            exam={exam}
            label="Darmowy egzamin próbny"
            setupError={(error) =>
                isGuestDailyLimitError(error) ? <GuestExamLimitState /> : null
            }
            result={{
                onRestart: () =>
                    router.push(
                        createNextPathHref(
                            authRoutes.register.format(),
                            theoryUnlockPath,
                        ),
                    ),
                onBack: () => router.push(publicRoutes.theoryExam.format()),
                restartLabel: 'Kontynuuj naukę',
                backLabel: 'Wróć do opisu egzaminu',
                restartIcon: 'continue',
            }}
        />
    );
};
