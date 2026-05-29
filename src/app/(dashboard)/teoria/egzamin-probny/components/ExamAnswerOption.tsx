import { useId } from 'react';

import type { ExamAnswerKey } from '@/app/(dashboard)/teoria/lib/exam-session.types';
import { cn } from '@/lib/cn';

import { AnswerOptionKey } from '../../components/AnswerOptionKey';
import { isBinaryAnswer } from '../lib/answer-labels';

interface ExamAnswerOptionProps {
    answerKey: ExamAnswerKey;
    label: string;
    isSelected: boolean;
    disabled: boolean;
    onSelect: (answer: ExamAnswerKey) => void;
}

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
                name="exam-session-answer"
                value={answerKey}
                checked={isSelected}
                disabled={disabled}
                onChange={() => onSelect(answerKey)}
                className="focus-ring absolute inset-0 z-10 size-full cursor-pointer appearance-none rounded-lg bg-transparent disabled:cursor-not-allowed"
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
                        'border-primary bg-primary/5 ring-primary/20 shadow-sm ring-2',
                )}
            >
                <AnswerOptionKey answerKey={answerKey} selected={isSelected} />

                {binaryAnswer ? (
                    <b id={titleId}>{label}</b>
                ) : (
                    <span id={descriptionId}>{label}</span>
                )}
            </span>
        </label>
    );
};
