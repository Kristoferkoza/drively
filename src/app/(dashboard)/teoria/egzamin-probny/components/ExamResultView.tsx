import { AlertTriangle } from 'lucide-react';

import { NoticeBox } from '@/components/NoticeBox';

import type { MockExamSessionPayload } from '@/app/(dashboard)/teoria/lib/mock-exam.types';

import { ExamQuestionReview } from './ExamQuestionReview';
import { ExamResultSummary } from './ExamResultSummary';

interface ExamResultViewProps {
    session: MockExamSessionPayload;
    onRestart: () => void;
    onBack: () => void;
}

export const ExamResultView = ({
    session,
    onRestart,
    onBack,
}: ExamResultViewProps) => (
    <section className="space-y-4" aria-labelledby="mock-exam-result-title">
        <ExamResultSummary
            session={session}
            onRestart={onRestart}
            onBack={onBack}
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
