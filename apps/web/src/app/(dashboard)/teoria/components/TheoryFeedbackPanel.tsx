'use client';

import { CheckCircle2, XCircle } from 'lucide-react';

import { cn } from '@/lib/cn';

import { describeAnswer } from '../lib/answer-options';

interface TheoryFeedbackPanelProps {
    isCorrect: boolean;
    correctTitle: string;
    wrongTitle: string;
    selectedAnswerLabel: string;
    correctAnswerLabel: string | null;
    selectedAnswerKey?: string;
    correctAnswerKey?: string;
    explanation?: string;
}

export const TheoryFeedbackPanel = ({
    isCorrect,
    correctTitle,
    wrongTitle,
    selectedAnswerLabel,
    correctAnswerLabel,
    selectedAnswerKey,
    correctAnswerKey,
    explanation,
}: TheoryFeedbackPanelProps) => (
    <div
        className={cn(
            'rounded-lg border p-3 text-sm',
            isCorrect
                ? 'border-green-600/30 bg-green-600/10'
                : 'border-red-600/30 bg-red-600/10',
        )}
    >
        <div className="flex items-start gap-3">
            {isCorrect ? (
                <CheckCircle2 className="text-success-text mt-0.5 size-5 shrink-0" />
            ) : (
                <XCircle className="text-danger-text mt-0.5 size-5 shrink-0" />
            )}
            <div className="space-y-2">
                <div>
                    <p className="font-bold">
                        {isCorrect ? correctTitle : wrongTitle}
                    </p>
                    <p>
                        Twoja odpowiedź:{' '}
                        <b>
                            {describeAnswer(
                                selectedAnswerLabel,
                                selectedAnswerKey,
                            )}
                        </b>
                    </p>
                    <p>
                        Poprawna odpowiedź:{' '}
                        <b>
                            {describeAnswer(
                                correctAnswerLabel,
                                correctAnswerKey,
                            )}
                        </b>
                    </p>
                </div>

                {explanation && (
                    <div>
                        <p className="font-bold">Wyjaśnienie</p>
                        <p>{explanation}</p>
                    </div>
                )}
            </div>
        </div>
    </div>
);
