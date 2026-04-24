import React from 'react';

import { AlertTriangle, Clock3 } from 'lucide-react';

import { Button } from '@/components/ui/button';

import type {
    MockExamAnswerKey,
    MockExamQuestionPhase,
    MockExamQuestionState,
} from '@/app/(dashboard)/teoria/lib/mock-exam.types';

interface ExamQuestionCardProps {
    question: MockExamQuestionState;
    phase: MockExamQuestionPhase;
    selectedAnswer: MockExamAnswerKey | null;
    canAnswer: boolean;
    submitting: boolean;
    error: string | null;
    onSelectAnswer: (answer: MockExamAnswerKey) => void;
    onClearAnswer: () => void;
    onSubmit: () => void;
}

export const ExamQuestionCard = ({
    question,
    phase,
    selectedAnswer,
    canAnswer,
    submitting,
    error,
    onSelectAnswer,
    onClearAnswer,
    onSubmit,
}: ExamQuestionCardProps) => {
    return (
        <div className="bg-card border-border space-y-6 rounded-xl border p-6">
            {phase === 'read' && (
                <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                    Najpierw zapoznaj się z treścią pytania. Odpowiedzi
                    odblokują się po zakończeniu fazy czytania.
                </div>
            )}

            <div className="space-y-2">
                <div className="text-muted-foreground flex items-center gap-2 text-sm">
                    <Clock3 className="size-4" />
                    <span>
                        {question.scope === 'basic'
                            ? '20 s na zapoznanie + 15 s na odpowiedź'
                            : '50 s na przeczytanie i odpowiedź'}
                    </span>
                </div>

                <h2 className="text-xl leading-tight font-bold">
                    {question.text}
                </h2>
            </div>

            <div className="space-y-3">
                {question.options.map((option) => {
                    const isSelected = selectedAnswer === option.key;

                    return (
                        <button
                            key={option.key}
                            type="button"
                            disabled={!canAnswer}
                            onClick={() => onSelectAnswer(option.key)}
                            className={[
                                'w-full rounded-xl border p-4 text-left transition-all',
                                'disabled:cursor-not-allowed disabled:opacity-60',
                                isSelected
                                    ? 'border-primary bg-primary/5 ring-primary/20 ring-2'
                                    : 'border-border hover:border-primary/40',
                            ].join(' ')}
                        >
                            <span className="block font-semibold">
                                {option.key}
                            </span>
                            <span className="text-muted-foreground mt-1 block text-sm">
                                {option.label}
                            </span>
                        </button>
                    );
                })}
            </div>

            {error && (
                <p className="text-destructive text-sm font-medium">{error}</p>
            )}

            <div className="flex flex-wrap justify-end gap-3">
                <Button
                    variant="outline"
                    onClick={onClearAnswer}
                    disabled={!canAnswer || submitting}
                >
                    Wyczyść wybór
                </Button>

                <Button
                    onClick={onSubmit}
                    disabled={submitting || phase === 'read'}
                >
                    {submitting ? 'Zapisywanie...' : 'Dalej'}
                </Button>
            </div>
        </div>
    );
};
