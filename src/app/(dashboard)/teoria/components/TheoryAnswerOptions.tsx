'use client';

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
    onSelect: (answer: TAnswer) => void;
}

const getAnswerGridClassName = (answersCount: number) =>
    answersCount <= 2 && 'sm:grid-cols-2';

export const TheoryAnswerOptions = <TAnswer extends string,>({
    options,
    selectedAnswer,
    correctAnswer,
    disabled = false,
    className,
    onSelect,
}: TheoryAnswerOptionsProps<TAnswer>) => (
    <div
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
                    onSelect={() => onSelect(option.key)}
                />
            );
        })}
    </div>
);
