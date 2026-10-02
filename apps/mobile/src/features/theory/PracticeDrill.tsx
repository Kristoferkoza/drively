import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { Check, Circle, CircleDot, X } from 'lucide-react-native';

import {
    Button,
    Card,
    FormError,
    Group,
    Label,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { cn } from '@/lib/cn';
import { feedback } from '@/theme/haptics';
import { useThemeColors } from '@/theme/useThemeColors';

import { Review } from './PracticeReview';
import { type HeaderIdentity, type PracticeMode } from './PracticeScreen';
import { QuestionMedia } from './QuestionMedia';
import {
    type AnswerKey,
    type PracticeAnswerResult,
    type PracticeQuestion,
} from './api';

// One run through a batch. Summary answers everything with no feedback and reviews
// at the end; feedback shows the verdict per answer and drops a cleared question.
// Keyed on the attempt, so a rerun gets a new queue rather than seven setStates.
export function Drill({
    header,
    questions,
    mode,
    shouldDrop,
    offline,
    submit,
    onRestart,
    beyond,
    onFixMistakes,
}: {
    header: HeaderIdentity;
    questions: PracticeQuestion[];
    mode: PracticeMode;
    shouldDrop?: (result: PracticeAnswerResult) => boolean;
    offline: boolean;
    submit: (
        question: PracticeQuestion,
        answer: AnswerKey,
    ) => Promise<PracticeAnswerResult>;
    onRestart: () => void;
    /** Questions the server held back, so the count can name the whole list. */
    beyond: number;
    onFixMistakes?: () => void;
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
            // In feedback mode the button gives up its own buzz so the verdict owns
            // it, which left the one branch that refuses to move on with no
            // reinforcement: a line of text that can sit well below the fold.
            void feedback('reject');
            setError('Wybierz odpowiedź, aby kontynuować.');
            return;
        }
        if (submitting || !current) return;
        setSubmitting(true);
        setError(null);
        try {
            const answer = await submit(current, selected);
            setAnswered((prev) => [...prev, answer]);
            if (mode === 'feedback') {
                // Reinforcement only: the card below says the same thing in
                // words and in colour, so a phone with no motor loses nothing.
                void feedback(answer.isCorrect ? 'confirm' : 'reject');
                setResult(answer); // enter the review phase for this question
            } else {
                advance(false); // summary: straight to the next question
            }
        } catch (cause) {
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się zapisać odpowiedzi. Spróbuj ponownie.',
                }),
            );
        } finally {
            setSubmitting(false);
        }
    };

    if (finished || !current) {
        return (
            <Review
                header={header}
                mode={mode}
                questions={questions}
                answered={answered}
                onRestart={onRestart}
                onFixMistakes={onFixMistakes}
            />
        );
    }

    const reviewing = result !== null;
    const isLast = pos + 1 >= queue.length;

    // Both figures state what they count and nothing more. A feedback drill takes
    // questions out of its queue as they are cleared, so it has no fixed length to
    // be a fraction of; what it can say is how many are still in front.
    const stats =
        mode === 'feedback'
            ? [
                  {
                      label: 'Pozostało',
                      value: beyond
                          ? `${queue.length - pos} z ${queue.length - pos + beyond}`
                          : `${queue.length - pos}`,
                  },
              ]
            : [{ label: 'Pytanie', value: `${pos + 1} z ${queue.length}` }];

    return (
        <>
            <ScreenHeader {...header} stats={stats}>
                {mode === 'summary' && (
                    <DrillProgress
                        done={answered.length}
                        total={queue.length}
                    />
                )}
            </ScreenHeader>

            <View className="gap-3 px-5 pt-5">
                {offline && (
                    <Text className="text-dense text-muted-foreground">
                        Uczysz się z bazy pobranej na telefon. Odpowiedzi
                        czekają na telefonie i trafią do postępu, gdy wróci
                        połączenie.
                    </Text>
                )}
                {current.topic && <Label>{current.topic}</Label>}
                {current.media && <QuestionMedia media={current.media} />}
                <Text weight="bold" className="text-section">
                    {current.text}
                </Text>
            </View>

            {/* The options are one decision with four values, not four
                decisions, so they read as rows under a hairline rather than as
                four bordered pills each carrying the weight of a card. */}
            <Group>
                {current.options.map((option, index) => (
                    <AnswerRow
                        key={option.key}
                        label={option.label}
                        optionKey={option.key}
                        selected={selected === option.key}
                        result={result}
                        disabled={reviewing || submitting}
                        last={index === current.options.length - 1}
                        onPress={() => setSelected(option.key as AnswerKey)}
                    />
                ))}
            </Group>

            <View className="gap-4 px-5 pt-5">
                {reviewing && result && (
                    // The one card, and the one marker, on this screen: the
                    // verdict is what the reader is here for.
                    <Card weight="quiet" marker className="gap-1">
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
                        {result.explanation && (
                            <Text className="text-dense text-foreground">
                                {result.explanation}
                            </Text>
                        )}
                    </Card>
                )}

                {error && <FormError>{error}</FormError>}

                {reviewing && result ? (
                    <Button
                        onPress={() => advance(Boolean(shouldDrop?.(result)))}
                    >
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
        </>
    );
}

// Drawn here rather than with `ProgressBar`, whose track and fill are theme colours
// that vanish on the blue. Only a fixed-length run gets it: a feedback drill
// shortens its own queue, so a denominator here would move while on screen.
function DrillProgress({ done, total }: { done: number; total: number }) {
    const percent =
        total > 0 ? Math.min(100, Math.round((done / total) * 100)) : 0;

    return (
        <View
            className="h-1.5 overflow-hidden rounded-sm bg-primary-foreground/25"
            accessibilityRole="progressbar"
            accessibilityLabel={`Odpowiedzi: ${done} z ${total}`}
        >
            <View
                className="h-full bg-primary-foreground"
                style={{ width: `${percent}%` }}
            />
        </View>
    );
}

// Once a result is in, the row says in words which answer was correct and which was
// picked, so nothing rides on colour alone. Before that the trailing glyph is an
// ordinary radio mark, which makes a selection visible without a tint.
function AnswerRow({
    label,
    optionKey,
    selected,
    result,
    disabled,
    last,
    onPress,
}: {
    label: string;
    optionKey: string;
    selected: boolean;
    result: PracticeAnswerResult | null;
    disabled: boolean;
    last: boolean;
    onPress: () => void;
}) {
    const correct = result?.correctAnswer === optionKey;
    const marks: string[] = [];
    if (result) {
        if (correct) marks.push('Poprawna');
        if (selected) marks.push('Twoja odpowiedź');
    }

    return (
        <Pressable
            onPress={onPress}
            disabled={disabled}
            accessibilityRole="button"
            accessibilityState={{ selected, disabled }}
            className={cn(
                // 56 dp, comfortably over the 44 dp floor: a mistap here costs
                // the question.
                'min-h-[56px] flex-row items-center gap-3 px-5 py-3',
                !last && 'border-b border-border',
                !disabled && 'active:bg-muted',
                !result && selected && 'bg-primary/10',
                result && correct && 'bg-success/10',
                result && selected && !correct && 'bg-destructive/10',
            )}
        >
            <View className="flex-1 gap-0.5">
                <Text className="text-dense">{label}</Text>
                {marks.length > 0 && (
                    <Text
                        className={cn(
                            'text-caption',
                            correct ? 'text-success' : 'text-destructive',
                        )}
                    >
                        {marks.join(' · ')}
                    </Text>
                )}
            </View>
            <AnswerGlyph
                graded={result !== null}
                correct={correct}
                selected={selected}
            />
        </Pressable>
    );
}

/** The bare mark at the end of an option row, never on a tinted disc. */
function AnswerGlyph({
    graded,
    correct,
    selected,
}: {
    graded: boolean;
    correct: boolean;
    selected: boolean;
}) {
    const colors = useThemeColors();

    if (!graded) {
        return selected ? (
            <CircleDot size={18} color={colors.primary} aria-hidden />
        ) : (
            <Circle size={18} color={colors['muted-foreground']} aria-hidden />
        );
    }
    if (correct) return <Check size={18} color={colors.success} aria-hidden />;
    if (selected) return <X size={18} color={colors.destructive} aria-hidden />;
    return null;
}
