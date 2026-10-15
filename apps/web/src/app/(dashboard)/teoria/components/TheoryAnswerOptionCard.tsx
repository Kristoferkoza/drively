'use client';

import { CheckCircle2, XCircle } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

import { isBinaryAnswer } from '../lib/answer-options';
import { AnswerOptionKey } from './AnswerOptionKey';

interface TheoryAnswerOptionCardProps {
    optionKey: string;
    label: string;
    isSelected: boolean;
    isCorrect: boolean;
    isWrongSelection: boolean;
    disabled: boolean;
    describedBy?: string;
    onSelect: () => void;
}

export const TheoryAnswerOptionCard = ({
    optionKey,
    label,
    isSelected,
    isCorrect,
    isWrongSelection,
    disabled,
    describedBy,
    onSelect,
}: TheoryAnswerOptionCardProps) => {
    const hasFeedback = isCorrect || isWrongSelection;
    const binaryAnswer = isBinaryAnswer(optionKey);

    return (
        <button
            type="button"
            className={cn(
                'group focus-visible:focus-ring w-full rounded-lg border p-0 text-left text-sm transition-all disabled:cursor-not-allowed',
                'border-border bg-card',
                !disabled &&
                    !isSelected &&
                    'hover:border-primary hover:bg-accent/20',
                disabled && !hasFeedback && 'opacity-70',
                isSelected &&
                    !hasFeedback &&
                    'border-primary bg-primary/5 ring-primary/20 ring-2',
                isCorrect && 'border-green-600/30 bg-green-600/10',
                isWrongSelection && 'border-red-600/30 bg-red-600/10',
            )}
            disabled={disabled}
            aria-pressed={isSelected}
            aria-describedby={describedBy}
            onClick={onSelect}
        >
            {/* Yes and No sit side by side, too narrow for a badge beside the label. */}
            <span
                className={cn(
                    'flex flex-col gap-3 p-4',
                    !binaryAnswer &&
                        'sm:flex-row sm:items-center sm:justify-between',
                )}
            >
                <span className="flex min-w-0 items-start gap-3 sm:items-center">
                    <AnswerOptionKey
                        answerKey={optionKey}
                        selected={isSelected && !hasFeedback}
                        className={cn(
                            isCorrect &&
                                'border-green-600 bg-green-600 text-white',
                            isWrongSelection &&
                                'border-red-600 bg-red-600 text-white',
                        )}
                    />

                    {binaryAnswer ? (
                        <b className="min-w-0 wrap-break-word">{label}</b>
                    ) : (
                        <span className="min-w-0 wrap-break-word">{label}</span>
                    )}
                </span>

                <span
                    className={cn(
                        'flex shrink-0 flex-wrap gap-2 empty:hidden',
                        !binaryAnswer && 'pl-12 sm:justify-end sm:pl-0',
                    )}
                >
                    {isWrongSelection && (
                        <Badge variant="destructive" icon={XCircle}>
                            Twoja odpowiedź
                        </Badge>
                    )}
                    {isCorrect && (
                        <Badge variant="success" icon={CheckCircle2}>
                            Poprawna
                        </Badge>
                    )}
                </span>
            </span>
        </button>
    );
};
