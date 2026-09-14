import { AlertTriangle } from 'lucide-react';

import { NoticeBox } from '@/components/NoticeBox';

import type { ExamSessionPayload } from '@/app/(dashboard)/teoria/lib/exam-session-types';

import { ExamQuestionReview } from './ExamQuestionReview';
import { ExamResultSummary } from './ExamResultSummary';

interface ExamResultViewProps {
    session: ExamSessionPayload;
    onRestart: () => void;
    onBack: () => void;
    restartLabel?: string;
    backLabel?: string;
    restartIcon?: 'restart' | 'continue';
}

export const ExamResultView = ({
    session,
    onRestart,
    onBack,
    restartLabel,
    backLabel,
    restartIcon,
}: ExamResultViewProps) => (
    <section className="space-y-4" aria-labelledby="exam-session-result-title">
        <ExamResultSummary
            session={session}
            onRestart={onRestart}
            onBack={onBack}
            restartLabel={restartLabel}
            backLabel={backLabel}
            restartIcon={restartIcon}
        />

        {session.status === 'expired' && (
            <NoticeBox
                variant="warning"
                title="Czas egzaminu upłynął"
                description="Wynik policzono na podstawie zapisanych odpowiedzi. Pytania bez zapisanej odpowiedzi są traktowane jako nieodpowiedziane."
                Icon={AlertTriangle}
            />
        )}

        <ExamQuestionReview session={session} />
    </section>
);
