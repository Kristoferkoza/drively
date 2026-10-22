import { Check, X } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Badge } from '@/components/ui/badge';

import type { ExamQuestionOption } from '@/app/(dashboard)/teoria/lib/schemas';
import { cn } from '@/lib/cn';
import type { TheoryAnswerKey } from '@/lib/theory/schemas';

import { AnswerOptionKey } from '../../components/AnswerOptionKey';
import { getAnswerTitle } from '../lib/answer-labels';

interface ExamReviewAnswerOptionProps {
    option: ExamQuestionOption;
    selectedAnswer: TheoryAnswerKey | null;
    correctAnswer: TheoryAnswerKey;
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
    const statusIconColor = isCorrect ? 'green' : 'red';

    const title = getAnswerTitle(option.key);
    const showDescription = option.label !== title;

    return (
        <li
            className={cn(
                'flex flex-col gap-3 rounded-lg border p-3 text-sm sm:flex-row sm:items-center sm:justify-between',
                isCorrect && 'border-green-600/20 bg-green-600/10',
                isWrongSelection && 'border-red-600/20 bg-red-600/10',
                !isCorrect &&
                    !isWrongSelection &&
                    'bg-muted/30 text-muted-foreground',
            )}
        >
            <div className="flex min-w-0 flex-1 items-start gap-3 sm:items-center">
                {showStatusIcon ? (
                    <BgIcon
                        icon={StatusIcon}
                        color={statusIconColor}
                        className={cn(
                            'size-9 shrink-0 border p-0',
                            isCorrect && 'border-green-600/20',
                            isWrongSelection && 'border-red-600/20',
                        )}
                        iconClassName="size-5"
                    />
                ) : (
                    <AnswerOptionKey
                        answerKey={option.key}
                        className="bg-background text-foreground"
                    />
                )}

                <div className="min-w-0 space-y-1 wrap-break-word">
                    <p className="font-bold">{title}</p>
                    {showDescription && <p>{option.label}</p>}
                </div>
            </div>

            <div className="flex shrink-0 flex-wrap gap-2 pl-12 sm:justify-end sm:pl-0">
                {isCorrect && <Badge variant="success">Poprawna</Badge>}
                {isWrongSelection && (
                    <Badge variant="destructive">Wybrana</Badge>
                )}
            </div>
        </li>
    );
};
