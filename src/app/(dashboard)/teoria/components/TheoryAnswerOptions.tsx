'use client';

import { CheckCircle2, XCircle } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/cn';

export interface TheoryAnswerOption<TAnswer extends string> {
    key: TAnswer;
    label: string;
}

interface TheoryAnswerOptionsProps<TAnswer extends string> {
    options: TheoryAnswerOption<TAnswer>[];
    selectedAnswer: TAnswer | null;
    correctAnswer?: TAnswer | null;
    disabled?: boolean;
    onSelect: (answer: TAnswer) => void;
}

export const TheoryAnswerOptions = <TAnswer extends string,>({
    options,
    selectedAnswer,
    correctAnswer,
    disabled = false,
    onSelect,
}: TheoryAnswerOptionsProps<TAnswer>) => (
    <div className="grid gap-2">
        {options.map((option) => {
            const isSelected = selectedAnswer === option.key;
            const isCorrect = correctAnswer === option.key;
            const isWrongSelection = Boolean(
                correctAnswer && isSelected && !isCorrect,
            );

            return (
                <button
                    key={option.key}
                    type="button"
                    className={cn(
                        'rounded-lg border p-3 text-left text-sm transition-colors',
                        !correctAnswer && !disabled && 'hover:bg-muted/70',
                        isSelected &&
                            !correctAnswer &&
                            'border-primary bg-primary/5',
                        isCorrect && 'border-green-600 bg-green-50',
                        isWrongSelection && 'border-red-600 bg-red-50',
                    )}
                    disabled={disabled}
                    onClick={() => onSelect(option.key)}
                >
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex gap-3">
                            <span className="bg-muted text-muted-foreground flex size-7 shrink-0 items-center justify-center rounded-md font-bold">
                                {option.key}
                            </span>
                            <p>{option.label}</p>
                        </div>

                        <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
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
                        </div>
                    </div>
                </button>
            );
        })}
    </div>
);
