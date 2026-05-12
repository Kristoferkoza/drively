import { Check, X } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import type {
    MockExamAnswerKey,
    MockExamQuestionOption,
} from '@/app/(dashboard)/teoria/lib/mock-exam.types';
import { cn } from '@/lib/cn';

import { getAnswerTitle } from '../lib/result-review';

interface ExamReviewAnswerOptionProps {
    option: MockExamQuestionOption;
    selectedAnswer: MockExamAnswerKey | null;
    correctAnswer: MockExamAnswerKey;
}

export const ExamReviewAnswerOption = ({
    option,
    selectedAnswer,
    correctAnswer,
}: ExamReviewAnswerOptionProps) => {
    const isSelected = option.key === selectedAnswer;
    const isCorrect = option.key === correctAnswer;
    const isWrongSelection = isSelected && !isCorrect;
    const StatusIcon = isCorrect ? Check : X;
    const showStatusIcon = isCorrect || isWrongSelection;
    const title = getAnswerTitle(option.key);
    const showDescription = option.label !== title;

    return (
        <li
            className={cn(
                'flex flex-col gap-3 rounded-lg border p-3 text-sm sm:flex-row sm:items-start',
                isCorrect && 'border-green-200 bg-green-50 text-green-950',
                isWrongSelection && 'border-red-200 bg-red-50 text-red-950',
                !isCorrect &&
                    !isWrongSelection &&
                    'bg-muted/30 text-muted-foreground',
            )}
        >
            <div className="flex min-w-0 flex-1 items-start gap-3">
                <span
                    className={cn(
                        'bg-background flex size-9 shrink-0 items-center justify-center rounded-md border text-sm font-bold',
                        isCorrect && 'border-green-300 text-green-700',
                        isWrongSelection && 'border-red-300 text-red-700',
                    )}
                    aria-hidden="true"
                >
                    {showStatusIcon ? (
                        <StatusIcon className="size-4 shrink-0" />
                    ) : (
                        option.key
                    )}
                </span>

                <div className="min-w-0 space-y-1">
                    <p className="font-bold">{title}</p>
                    {showDescription && <p>{option.label}</p>}
                </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
                {isCorrect && <Badge variant="success">Poprawna</Badge>}
                {isWrongSelection && (
                    <Badge variant="destructive">Wybrana</Badge>
                )}
            </div>
        </li>
    );
};
