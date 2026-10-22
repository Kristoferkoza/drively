import type { ReactNode } from 'react';

import { Heading } from '@/components/Heading';
import { StickyCTAWrapper } from '@/components/StickyCTAWrapper';
import { Card, CardContent } from '@/components/ui/card';
import { RadioGroup } from '@/components/ui/radio';

import type { ExamQuestionPhase } from '@/app/(dashboard)/teoria/lib/exam-session-clock';
import type { ExamQuestionState } from '@/app/(dashboard)/teoria/lib/schemas';
import { cn } from '@/lib/cn';
import type { TheoryAnswerKey } from '@/lib/theory/schemas';

import { ExamAnswerOption } from './ExamAnswerOption';
import { ExamQuestionActions } from './ExamQuestionActions';
import { ExamQuestionMedia } from './ExamQuestionMedia';

interface ExamQuestionCardProps {
    header: ReactNode;
    question: ExamQuestionState;
    phase: ExamQuestionPhase;
    selectedAnswer: TheoryAnswerKey | null;
    canAnswer: boolean;
    submitting: boolean;
    error: string | null;
    onSelectAnswer: (answer: TheoryAnswerKey) => void;
    onClearAnswer: () => void;
    onSubmit: () => void;
}

export const ExamQuestionCard = ({
    header,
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
    const hasMedia = Boolean(question.media);

    const submitButtonLabel = submitting
        ? 'Zapisywanie...'
        : phase === 'expired'
          ? 'Czas minął'
          : 'Dalej';

    const actions = {
        canAnswer,
        submitting,
        selectedAnswer,
        submitButtonLabel,
        onClearAnswer,
        onSubmit,
    };

    return (
        <>
            <Card className="overflow-hidden">
                <CardContent
                    className={cn(
                        'grid gap-3 p-4 sm:gap-5 sm:p-5',
                        hasMedia
                            ? 'xl:grid-cols-[minmax(0,1.08fr)_minmax(360px,0.92fr)] xl:gap-6'
                            : 'w-full',
                    )}
                >
                    <div className="xl:col-span-2">{header}</div>

                    {question.media && (
                        <ExamQuestionMedia
                            media={question.media}
                            className="lg:self-center"
                            priority
                        />
                    )}

                    <div
                        className={cn(
                            'space-y-3 sm:space-y-5',
                            hasMedia && 'xl:self-center',
                        )}
                    >
                        <Heading level={2} className="leading-tight">
                            {question.text}
                        </Heading>

                        <fieldset disabled={!canAnswer}>
                            <legend className="sr-only">
                                Dostępne odpowiedzi
                            </legend>

                            <RadioGroup
                                // Yes and No side by side keep both on a phone's first screen.
                                className={cn(
                                    question.options.length <= 2 &&
                                        'grid-cols-2',
                                )}
                                // '' keeps Radix controlled; undefined would keep the previous question's pick.
                                value={selectedAnswer ?? ''}
                                onValueChange={(value) =>
                                    onSelectAnswer(value as TheoryAnswerKey)
                                }
                                disabled={!canAnswer}
                            >
                                {question.options.map((option) => (
                                    <ExamAnswerOption
                                        key={option.key}
                                        answerKey={option.key}
                                        label={option.label}
                                        isSelected={
                                            selectedAnswer === option.key
                                        }
                                        disabled={!canAnswer}
                                    />
                                ))}
                            </RadioGroup>
                        </fieldset>

                        {error && (
                            <p
                                className="text-danger-text text-sm font-bold"
                                role="alert"
                            >
                                {error}
                            </p>
                        )}

                        <ExamQuestionActions
                            {...actions}
                            className="hidden pt-2 sm:flex"
                        />
                    </div>
                </CardContent>
            </Card>

            <StickyCTAWrapper className="sm:hidden">
                <ExamQuestionActions {...actions} size="sm" />
            </StickyCTAWrapper>
        </>
    );
};
