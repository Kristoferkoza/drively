import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Check, X } from 'lucide-react-native';

import { Button, Card, Heading, Text } from '@/components/ui';
import { useThemeColors } from '@/theme/useThemeColors';

import { QuestionMedia } from './QuestionMedia';
import {
    type AnswerKey,
    type PracticeAnswerResult,
    type PracticeQuestion,
} from './api';

type Mode = 'summary' | 'feedback';

// One shared quiz flow for every practice mode (mirrors the web
// useTheoryPracticeFlow). Two behaviours:
//  - 'summary'  : answer all questions with no per-question feedback, then a
//                 final review of every answer (Szybka powtórka).
//  - 'feedback' : show correct/incorrect + explanation after each answer;
//                 `shouldDrop` removes a question from the queue on "next"
//                 (e.g. a mistake cleared once answered correctly).
export function PracticeQuiz({
    questions,
    submit,
    mode,
    shouldDrop,
    onRestart,
}: {
    questions: PracticeQuestion[];
    submit: (
        question: PracticeQuestion,
        answer: AnswerKey,
    ) => Promise<PracticeAnswerResult>;
    mode: Mode;
    shouldDrop?: (result: PracticeAnswerResult) => boolean;
    onRestart: () => void;
}) {
    const [queue, setQueue] = useState(questions);
    const [pos, setPos] = useState(0);
    const [selected, setSelected] = useState<AnswerKey | null>(null);
    const [result, setResult] = useState<PracticeAnswerResult | null>(null);
    const [answered, setAnswered] = useState<PracticeAnswerResult[]>([]);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [finished, setFinished] = useState(false);

    const current = queue[pos];

    const advance = (dropCurrent: boolean) => {
        const nextQueue = dropCurrent
            ? queue.filter((_, index) => index !== pos)
            : queue;
        const nextPos = dropCurrent ? pos : pos + 1;
        setQueue(nextQueue);
        if (nextPos >= nextQueue.length) setFinished(true);
        else setPos(nextPos);
        setSelected(null);
        setResult(null);
        setError(null);
    };

    const onSubmit = async () => {
        if (!selected) {
            setError('Wybierz odpowiedź, aby kontynuować.');
            return;
        }
        if (submitting) return;
        setSubmitting(true);
        setError(null);
        try {
            const answer = await submit(current, selected);
            setAnswered((prev) => [...prev, answer]);
            if (mode === 'feedback') {
                setResult(answer); // enter the review phase for this question
            } else {
                advance(false); // summary: straight to the next question
            }
        } catch {
            setError('Nie udało się zapisać odpowiedzi. Spróbuj ponownie.');
        } finally {
            setSubmitting(false);
        }
    };

    if (finished) {
        return (
            <QuizFinished
                mode={mode}
                answered={answered}
                onRestart={onRestart}
            />
        );
    }

    const reviewing = result !== null;
    const isLast = pos + 1 >= queue.length;
    const total = queue.length;

    return (
        <View className="gap-4">
            <Text className="text-sm text-muted-foreground">
                {mode === 'feedback'
                    ? `Pozostało pytań: ${total}`
                    : `Pytanie ${pos + 1} z ${total}`}
            </Text>

            <Card className="gap-3">
                {current.topic ? (
                    <Text className="text-xs text-muted-foreground">
                        {current.topic}
                    </Text>
                ) : null}
                {current.media ? <QuestionMedia media={current.media} /> : null}
                <Text weight="bold" className="text-base">
                    {current.text}
                </Text>

                <View className="gap-2">
                    {current.options.map((option) => (
                        <AnswerOption
                            key={option.key}
                            label={option.label}
                            optionKey={option.key}
                            selected={selected === option.key}
                            result={result}
                            disabled={reviewing || submitting}
                            onPress={() => setSelected(option.key as AnswerKey)}
                        />
                    ))}
                </View>
            </Card>

            {reviewing && result ? (
                <Card
                    className={
                        result.isCorrect
                            ? 'gap-1 bg-success/10'
                            : 'gap-1 bg-destructive/10'
                    }
                >
                    <Text
                        weight="bold"
                        className={
                            result.isCorrect
                                ? 'text-success'
                                : 'text-destructive'
                        }
                    >
                        {result.isCorrect
                            ? 'Poprawna odpowiedź'
                            : 'Błędna odpowiedź'}
                    </Text>
                    {result.explanation ? (
                        <Text className="text-sm text-foreground">
                            {result.explanation}
                        </Text>
                    ) : null}
                </Card>
            ) : null}

            {error ? (
                <Text className="text-sm text-destructive">{error}</Text>
            ) : null}

            {reviewing && result ? (
                <Button onPress={() => advance(Boolean(shouldDrop?.(result)))}>
                    {isLast ? 'Zakończ' : 'Następne pytanie'}
                </Button>
            ) : (
                <Button onPress={onSubmit} loading={submitting}>
                    {mode === 'feedback'
                        ? 'Sprawdź'
                        : isLast
                          ? 'Zakończ'
                          : 'Dalej'}
                </Button>
            )}
        </View>
    );
}

function AnswerOption({
    label,
    optionKey,
    selected,
    result,
    disabled,
    onPress,
}: {
    label: string;
    optionKey: string;
    selected: boolean;
    result: PracticeAnswerResult | null;
    disabled: boolean;
    onPress: () => void;
}) {
    const colors = useThemeColors();

    // Review colouring once a result is in: the correct option turns green, the
    // user's wrong pick turns red, the rest stay muted.
    let container = selected
        ? 'border-primary bg-primary/10'
        : 'border-border bg-surface';
    let icon: 'check' | 'x' | null = null;
    if (result) {
        if (optionKey === result.correctAnswer) {
            container = 'border-success bg-success/10';
            icon = 'check';
        } else if (selected) {
            container = 'border-destructive bg-destructive/10';
            icon = 'x';
        } else {
            container = 'border-border';
        }
    }

    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            className={`flex-row items-center justify-between rounded-lg border px-4 py-3 ${container}`}
        >
            <Text className="flex-1 text-sm">{label}</Text>
            {icon === 'check' ? (
                <Check size={18} color={colors.success} />
            ) : icon === 'x' ? (
                <X size={18} color={colors.destructive} />
            ) : null}
        </Pressable>
    );
}

function QuizFinished({
    mode,
    answered,
    onRestart,
}: {
    mode: Mode;
    answered: PracticeAnswerResult[];
    onRestart: () => void;
}) {
    const correct = answered.filter((a) => a.isCorrect).length;
    return (
        <View className="gap-4">
            <Card className="gap-2">
                <Heading className="text-xl">Ukończono</Heading>
                <Text className="text-sm text-muted-foreground">
                    Poprawne odpowiedzi: {correct}/{answered.length}
                </Text>
            </Card>

            {mode === 'summary'
                ? answered.map((answer, index) => (
                      <Card
                          key={`${answer.sourceQuestionId}-${index}`}
                          className="gap-1"
                      >
                          <View className="flex-row items-center justify-between">
                              <Text weight="bold" className="text-sm">
                                  Pytanie {index + 1}
                              </Text>
                              <Text
                                  weight="bold"
                                  className={
                                      answer.isCorrect
                                          ? 'text-sm text-success'
                                          : 'text-sm text-destructive'
                                  }
                              >
                                  {answer.isCorrect ? 'Dobrze' : 'Źle'}
                              </Text>
                          </View>
                          {answer.explanation ? (
                              <Text className="text-sm text-muted-foreground">
                                  {answer.explanation}
                              </Text>
                          ) : null}
                      </Card>
                  ))
                : null}

            <Button variant="outline" onPress={onRestart}>
                Jeszcze raz
            </Button>
        </View>
    );
}
