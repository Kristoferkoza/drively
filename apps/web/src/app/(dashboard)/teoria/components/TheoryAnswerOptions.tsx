'use client';

import type { Ref } from 'react';

import { cn } from '@/lib/cn';

import { TheoryAnswerOptionCard } from './TheoryAnswerOptionCard';

export interface TheoryAnswerOption<TAnswer extends string> {
    key: TAnswer;
    label: string;
}

interface TheoryAnswerOptionsProps<TAnswer extends string> {
    options: TheoryAnswerOption<TAnswer>[];
    selectedAnswer: TAnswer | null;
    correctAnswer?: TAnswer | null;
    disabled?: boolean;
    className?: string;
    /** The error line every option points to while the answer is missing. */
    describedBy?: string;
    ref?: Ref<HTMLDivElement>;
    onSelect: (answer: TAnswer) => void;
}

const getAnswerGridClassName = (answersCount: number) =>
    answersCount <= 2 && 'grid-cols-2';

export const TheoryAnswerOptions = <TAnswer extends string>({
    options,
    selectedAnswer,
    correctAnswer,
    disabled = false,
    className,
    describedBy,
    ref,
    onSelect,
}: TheoryAnswerOptionsProps<TAnswer>) => (
    <div
        ref={ref}
        className={cn(
            'grid gap-3',
            getAnswerGridClassName(options.length),
            className,
        )}
    >
        {options.map((option) => {
            const isSelected = selectedAnswer === option.key;
            const isCorrect = correctAnswer === option.key;
            const isWrongSelection = Boolean(
                correctAnswer && isSelected && !isCorrect,
            );

            return (
                <TheoryAnswerOptionCard
                    key={option.key}
                    optionKey={option.key}
                    label={option.label}
                    isSelected={isSelected}
                    isCorrect={isCorrect}
                    isWrongSelection={isWrongSelection}
                    disabled={disabled}
                    describedBy={describedBy}
                    onSelect={() => onSelect(option.key)}
                />
            );
        })}
    </div>
);
