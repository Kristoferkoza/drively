import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { Button, Card, Text } from '@/components/ui';
import { formatDuration } from '@/lib/date';

import { QuestionMedia } from './QuestionMedia';
import { type AnswerKey, type ExamSession } from './api';
import { type ExamPhase } from './useExamSession';

// The in-progress exam UI: global countdown, the current question, and a
// selection gated to the answer phase. Timeouts are handled by the hook; this
// only submits the user's explicit answer.
export function ExamRunner({
    session,
    phase,
    questionRemaining,
    globalRemaining,
    submitting,
    onSubmit,
    onFinish,
}: {
    session: ExamSession;
    phase: ExamPhase;
    questionRemaining: number;
    globalRemaining: number;
    submitting: boolean;
    onSubmit: (answer: AnswerKey) => void;
    onFinish: () => void;
}) {
    const question = session.currentQuestion;
    const [selected, setSelected] = useState<AnswerKey | null>(null);

    // Clear the pick whenever the question changes. Adjusted during render
    // rather than in an effect: an effect would commit one frame of the next
    // question wearing the previous question's highlighted answer, which in a
    // timed exam reads as the app having answered for the learner.
    const [askedId, setAskedId] = useState(question?.id);
    if (question?.id !== askedId) {
        setAskedId(question?.id);
        setSelected(null);
    }

    if (!question) return null;
    const canAnswer = phase === 'answer';

    // Ending the timed attempt early is irreversible: it force-submits every
    // unanswered question as wrong (including ones the learner never saw) and
    // burns the daily free attempt, so it names that effect before it happens,
    // matching the confirm-before-irreversible convention used for closing a
    // lesson (LessonCloseCard).
    const remainingQuestions = session.totalQuestions - session.currentIndex;
    const confirmFinish = () => {
        Alert.alert(
            'Zakończyć egzamin?',
            `Zostało jeszcze ${remainingQuestions} z ${session.totalQuestions} pytań. Nieodpowiedziane pytania policzą się jako błędne i trafią do „Twoje błędy”, a próba zapisze się w historii. Tego nie cofniesz.`,
            [
                { text: 'Anuluj', style: 'cancel' },
                {
                    text: 'Zakończ egzamin',
                    style: 'destructive',
                    onPress: onFinish,
                },
            ],
        );
    };

    return (
        <View className="gap-4">
            <View className="flex-row items-center justify-between">
                <Text weight="bold">
                    Pytanie {session.currentIndex + 1}/{session.totalQuestions}
                </Text>
                <Text
                    weight="bold"
                    className={globalRemaining <= 60 ? 'text-destructive' : ''}
                >
                    {formatDuration(globalRemaining)}
                </Text>
            </View>

            <Card className="gap-3">
                <View className="flex-row items-center justify-between">
                    <Text className="text-caption text-muted-foreground">
                        {question.scope === 'basic'
                            ? 'Podstawowe'
                            : 'Specjalistyczne'}{' '}
                        · {question.points} pkt
                    </Text>
                    <Text className="text-caption text-muted-foreground">
                        {phase === 'read'
                            ? `Czytaj: ${questionRemaining}s`
                            : `Odpowiedz: ${questionRemaining}s`}
                    </Text>
                </View>

                {question.media && <QuestionMedia media={question.media} />}
                <Text weight="bold" className="text-body">
                    {question.text}
                </Text>

                <View className="gap-2">
                    {question.options.map((option) => {
                        const isSelected = selected === option.key;
                        return (
                            <Pressable
                                key={option.key}
                                disabled={!canAnswer || submitting}
                                onPress={() =>
                                    setSelected(option.key as AnswerKey)
                                }
                                accessibilityRole="button"
                                accessibilityState={{ selected: isSelected }}
                                className={`rounded-lg border px-4 py-3 ${
                                    isSelected
                                        ? 'border-primary bg-primary/10'
                                        : 'border-border bg-surface'
                                } ${canAnswer ? '' : 'opacity-60'}`}
                            >
                                <Text className="text-dense">
                                    {option.label}
                                </Text>
                            </Pressable>
                        );
                    })}
                </View>
            </Card>

            <Button
                onPress={() => selected && onSubmit(selected)}
                loading={submitting}
                disabled={!canAnswer || !selected}
            >
                {phase === 'read' ? 'Zapoznaj się z pytaniem' : 'Odpowiedz'}
            </Button>
            <Button
                variant="ghost"
                onPress={confirmFinish}
                disabled={submitting}
            >
                Zakończ egzamin
            </Button>
        </View>
    );
}
