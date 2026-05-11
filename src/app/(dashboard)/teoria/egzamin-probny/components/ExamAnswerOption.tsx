import { useId } from 'react';

import { Check, X } from 'lucide-react';

import type { MockExamAnswerKey } from '@/app/(dashboard)/teoria/lib/mock-exam.types';
import { cn } from '@/lib/cn';

interface ExamAnswerOptionProps {
    answerKey: MockExamAnswerKey;
    label: string;
    isSelected: boolean;
    disabled: boolean;
    onSelect: (answer: MockExamAnswerKey) => void;
}

const isBinaryAnswer = (answerKey: MockExamAnswerKey) =>
    answerKey === 'TAK' || answerKey === 'NIE';

export const ExamAnswerOption = ({
    answerKey,
    label,
    isSelected,
    disabled,
    onSelect,
}: ExamAnswerOptionProps) => {
    const reactId = useId();
    const titleId = `${reactId}-title`;
    const descriptionId = `${reactId}-description`;
    const binaryAnswer = isBinaryAnswer(answerKey);

    return (
        <label
            className={cn(
                'group relative block w-full cursor-pointer',
                disabled && 'cursor-not-allowed',
            )}
        >
            <input
                type="radio"
                name="mock-exam-answer"
                value={answerKey}
                checked={isSelected}
                disabled={disabled}
                onChange={() => onSelect(answerKey)}
                className="focus-ring absolute inset-0 z-10 size-full cursor-pointer appearance-none rounded-lg bg-transparent disabled:cursor-not-allowed"
                aria-labelledby={titleId}
                aria-describedby={binaryAnswer ? undefined : descriptionId}
            />

            <span
                className={cn(
                    'border-border bg-card flex w-full items-center gap-3 rounded-lg border p-4 text-left transition-all',
                    !disabled &&
                        !isSelected &&
                        'group-hover:border-primary group-hover:bg-accent/20',
                    disabled && 'opacity-60',
                    isSelected &&
                        'border-primary bg-primary/5 ring-primary/20 shadow-sm ring-2',
                )}
            >
                <span
                    className={cn(
                        'border-border bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-md border text-sm font-bold transition-colors',
                        isSelected &&
                            'border-primary bg-primary text-primary-foreground',
                    )}
                    aria-hidden="true"
                >
                    {answerKey === 'TAK' ? (
                        <Check className="size-4 shrink-0" />
                    ) : answerKey === 'NIE' ? (
                        <X className="size-4 shrink-0" />
                    ) : (
                        answerKey
                    )}
                </span>

                {binaryAnswer ? (
                    <span id={titleId} className="font-bold">
                        {label}
                    </span>
                ) : (
                    <span id={descriptionId}>{label}</span>
                )}
            </span>
        </label>
    );
};
