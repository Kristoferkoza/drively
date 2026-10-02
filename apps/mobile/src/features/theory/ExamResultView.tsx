import { View } from 'react-native';

import { Check, X } from 'lucide-react-native';

import { Badge, Button, Card, Heading, Text } from '@/components/ui';
import { useThemeColors } from '@/theme/useThemeColors';

import { type ExamSession } from './examApi';

// Result + per-question review after an exam finishes (or expires). The answers
// array is parallel to reviewQuestions, so we pair them by index to mark each
// question correct/incorrect.
export function ExamResultView({
    session,
    canStart,
    starting,
    onRestart,
}: {
    session: ExamSession;
    canStart: boolean;
    starting: boolean;
    onRestart: () => void;
}) {
    const colors = useThemeColors();
    const result = session.result;
    const review = session.reviewQuestions ?? [];

    return (
        <View className="gap-4">
            <Card className="gap-2">
                <View className="flex-row items-center justify-between">
                    <Heading className="text-title">Wynik egzaminu</Heading>
                    {result && (
                        <Badge
                            variant={result.passed ? 'success' : 'destructive'}
                        >
                            {result.passed ? 'Zdany' : 'Niezdany'}
                        </Badge>
                    )}
                </View>
                {result ? (
                    <>
                        <Text weight="bold" className="text-display">
                            {result.score}/{result.maxScore} pkt
                        </Text>
                        <Text className="text-dense text-muted-foreground">
                            Poprawne: {result.correctAnswers}/
                            {result.totalAnswers} · Próg zaliczenia:{' '}
                            {result.passScore} pkt
                        </Text>
                    </>
                ) : (
                    <Text className="text-dense text-muted-foreground">
                        Czas egzaminu minął.
                    </Text>
                )}
                {session.accelerated && (
                    <Text className="text-dense text-muted-foreground">
                        Tryb przyspieszony
                    </Text>
                )}
            </Card>

            {review.length ? (
                <View className="gap-3">
                    <Text weight="bold">Przegląd pytań</Text>
                    {review.map((question, index) => {
                        const correct = session.answers[index]?.isCorrect;
                        const correctLabel =
                            question.options.find(
                                (option) =>
                                    option.key === question.correctAnswer,
                            )?.label ?? question.correctAnswer;
                        return (
                            <Card
                                key={`${question.sourceQuestionId ?? index}-${index}`}
                                className="gap-1"
                            >
                                <View className="flex-row items-start justify-between gap-2">
                                    <Text
                                        weight="bold"
                                        className="flex-1 text-dense"
                                    >
                                        {index + 1}. {question.text}
                                    </Text>
                                    {correct === true ? (
                                        <Check
                                            size={18}
                                            color={colors.success}
                                        />
                                    ) : correct === false ? (
                                        <X
                                            size={18}
                                            color={colors.destructive}
                                        />
                                    ) : null}
                                </View>
                                <Text className="text-dense text-success">
                                    Poprawna: {correctLabel}
                                </Text>
                                {question.explanation && (
                                    <Text className="text-dense text-muted-foreground">
                                        {question.explanation}
                                    </Text>
                                )}
                            </Card>
                        );
                    })}
                </View>
            ) : null}

            <Button onPress={onRestart} loading={starting} disabled={!canStart}>
                {canStart ? 'Nowy egzamin' : 'Limit na dziś wykorzystany'}
            </Button>
        </View>
    );
}
