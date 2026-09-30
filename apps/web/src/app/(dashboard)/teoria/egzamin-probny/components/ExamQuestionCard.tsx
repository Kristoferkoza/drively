import { AlertTriangle, Clock3 } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { IconText } from '@/components/IconText';
import { NoticeBox } from '@/components/NoticeBox';
import { StickyCTAWrapper } from '@/components/StickyCTAWrapper';
import { Card, CardContent } from '@/components/ui/card';
import { RadioGroup } from '@/components/ui/radio';

import { getQuestionTimingLabel } from '@/app/(dashboard)/teoria/lib/exam-session-clock';
import type {
    ExamAnswerKey,
    ExamQuestionPhase,
    ExamQuestionState,
} from '@/app/(dashboard)/teoria/lib/exam-session-types';
import { cn } from '@/lib/cn';

import { getAnswerGridClassName } from '../lib/utils';
import { ExamAnswerOption } from './ExamAnswerOption';
import { ExamQuestionActions } from './ExamQuestionActions';
import { ExamQuestionMedia } from './ExamQuestionMedia';

interface ExamQuestionCardProps {
    question: ExamQuestionState;
    phase: ExamQuestionPhase;
    selectedAnswer: ExamAnswerKey | null;
    canAnswer: boolean;
    submitting: boolean;
    error: string | null;
    onSelectAnswer: (answer: ExamAnswerKey) => void;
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
                        'grid gap-5 p-4 sm:p-5',
                        hasMedia
                            ? 'xl:grid-cols-[minmax(0,1.08fr)_minmax(360px,0.92fr)] xl:gap-6'
                            : 'w-full',
                    )}
                >
                    {question.media && (
                        <ExamQuestionMedia
                            media={question.media}
                            className="lg:self-center"
                            priority
                        />
                    )}

                    <div
                        className={cn(
                            'space-y-5',
                            hasMedia && 'xl:self-center',
                        )}
                    >
                        {phase === 'read' && (
                            <NoticeBox
                                variant="warning"
                                title="Zapoznaj się z pytaniem"
                                description="Odpowiedzi odblokują się po zakończeniu fazy czytania."
                                Icon={AlertTriangle}
                            />
                        )}

                        <div className="space-y-2">
                            <IconText
                                icon={Clock3}
                                iconClassName="size-4 text-muted-foreground"
                                className="text-muted-foreground text-sm"
                            >
                                <span>{getQuestionTimingLabel(question)}</span>
                            </IconText>

                            <Heading level={2} className="leading-tight">
                                {question.text}
                            </Heading>
                        </div>

                        <fieldset disabled={!canAnswer}>
                            <legend className="sr-only">
                                Dostępne odpowiedzi
                            </legend>

                            <RadioGroup
                                className={cn(
                                    getAnswerGridClassName(
                                        question.options.length,
                                    ),
                                )}
                                // '' keeps Radix controlled; undefined would keep the previous question's pick.
                                value={selectedAnswer ?? ''}
                                onValueChange={(value) =>
                                    onSelectAnswer(value as ExamAnswerKey)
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
