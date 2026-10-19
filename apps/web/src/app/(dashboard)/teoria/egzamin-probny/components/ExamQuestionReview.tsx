'use client';

import { useMemo, useState } from 'react';

import { ListChecks } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Heading } from '@/components/Heading';
import { Card, CardContent } from '@/components/ui/card';

import type { ExamSessionPayload } from '@/app/(dashboard)/teoria/lib/exam-session-types';

import { buildQuestionReviewItems } from '../lib/result-review';
import { QuestionReviewEmptyState } from './QuestionReviewEmptyState';
import { QuestionReviewList } from './QuestionReviewList';
import { SelectedQuestionReview } from './SelectedQuestionReview';

interface ExamQuestionReviewProps {
    session: ExamSessionPayload;
}

export const ExamQuestionReview = ({ session }: ExamQuestionReviewProps) => {
    const reviewItems = useMemo(
        () => buildQuestionReviewItems(session),
        [session],
    );
    const [selectedQuestionId, setSelectedQuestionId] = useState<string | null>(
        null,
    );

    const selectedItem =
        reviewItems.find((item) => item.question.id === selectedQuestionId) ??
        reviewItems[0] ??
        null;

    if (!reviewItems.length) {
        return <QuestionReviewEmptyState />;
    }

    return (
        <Card>
            <CardContent className="space-y-4 p-4 sm:p-5">
                <div className="flex items-start gap-3">
                    <BgIcon icon={ListChecks} color="blue" />
                    <div className="space-y-1">
                        <Heading level={3} size="md">
                            Podgląd pytań
                        </Heading>
                        <p className="text-muted-foreground text-sm">
                            Przejdź po pytaniach i sprawdź, gdzie pojawiły się
                            błędy.
                        </p>
                    </div>
                </div>

                <div className="grid gap-4 lg:grid-cols-[280px_minmax(0,1fr)]">
                    <QuestionReviewList
                        items={reviewItems}
                        selectedQuestionId={selectedItem?.question.id ?? null}
                        onSelectQuestion={setSelectedQuestionId}
                    />

                    {selectedItem && (
                        <SelectedQuestionReview item={selectedItem} />
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
