import { AlertTriangle } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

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
            <Card className="border-yellow-300 bg-yellow-50 shadow-sm">
                <CardContent className="flex items-start gap-3 p-4 text-sm text-gray-900">
                    <AlertTriangle
                        className="mt-0.5 size-4 shrink-0 text-yellow-700"
                        aria-hidden="true"
                    />
                    <p>
                        Czas egzaminu upłynął przed zakończeniem wszystkich
                        pytań. Wynik policzono na podstawie zapisanych
                        odpowiedzi.
                    </p>
                </CardContent>
            </Card>
        )}

        <ExamQuestionReview session={session} />
    </section>
);
