import { useEffect, useMemo } from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleX, CloudOff, type LucideIcon } from 'lucide-react-native';

import {
    Button,
    Card,
    EmptyState,
    Group,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { ExamResultView } from '@/features/theory/ExamResultView';
import { ExamRunner } from '@/features/theory/ExamRunner';
import {
    DEFAULT_LICENSE_CATEGORY,
    fetchTheoryAccess,
} from '@/features/theory/api';
import { onlineExamEngine } from '@/features/theory/examEngine';
import { type OfflineCatalog } from '@/features/theory/offline/catalog';
import {
    offlineExamEngine,
    salvageOfflineExam,
} from '@/features/theory/offline/examEngine';
import { useOfflineStudy } from '@/features/theory/offline/useOfflineStudy';
import { useExamSession } from '@/features/theory/useExamSession';
import { NetworkError } from '@/lib/api/client';
import { cn } from '@/lib/cn';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

/**
 * The exam the state actually sets: 32 questions, 25 minutes, 68 points out of
 * 74 to pass (`apps/theory/constants.py`).
 *
 * Online there is nothing to ask before a session exists, so these stand in
 * until one does. Offline the downloaded package carries the ministry's own
 * rules and they are read from it instead. Whatever the attempt is finally
 * scored against arrives on the result and is never recomputed here.
 */
const WORD_EXAM = {
    questions: 32,
    minutes: 25,
    passScore: 68,
    maxScore: 74,
};

/**
 * The mock state exam: the screen a learner opens to decide whether to spend
 * the next twenty-five minutes on it, and then to sit it.
 *
 * The question it has to answer first is "what am I in for, and may I start
 * now". The blueprint is three numbers, so it goes on the plate where three
 * numbers can be scanned instead of being read out of a muted paragraph, and
 * the one thing that can stop the exam (today's free attempt) is a row with a
 * count in it. Everything under the plate is quieter than the button.
 *
 * The screen has four faces and only one of them is the start screen: a
 * restore in flight, an exam under way, a finished attempt, and the invitation
 * to begin. The exam and the result get the screen to themselves, without the
 * blue header: in those two the object is the question in hand and the score,
 * and both already name themselves.
 */
export default function ExamScreen() {
    const params = useLocalSearchParams<{ licenseCategory?: string }>();
    const code = params.licenseCategory || DEFAULT_LICENSE_CATEGORY;
    const router = useRouter();
    const queryClient = useQueryClient();

    const accessQuery = useQuery({
        queryKey: ['theory', 'access'],
        queryFn: fetchTheoryAccess,
    });
    useAuthErrorSignOut(accessQuery.error);
    const access = accessQuery.data;
    const hasAccess = access?.hasTheoryAccess ?? false;
    // The web caps the displayed free count at one mock exam per day, and the
    // hub prints the same fraction from the same two fields, so the number on
    // the row that starts the exam and the number on the row that announces it
    // cannot disagree.
    const freeRemaining = Math.min(
        access?.freeExamAttemptsRemainingToday ?? 0,
        1,
    );
    const freePerDay = Math.max(access?.freeExamAttemptsPerDay ?? 1, 1);

    // With no server to ask, the downloaded package runs the exam: it carries
    // the blueprint, the clocks and the questions. The daily free limit is a
    // server-side count, so it plays no part here.
    const disconnected = accessQuery.error instanceof NetworkError;
    const study = useOfflineStudy(code, disconnected);
    const offlineCatalog = study.catalog;
    const engine = useMemo(
        () =>
            offlineCatalog
                ? offlineExamEngine(offlineCatalog)
                : onlineExamEngine(code),
        [offlineCatalog, code],
    );
    const offline = offlineCatalog !== null;
    const canStart = offline ? true : (access?.canCreateExamSession ?? false);

    const exam = useExamSession(engine);

    // A package that exists but may not be used means the paid period ended, or
    // the clock was moved back, while an exam was still open. Answers already
    // given are sitting on this device with no screen able to reach them, so
    // they go to the queue and count as soon as access is back.
    useEffect(() => {
        if (disconnected && study.state && !study.catalog) {
            salvageOfflineExam(code);
        }
    }, [disconnected, study.state, study.catalog, code]);

    // Starting/finishing an exam shifts the free limit, progress, and history,
    // refresh the hub queries on leave.
    useEffect(
        () => () => {
            queryClient.invalidateQueries({ queryKey: ['theory', 'summary'] });
            queryClient.invalidateQueries({ queryKey: ['theory', 'attempts'] });
            queryClient.invalidateQueries({ queryKey: ['theory', 'access'] });
        },
        [queryClient],
    );

    // The plate is drawn from a route param rather than from something the
    // server confirmed, so a deep link carrying junk would paint a junk sign.
    // A licence category is at most three characters ("C+E"); anything longer
    // gets no plate at all, because a plate that means nothing is worse than
    // none (historia guards the same thing by trusting only a confirmed code).
    const plate = code.length <= 3 ? code.toUpperCase() : undefined;
    const blueprint = examBlueprint(offlineCatalog);
    const headerStats = [
        { label: 'Pytania', value: String(blueprint.questions) },
        { label: 'Czas', value: `${blueprint.minutes} min` },
        {
            label: 'Próg',
            value: `${blueprint.passScore}/${blueprint.maxScore} pkt`,
        },
    ];
    // Only a limit the server actually reported gets to rename the button. An
    // access check that never landed used to rename it too, so a broken
    // endpoint told the learner they had used up an attempt they never took.
    const startLabel =
        canStart || !access
            ? 'Rozpocznij egzamin'
            : 'Limit na dziś wykorzystany';

    return (
        <Screen
            scroll
            // Neither edge needs guarding here: the native bar owns the top
            // inset, and this route is still nested inside the Teoria tab, so
            // the bottom tab bar is on screen and already owns the bottom one.
            // `['bottom']` added it a second time, inside the space the tab
            // bar had already excluded, and rendered a stray band of
            // background colour just above the bar.
            edges={[]}
            className="pb-6"
            // The gesture somebody makes after paying in the web panel, or
            // after walking out of the metro: both change the same answer. Not
            // while an exam is on screen, where the pull would refetch
            // something the exam does not read.
            onRefresh={
                exam.state === 'idle' ? () => accessQuery.refetch() : undefined
            }
        >
            <Stack.Screen
                // `teoria/_layout.tsx` hides the header for the hub, which
                // draws its own. A pushed screen has to ask for it back, or it
                // opens with no title, no back arrow and its first line under
                // the status bar, which is exactly how this one opened.
                options={{ headerShown: true, title: 'Egzamin próbny' }}
            />
            {renderContent()}
        </Screen>
    );

    function renderContent() {
        if (exam.state === 'running' && exam.session) {
            return (
                <View className="px-5 pt-5">
                    <ExamRunner
                        session={exam.session}
                        phase={exam.phase}
                        questionRemaining={exam.questionRemaining}
                        globalRemaining={exam.globalRemaining}
                        submitting={exam.submitting}
                        onSubmit={exam.submitAnswer}
                        onFinish={exam.finish}
                    />
                </View>
            );
        }

        if (exam.state === 'done' && exam.session) {
            return (
                <View className="gap-4 px-5 pt-5">
                    {/* Neither note is marked: the result below is the object
                        of this face of the screen and it wears no marker, so
                        nothing above it may steal one. */}
                    {exam.error && (
                        <Note icon={CircleX} tone="destructive">
                            {exam.error}
                        </Note>
                    )}
                    {offline && (
                        <Note icon={CloudOff}>
                            Wynik policzony na telefonie. Do historii egzaminów
                            trafi przeliczenie serwera, gdy wróci połączenie.
                        </Note>
                    )}
                    <ExamResultView
                        session={exam.session}
                        canStart={canStart}
                        starting={exam.starting}
                        onRestart={exam.start}
                    />
                </View>
            );
        }

        const waiting = exam.state === 'loading';
        // A network failure is the offline story below, not a retry button
        // that will not work in the metro. Anything else means nobody can say
        // whether this exam may start, and that is worth stopping for.
        const accessBroken = !!accessQuery.error && !disconnected;

        return (
            <>
                <ScreenHeader
                    plate={plate}
                    eyebrow={plate ? `Kategoria ${plate}` : 'Teoria'}
                    title="Egzamin próbny"
                    stats={headerStats}
                />

                {/* The group below runs edge to edge and the empty state brings
                    its own inset, so the gutter is given back in exactly the
                    two states that have no container of their own. */}
                <View className={cn((waiting || accessBroken) && 'px-5 pt-5')}>
                    <QueryState
                        isLoading={waiting}
                        isError={accessBroken}
                        onRetry={() => void accessQuery.refetch()}
                        errorText="Nie udało się sprawdzić dostępu do egzaminów."
                        skeleton="detail"
                        loadingLabel="Sprawdzam, czy masz rozpoczęty egzamin"
                    >
                        {disconnected && !offline
                            ? renderDisconnected()
                            : renderStart()}
                    </QueryState>
                </View>
            </>
        );
    }

    /** The invitation: what the exam is, what can stop it, and the button. */
    function renderStart() {
        return (
            <>
                {offline && (
                    <View className="px-5 pt-5">
                        {/* The exception, and the only card on this face of
                            the screen: everything below reads exactly as it
                            does online, and this is the one line saying the
                            exam is not being run by the server. */}
                        <Note icon={CloudOff} marker={!exam.error}>
                            Bez połączenia. Pytania pochodzą z bazy pobranej na
                            telefon, wynik policzy telefon, a do historii trafi
                            przeliczenie serwera, gdy połączenie wróci.
                        </Note>
                    </View>
                )}

                <Group title="Zanim zaczniesz">
                    {/* Only with an answer in hand: an access call still in
                        flight must not be reported as "no subscription"
                        (L26-MOB-B04 read the other way round). Offline the
                        free daily limit is a server-side count and decides
                        nothing, so there is nothing to state. */}
                    {access && !offline ? (
                        hasAccess ? (
                            <Row label="Podejścia dziś" value="Bez limitu" />
                        ) : (
                            <Row
                                label="Darmowe podejścia dziś"
                                value={`${freeRemaining} z ${freePerDay}`}
                                hint={
                                    freeRemaining === 0
                                        ? 'limit wyczerpany'
                                        : undefined
                                }
                                danger={freeRemaining === 0}
                            />
                        )
                    ) : null}
                    {/* The two rules that change what a learner does, and the
                        reason the paragraph existed at all: the clock runs per
                        question, and silence is scored as a wrong answer, so
                        guessing beats leaving one out. */}
                    <Row label="Limit czasu" value="Osobny na każde pytanie" />
                    <Row
                        label="Brak odpowiedzi"
                        value="Liczy się jako błędna"
                        last
                    />
                </Group>

                <View className="gap-3 px-5 pt-5">
                    {/* Beside the button it belongs to, wearing the marker,
                        because it is the one thing on the screen to act on. */}
                    {exam.error && (
                        <Note icon={CircleX} tone="destructive" marker>
                            {exam.error}
                        </Note>
                    )}
                    <Button
                        onPress={exam.start}
                        loading={exam.starting || accessQuery.isLoading}
                        disabled={!canStart}
                    >
                        {startLabel}
                    </Button>
                </View>
            </>
        );
    }

    /**
     * No server and nothing usable on the phone.
     *
     * It used to name the screen that fixes this and leave the learner to go
     * and find it, which on a phone with no network is the least helpful
     * moment to be sent looking. Both ways out are buttons now: ask the
     * network again, or go and download the questions.
     */
    function renderDisconnected() {
        return (
            <EmptyState
                icon={CloudOff}
                title="Brak połączenia"
                description={
                    study.state
                        ? 'Pobrana baza nie może być teraz użyta. Połącz się z internetem, żeby potwierdzić dostęp.'
                        : 'Egzamin próbny wymaga połączenia albo bazy pobranej w „Nauka bez internetu”.'
                }
                action={
                    <View className="gap-2">
                        <Button
                            variant="outline"
                            onPress={() => void accessQuery.refetch()}
                        >
                            Spróbuj ponownie
                        </Button>
                        {!study.state && (
                            <Button
                                variant="ghost"
                                onPress={() =>
                                    router.push({
                                        pathname: '/teoria/offline',
                                        params: { licenseCategory: code },
                                    })
                                }
                            >
                                Pobierz bazę pytań
                            </Button>
                        )}
                    </View>
                }
            />
        );
    }
}

/**
 * The three numbers that decide whether somebody starts an exam now.
 *
 * The downloaded package carries the ministry's own rules, so offline they are
 * read from it rather than repeated here: a package drawn against a different
 * blueprint would otherwise be described by numbers that are not its own.
 */
function examBlueprint(catalog: OfflineCatalog | null) {
    const rules = catalog?.exam;
    if (!rules) {
        return WORD_EXAM;
    }
    return {
        questions: rules.blueprint.reduce(
            (total, entry) => total + entry.count,
            0,
        ),
        minutes: Math.round(rules.totalSeconds / 60),
        passScore: rules.passScore,
        maxScore: rules.blueprint.reduce(
            (total, entry) => total + entry.count * entry.points,
            0,
        ),
    };
}

/**
 * A short message with a shape of its own.
 *
 * This screen has three different things to say (a start that failed, an exam
 * running off the downloaded package, a result computed on the phone) and all
 * three used to be plain sentences in the flow, so nothing told them apart.
 * The glyph and the tone do that; the words still carry the meaning on their
 * own, because colour never carries a state here (DESIGN.md section 5).
 *
 * Local on purpose: `teoria/offline.tsx` grew the same shape, and lifting one
 * component out of two is a change to `components/ui` that this screen does
 * not own.
 */
function Note({
    icon: Icon,
    tone = 'muted',
    marker = false,
    children,
}: {
    icon: LucideIcon;
    tone?: 'muted' | 'destructive';
    /** At most one card per view wears it, the one to act on first. */
    marker?: boolean;
    children: string;
}) {
    const colors = useThemeColors();
    const destructive = tone === 'destructive';

    return (
        <Card
            weight="quiet"
            marker={marker}
            className="flex-row items-start gap-3"
        >
            <View className="mt-0.5">
                <Icon
                    size={18}
                    color={
                        destructive
                            ? colors.destructive
                            : colors['muted-foreground']
                    }
                    aria-hidden
                />
            </View>
            <Text
                className={cn(
                    'flex-1 text-dense',
                    destructive && 'text-destructive',
                )}
            >
                {children}
            </Text>
        </Card>
    );
}
