import { useId } from 'react';

import { Radio } from '@/components/ui/radio';

import type { ExamAnswerKey } from '@/app/(dashboard)/teoria/lib/exam-session-types';
import { cn } from '@/lib/cn';

import { AnswerOptionKey } from '../../components/AnswerOptionKey';
import { isBinaryAnswer } from '../lib/answer-labels';

interface ExamAnswerOptionProps {
    answerKey: ExamAnswerKey;
    label: string;
    isSelected: boolean;
    disabled: boolean;
}

export const ExamAnswerOption = ({
    answerKey,
    label,
    isSelected,
    disabled,
}: ExamAnswerOptionProps) => {
    const reactId = useId();
    const titleId = `${reactId}-title`;
    const descriptionId = `${reactId}-description`;
    const binaryAnswer = isBinaryAnswer(answerKey);

    return (
        <div
            className={cn(
                'group relative block w-full cursor-pointer',
                disabled && 'cursor-not-allowed',
            )}
        >
            <Radio
                hideIndicator
                value={answerKey}
                disabled={disabled}
                className="focus-visible:focus-ring absolute inset-0 z-10 size-full cursor-pointer rounded-lg border-0 bg-transparent p-0 shadow-none disabled:cursor-not-allowed"
                aria-labelledby={binaryAnswer ? titleId : descriptionId}
            />

            <span
                className={cn(
                    'border-border bg-card flex w-full items-center gap-3 rounded-lg border p-4 text-left transition-all',
                    !disabled &&
                        !isSelected &&
                        'group-hover:border-primary group-hover:bg-accent/20',
                    disabled && 'opacity-60',
                    isSelected &&
                        'border-primary bg-primary/5 ring-primary/20 ring-2',
                )}
            >
                <AnswerOptionKey answerKey={answerKey} selected={isSelected} />

                {binaryAnswer ? (
                    <b id={titleId}>{label}</b>
                ) : (
                    <span id={descriptionId}>{label}</span>
                )}
            </span>
        </div>
    );
};
