import { View } from 'react-native';

import { Button, Group, ScreenHeader, Text } from '@/components/ui';
import { cn } from '@/lib/cn';

import type { HeaderIdentity, PracticeMode } from './PracticeScreen';
import type { PracticeAnswerResult, PracticeQuestion } from './api';

// The score counts the results the grader called correct and states them against
// the answers actually given, never against the size of the batch. Only summary
// mode lists the run afterwards, because it is the mode that said nothing at the time.
export function Review({
    header,
    mode,
    questions,
    answered,
    onRestart,
    onFixMistakes,
}: {
    header: HeaderIdentity;
    mode: PracticeMode;
    questions: PracticeQuestion[];
    answered: PracticeAnswerResult[];
    onRestart: () => void;
    /** Offered after a wrong answer, where "Twoje błędy" now holds it. */
    onFixMistakes?: () => void;
}) {
    const correct = answered.filter((answer) => answer.isCorrect).length;

    return (
        <>
            <ScreenHeader
                {...header}
                // The state the screen is in, said before its name, because
                // "Szybka powtórka" alone does not tell you it is over.
                eyebrow="Ukończono"
                stats={[
                    {
                        label: 'Poprawne',
                        value: `${correct} z ${answered.length}`,
                    },
                ]}
            />

            {mode === 'summary' && answered.length > 0 && (
                <Group title="Twoje odpowiedzi">
                    {answered.map((answer, index) => (
                        <ReviewRow
                            key={`${answer.sourceQuestionId}-${index}`}
                            index={index}
                            answer={answer}
                            question={questions.find(
                                (item) =>
                                    item.sourceQuestionId ===
                                    answer.sourceQuestionId,
                            )}
                            last={index === answered.length - 1}
                        />
                    ))}
                </Group>
            )}

            <View className="gap-3 px-5 pt-5">
                {onFixMistakes && correct < answered.length && (
                    <Button onPress={onFixMistakes}>Popraw błędy</Button>
                )}
                <Button variant="outline" onPress={onRestart}>
                    Jeszcze raz
                </Button>
            </View>
        </>
    );
}

// With the question text and both option labels, because a bare verdict asks
// the reader to remember what question three was, and which of four answers
// they picked, ten questions later.
function ReviewRow({
    index,
    answer,
    question,
    last,
}: {
    index: number;
    answer: PracticeAnswerResult;
    question?: PracticeQuestion;
    last: boolean;
}) {
    const optionLabel = (key: string) =>
        question?.options.find((option) => option.key === key)?.label ?? key;

    return (
        <View
            className={cn('gap-1 px-5 py-3', !last && 'border-b border-border')}
        >
            <View className="flex-row items-start justify-between gap-3">
                <Text className="flex-1 text-dense">
                    {question
                        ? `${index + 1}. ${question.text}`
                        : `Pytanie ${index + 1}`}
                </Text>
                <Text
                    weight="bold"
                    className={cn(
                        'text-dense',
                        answer.isCorrect ? 'text-success' : 'text-destructive',
                    )}
                >
                    {answer.isCorrect ? 'Dobrze' : 'Źle'}
                </Text>
            </View>
            <Text className="text-caption text-muted-foreground">
                {`Twoja odpowiedź: ${optionLabel(answer.selectedAnswer)}`}
            </Text>
            {!answer.isCorrect && (
                <Text className="text-caption text-muted-foreground">
                    {`Poprawna: ${optionLabel(answer.correctAnswer)}`}
                </Text>
            )}
            {answer.explanation && (
                <Text className="text-caption text-muted-foreground">
                    {answer.explanation}
                </Text>
            )}
        </View>
    );
}
