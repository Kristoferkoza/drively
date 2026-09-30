'use client';

import { useRouter } from 'next/navigation';

import { getTheoryDashboardPath } from '@/lib/routes';

import { getResumedExamModeNotice } from '../../lib/accelerated-exam';
import { useExamSession } from '../hooks/use-exam-session';
import { ExamRun } from './ExamRun';

interface ExamClientProps {
    licenseCategoryCode: string;
    accelerated: boolean;
}

export const ExamClient = ({
    licenseCategoryCode,
    accelerated,
}: ExamClientProps) => {
    const router = useRouter();

    const exam = useExamSession({ licenseCategoryCode, accelerated });

    return (
        <ExamRun
            exam={exam}
            result={{
                onRestart: () => void exam.startNewSession(),
                onBack: () =>
                    router.push(getTheoryDashboardPath(licenseCategoryCode)),
            }}
            notice={
                exam.session &&
                getResumedExamModeNotice(accelerated, exam.session.accelerated)
            }
        />
    );
};
