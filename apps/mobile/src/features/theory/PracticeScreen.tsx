import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
    Check,
    Circle,
    CircleDot,
    CloudOff,
    Lock,
    X,
    type LucideIcon,
} from 'lucide-react-native';

import {
    Button,
    Card,
    EmptyState,
    Group,
    Label,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { NetworkError } from '@/lib/api/client';
import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { feedback } from '@/theme/haptics';
import { useThemeColors } from '@/theme/useThemeColors';

import { QuestionMedia } from './QuestionMedia';
import {
    DEFAULT_LICENSE_CATEGORY,
    fetchLicenseCategories,
    fetchTheoryAccess,
    type AnswerKey,
    type PracticeAnswerResult,
    type PracticeQuestion,
} from './api';
import type { OfflineCatalog, OfflineQuestion } from './offline/catalog';
import { recordOfflineAnswer } from './offline/outbox';
import { useOfflineStudy } from './offline/useOfflineStudy';

/** Where this run's questions and grading come from: the server or the download. */
type PracticeSource = {
    offline: boolean;
    fetch: (licenseCategory: string) => Promise<PracticeQuestion[]>;
    submit: (
        question: PracticeQuestion,
        answer: AnswerKey,
        licenseCategory: string,
    ) => Promise<PracticeAnswerResult>;
};

type PracticeMode = 'summary' | 'feedback';

/**
 * What every state of this screen writes on the Tablica, drill numbers aside.
 * Resolved once by the screen and handed down, so the header does not change
 * shape between the paywall, the drill and the closing review.
 */
type HeaderIdentity = {
    plate?: string;
    eyebrow?: string;
    title: string;
};

const isFromDownload = (
    question: PracticeQuestion,
): question is OfflineQuestion => 'correctAnswer' in question;

// The shell every practice mode runs in. All three endpoints require an active
// subscription, so the gate is checked before fetching rather than by taking a
// 403. A mode that can be studied from the downloaded catalog passes
// `drawOffline`, and then the draw replaces the fetch and the answers are
// graded on the device, so questions and grading come from the same place.
export function PracticeScreen({
    title,
    mode,
    shouldDrop,
    queryKeyPart,
    fetchQuestions,
    submitAnswer,
    drawOffline,
    emptyIcon,
    emptyTitle,
    emptyDescription,
}: {
    title: string;
    mode: PracticeMode;
    shouldDrop?: (result: PracticeAnswerResult) => boolean;
    queryKeyPart: string;
    fetchQuestions: (licenseCategory: string) => Promise<PracticeQuestion[]>;
    submitAnswer: (
        sourceQuestionId: string,
        answer: AnswerKey,
        licenseCategory: string,
    ) => Promise<PracticeAnswerResult>;
    drawOffline?: (catalog: OfflineCatalog) => OfflineQuestion[];
    emptyIcon: LucideIcon;
    emptyTitle: string;
    emptyDescription: string;
}) {
    const params = useLocalSearchParams<{ licenseCategory?: string }>();
    // The code is a cache key and it is also what the request carries, and the
    // backend upper-cases it before it looks the category up, so a link written
    // "b" would otherwise fetch the same batch a second time under a key
    // nothing else reads, and would miss a download stored under "B".
    // `historia.tsx` normalises the same param for the same reason.
    const code =
        params.licenseCategory?.trim().toUpperCase() ||
        DEFAULT_LICENSE_CATEGORY;
    const queryClient = useQueryClient();
    const [attempt, setAttempt] = useState(0);

    const accessQuery = useQuery({
        queryKey: ['theory', 'access'],
        queryFn: fetchTheoryAccess,
    });
    const hasAccess = accessQuery.data?.hasTheoryAccess ?? false;

    // The plate carries a licence category or nothing: a sign standing for
    // nothing asks the reader to work out what it means. The route param is a
    // string anybody can type, so it only reaches the sign once the server has
    // named it as a category. The hub asks for this list under the same key, so
    // arriving from it costs no request.
    const categoriesQuery = useQuery({
        queryKey: ['theory', 'categories'],
        queryFn: fetchLicenseCategories,
    });
    const category = categoriesQuery.data?.find((item) => item.code === code);
    const header: HeaderIdentity = {
        plate: category?.code,
        eyebrow: category?.name,
        title,
    };

    // An unreachable server is the one error this screen can answer itself.
    const disconnected = accessQuery.error instanceof NetworkError;
    const study = useOfflineStudy(code, disconnected);
    const offlineCatalog = study.catalog;

    // One pair of functions either way, so the query and the drill below never
    // learn where the questions came from.
    const source = useMemo<PracticeSource>(() => {
        if (!offlineCatalog || !drawOffline) {
            return {
                offline: false,
                fetch: fetchQuestions,
                submit: (question, answer, licenseCategory) =>
                    submitAnswer(
                        question.sourceQuestionId,
                        answer,
                        licenseCategory,
                    ),
            };
        }
        return {
            offline: true,
            fetch: async () => drawOffline(offlineCatalog),
            // The question carries its own correct answer once it comes from the
            // download, so grading is the object in hand rather than a second
            // lookup through two thousand entries. Queueing happens in the same
            // step: a result shown but never recorded is the bug this replaces.
            submit: async (question, answer) => {
                if (!isFromDownload(question)) {
                    throw new Error(
                        `Question ${question.sourceQuestionId} did not come from the download.`,
                    );
                }
                return recordOfflineAnswer(
                    offlineCatalog.licenseCategory,
                    question,
                    answer,
                );
            },
        };
    }, [offlineCatalog, drawOffline, fetchQuestions, submitAnswer]);

    // `attempt` is part of the key so "Jeszcze raz" refetches a fresh batch and
    // remounts the drill.
    const questionsEnabled =
        source.offline || (accessQuery.isSuccess && hasAccess);
    const questionsQuery = useQuery({
        queryKey: ['theory', queryKeyPart, code, attempt, source.offline],
        queryFn: () => source.fetch(code),
        enabled: questionsEnabled,
    });

    // The app-wide session rule, which the rest of this tab already follows. A
    // 401 is re-thrown by `fetchTheoryAccess` (only gate statuses fall back to
    // locked access), so without this an expired session landed in `!hasAccess`
    // and was sold to the learner as a missing subscription, on the screen next
    // to a hub that had already signed them out.
    useAuthErrorSignOut(accessQuery.error ?? questionsQuery.error);

    // Answering shifts progress / mistake counts, so refresh the hub on leave.
    useEffect(
        () => () => {
            queryClient.invalidateQueries({ queryKey: ['theory', 'summary'] });
        },
        [queryClient],
    );

    const questions = questionsQuery.data ?? [];
    const drilling = questions.length > 0;

    // A refetch flips `isFetching`, never `isLoading`, so gating the wait on
    // the latter left both retry buttons below with nothing to show until the
    // answer itself changed. The drill is excluded on purpose: a background
    // refetch must not take a half-answered question off the screen.
    const waiting =
        !drilling &&
        (accessQuery.isFetching ||
            (questionsEnabled && questionsQuery.isFetching));

    // The pull gesture asks for exactly what the retry buttons ask for: the
    // gate, plus the batch behind it once the gate has let us through. Asking
    // a disabled query to refetch fires the request the paywall just refused.
    const reload = () =>
        Promise.all([
            accessQuery.refetch(),
            questionsEnabled ? questionsQuery.refetch() : undefined,
        ]);

    // Rendered as function calls (not <Content/>) so no nested component type
    // is created on every render, which would drop the keyed drill's state.
    return (
        <Screen
            scroll
            // Neither edge needs guarding: the native header claims the top
            // inset and the tab bar reserves the bottom one. Guarding here
            // added the bottom inset a second time, inside the area the tab
            // bar had already excluded, and pinched the button against it.
            edges={[]}
            className="pb-8"
            // Off while a drill is on screen: pulling would either interrupt an
            // answer in progress or replace a finished run behind the reader,
            // and "Jeszcze raz" is how a fresh batch is asked for.
            onRefresh={drilling ? undefined : reload}
        >
            {/* `teoria/_layout.tsx` hides the header for every screen in the
                stack, so a pushed screen arrives with no title and no back
                arrow. This one asks for its own, the way `teoria/offline.tsx`
                does. */}
            <Stack.Screen options={{ headerShown: true, title }} />
            {renderBody()}
        </Screen>
    );

    function withHeader(children: ReactNode) {
        return (
            <>
                {/* No stats: nothing here has a number the server has given
                    yet, and the most authoritative place on the screen is the
                    worst place to guess one. */}
                <ScreenHeader {...header} />
                <View className="px-5 pt-5">{children}</View>
            </>
        );
    }

    function renderBody() {
        if (!waiting) {
            const stop = renderStop();
            if (stop) return withHeader(stop);
        }

        if (waiting || questionsQuery.error || !drilling) {
            return withHeader(
                <QueryState
                    isLoading={waiting}
                    isError={!!questionsQuery.error}
                    onRetry={() => void questionsQuery.refetch()}
                    errorText="Nie udało się wczytać pytań."
                    skeleton="detail"
                    loadingLabel="Wczytuję pytania"
                >
                    <EmptyState
                        icon={emptyIcon}
                        title={emptyTitle}
                        description={emptyDescription}
                    />
                </QueryState>,
            );
        }

        return (
            <Drill
                key={attempt}
                header={header}
                questions={questions}
                mode={mode}
                shouldDrop={shouldDrop}
                offline={source.offline}
                submit={(question, answer) =>
                    source.submit(question, answer, code)
                }
                onRestart={() => setAttempt((value) => value + 1)}
            />
        );
    }

    /** The two answers that end the screen before any question is drawn. */
    function renderStop() {
        if (disconnected && !source.offline) {
            return (
                <EmptyState
                    icon={CloudOff}
                    title="Brak połączenia"
                    description={
                        study.state
                            ? 'Ta powtórka korzysta z Twoich wyników, więc wymaga połączenia z serwerem.'
                            : 'Pobierz bazę pytań w „Nauka bez internetu”, żeby uczyć się bez zasięgu.'
                    }
                    // The sentence names the download screen and deliberately
                    // does not link to it: that screen asks the server for the
                    // catalog manifest first, and this branch exists because
                    // the server cannot be reached, so the tap would land on an
                    // error every single time.
                    action={
                        <Button
                            variant="outline"
                            size="sm"
                            onPress={() => void accessQuery.refetch()}
                        >
                            Spróbuj ponownie
                        </Button>
                    }
                />
            );
        }

        if (!source.offline && !hasAccess) {
            return (
                <EmptyState
                    icon={Lock}
                    title="Funkcja subskrypcyjna"
                    description={`Nielimitowana nauka teorii wymaga aktywnej subskrypcji. Aktywuj ją w panelu webowym ${BRAND_NAME}.`}
                    action={
                        <Button
                            variant="outline"
                            size="sm"
                            onPress={() => void accessQuery.refetch()}
                        >
                            Sprawdź ponownie
                        </Button>
                    }
                />
            );
        }

        return null;
    }
}

// One run through a batch of questions, mirroring the web practice flow.
// 'summary' answers everything with no feedback and reviews the whole run at
// the end; 'feedback' shows the verdict after each answer, and `shouldDrop`
// takes a cleared question out of the queue. Keyed on the attempt by the screen
// above, so a rerun gets a new queue rather than a reset over seven setStates.
function Drill({
    header,
    questions,
    mode,
    shouldDrop,
    offline,
    submit,
    onRestart,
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
            // In feedback mode the button gives up its own buzz so the verdict
            // owns it, which left the one branch that refuses to move on with
            // no reinforcement at all: a line of text that can sit well below
            // the fold under a long question.
            void feedback('reject');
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
                // Reinforcement only: the card below says the same thing in
                // words and in colour, so a phone with no motor loses nothing.
                void feedback(answer.isCorrect ? 'confirm' : 'reject');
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
            <Review
                header={header}
                mode={mode}
                questions={questions}
                answered={answered}
                onRestart={onRestart}
            />
        );
    }

    const reviewing = result !== null;
    const isLast = pos + 1 >= queue.length;

    // Both figures state what they count and nothing more. A feedback drill
    // takes questions out of its queue as they are cleared, so it has no fixed
    // length to be "3 of 8" of; what it can say exactly is how many are still
    // in front of the reader, this one included.
    const stats =
        mode === 'feedback'
            ? [{ label: 'Pozostało', value: `${queue.length - pos}` }]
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

                {error && (
                    <Text
                        accessibilityRole="alert"
                        className="text-dense text-destructive"
                    >
                        {error}
                    </Text>
                )}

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

// Drawn here rather than with `ProgressBar`, whose track and fill are theme
// colours that vanish on the blue. Only a fixed-length run gets it: a feedback
// drill shortens its own queue as questions are cleared, so a denominator drawn
// here would move while the bar was on screen.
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

// Once a result is in, the row says in words which answer was correct and which
// one was picked, so nothing here rides on colour alone. Before that the
// trailing glyph is an ordinary radio mark, which is what makes a selection
// visible without a tint being the only thing that changed.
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

// The score counts the results the grader called correct and states them
// against the answers actually given, never against the size of the batch,
// which a feedback drill does not get through in one pass. Only summary mode
// lists the run afterwards, because it is the mode that said nothing at the
// time.
function Review({
    header,
    mode,
    questions,
    answered,
    onRestart,
}: {
    header: HeaderIdentity;
    mode: PracticeMode;
    questions: PracticeQuestion[];
    answered: PracticeAnswerResult[];
    onRestart: () => void;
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

            <View className="px-5 pt-5">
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
