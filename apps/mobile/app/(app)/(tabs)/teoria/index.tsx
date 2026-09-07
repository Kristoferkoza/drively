import { useEffect, useState, type ReactNode } from 'react';
import { View, type TextStyle } from 'react-native';
import { useRouter } from 'expo-router';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
    CloudDownload,
    GraduationCap,
    History,
    LayoutGrid,
    Lock,
    RotateCcw,
    Zap,
    type LucideIcon,
} from 'lucide-react-native';

import {
    Group,
    Label,
    NavRow,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
    Tabs,
    Text,
} from '@/components/ui';
import {
    DEFAULT_LICENSE_CATEGORY,
    fetchExamAttempts,
    fetchLicenseCategories,
    fetchTheoryAccess,
    fetchTheorySummary,
    resolveLicenseCategory,
    type ExamAttempt,
    type TheorySummary,
} from '@/features/theory/api';
import { OfflineHub } from '@/features/theory/offline/OfflineHub';
import { fetchCatalogManifest } from '@/features/theory/offline/api';
import { flushOutbox } from '@/features/theory/offline/outbox';
import { applyManifest } from '@/features/theory/offline/sync';
import { useOfflineStudy } from '@/features/theory/offline/useOfflineStudy';
import { NetworkError } from '@/lib/api/client';
import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/date';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

const HISTORY_PREVIEW = 3;

// WORD exam maximum; a best score is only readable against it.
const MAX_EXAM_SCORE = 74;

// Four locked entries, one reason: the paywall says the same thing wherever it
// bites, so it is written once.
const SUBSCRIPTION_HINT = 'Dostępne po aktywacji subskrypcji';

// Scores, counts and dates are scanned down a column rather than read
// (DESIGN.md §5 point 4). `Row` gives this to its value on its own; every
// figure this screen draws itself has to ask for it.
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

/**
 * The theory hub: where a learner drills and finds out whether they would pass
 * the state exam today.
 *
 * The licence category is what every number below is scoped to, so it goes on
 * the plate, with the two figures people open this screen for: how accurate am
 * I, and what is the best I have scored. The share of the question bank already
 * answered rides on the plate underneath, because it belongs to the same
 * object.
 *
 * The title is the screen's own name and the category goes in the eyebrow. The
 * API's `name` is literally "Kategoria B" for eleven of the twelve rows, so as
 * a title it only repeated the plate and left the screen unnamed; in the
 * eyebrow it earns its place, because the plate is hidden from screen readers
 * and this is then the one spoken thing that says which category is on.
 *
 * What stood here before was a progress card and an access card of equal
 * weight, so the four things a learner actually taps started below them, under
 * headings that competed with the screen's own title. Everything that is data
 * now reads as rows, and the only weight left is the header.
 */
export default function TheoryHubScreen() {
    const router = useRouter();
    const [selected, setSelected] = useState<string | null>(null);
    const queryClient = useQueryClient();

    const categoriesQuery = useQuery({
        queryKey: ['theory', 'categories'],
        queryFn: fetchLicenseCategories,
    });
    const categories = categoriesQuery.data ?? [];
    // The picker overrides; until then resolve the default (B) from the list.
    const code =
        selected ??
        (categories.length
            ? resolveLicenseCategory(categories)
            : DEFAULT_LICENSE_CATEGORY);

    const summaryQuery = useQuery({
        queryKey: ['theory', 'summary', code],
        queryFn: () => fetchTheorySummary(code),
        enabled: categoriesQuery.isSuccess,
    });
    const accessQuery = useQuery({
        queryKey: ['theory', 'access'],
        queryFn: fetchTheoryAccess,
    });
    const attemptsQuery = useQuery({
        queryKey: ['theory', 'attempts', code],
        queryFn: () => fetchExamAttempts(code),
        enabled: categoriesQuery.isSuccess,
    });

    useAuthErrorSignOut(
        categoriesQuery.error ??
            summaryQuery.error ??
            accessQuery.error ??
            attemptsQuery.error,
    );

    // The retry button and the pull gesture ask for the same three answers, so
    // both mean exactly what the error message promises.
    const reload = () =>
        Promise.all([
            categoriesQuery.refetch(),
            accessQuery.refetch(),
            summaryQuery.refetch(),
        ]);

    // An unreachable server is not the same failure as a broken one: a phone
    // that already downloaded the catalog can still study, so it gets the
    // offline hub rather than a retry button that will not work in the metro.
    const disconnected =
        categoriesQuery.error instanceof NetworkError ||
        accessQuery.error instanceof NetworkError;
    const study = useOfflineStudy(code, disconnected);

    // A server that answers is the whole trigger the outbox needs. This screen is
    // the way into theory, so emptying the queue here is what carries an answer
    // given with no network into progress and history, with no button for the
    // learner to find and no state for them to understand.
    useEffect(() => {
        if (!accessQuery.isSuccess) return;
        void flushOutbox(code).then((result) => {
            if (result.sent > 0) {
                queryClient.invalidateQueries({ queryKey: ['theory'] });
            }
        });
    }, [accessQuery.isSuccess, code, queryClient]);

    // The manifest is what tells a downloaded package which questions still
    // exist and until when it may be used, and this is where a learner actually
    // comes back. Asking for it only on the download screen meant a withdrawal
    // never reached a phone whose owner had no reason to open that screen again,
    // and the no-contact clock never restarted either. Tens of kilobytes, and an
    // ETag makes the usual answer 304.
    const manifestQuery = useQuery({
        queryKey: ['theory', 'catalog', 'manifest', code],
        queryFn: () => fetchCatalogManifest(code),
        enabled: study.state !== null && accessQuery.isSuccess,
    });

    useEffect(() => {
        if (manifestQuery.data) {
            applyManifest(code, manifestQuery.data);
        }
    }, [code, manifestQuery.data]);

    const summary = summaryQuery.data;
    const attempts = attemptsQuery.data ?? [];
    const preview = attempts.slice(0, HISTORY_PREVIEW);
    // Defaulting to false was the bug: an access call that failed looked exactly
    // like an account that had not paid, so a dead session was rendered as a
    // paywall and the learner had no reason to sign in again (L26-MOB-B04).
    const accessFailed = !!accessQuery.error;
    const access = accessQuery.data;
    const hasAccess = access?.hasTheoryAccess ?? false;
    const mistakesCount = summary?.mistakesCount ?? 0;
    // The web caps the displayed free count at 1 (one free mock exam per day).
    const freeRemaining = Math.min(
        access?.freeExamAttemptsRemainingToday ?? 0,
        1,
    );
    const freePerDay = Math.max(access?.freeExamAttemptsPerDay ?? 1, 1);

    const categoryName = categories.find((item) => item.code === code)?.name;

    return (
        <Screen scroll edges={['top']} className="pb-6" onRefresh={reload}>
            <ScreenHeader
                // A licence category is a letter that means something, which is
                // the only thing the plate is for.
                plate={code}
                eyebrow={categoryName ?? `Kategoria ${code}`}
                title="Teoria"
                stats={
                    summary
                        ? [
                              {
                                  label: 'Skuteczność',
                                  value: `${summary.accuracy}%`,
                              },
                              {
                                  label: 'Najlepszy wynik',
                                  value:
                                      summary.bestExamScore != null
                                          ? `${summary.bestExamScore}/${MAX_EXAM_SCORE}`
                                          : 'brak',
                              },
                          ]
                        : []
                }
            >
                {summary && <QuestionBankProgress summary={summary} />}
            </ScreenHeader>

            {/* Tabs, not chips: picking a category swaps every number and every
                list under it, which is navigation rather than filtering, and
                twelve of them never fit the width. A single category is not a
                question, so there is nothing to ask. */}
            {categories.length > 1 && (
                <Tabs
                    options={categories.map((item) => ({
                        value: item.code,
                        label: item.code,
                        // The backend already sends the full name; the strip
                        // shows the code because twelve names never fit, and
                        // a screen reader has no such constraint.
                        spokenLabel: item.name,
                    }))}
                    value={code}
                    onChange={setSelected}
                />
            )}

            {disconnected && study.state ? (
                // The offline hub brings its own cards and expects a gutter;
                // this screen now runs edge to edge, so the gutter lives here.
                <View className="px-5 pt-5">
                    <OfflineHub
                        licenseCategory={code}
                        study={study}
                        onRetry={() => void reload()}
                    />
                </View>
            ) : (
                // The gutter is for the loading and error states, which have no
                // container of their own; the groups take it back, because a
                // row group's hairlines run the full width of the screen.
                <View className="px-5">
                    <QueryState
                        isLoading={categoriesQuery.isLoading}
                        isError={!!categoriesQuery.error || accessFailed}
                        skeleton="list"
                        loadingLabel="Wczytuję teorię"
                        onRetry={() => void reload()}
                        errorText="Nie udało się wczytać teorii. Sprawdź połączenie i spróbuj ponownie."
                    >
                        <View className="-mx-5">
                            <Group title="Egzamin">
                                <NavRow
                                    icon={GraduationCap}
                                    label="Egzamin próbny"
                                    description="32 pytania · 25 min"
                                    // The daily free limit decides whether the
                                    // exam starts at all, so it belongs on the
                                    // row that starts it. A paid account has no
                                    // limit to report.
                                    trailing={
                                        access && !hasAccess ? (
                                            <Figure>{`${freeRemaining}/${freePerDay} dziś`}</Figure>
                                        ) : undefined
                                    }
                                    onPress={() =>
                                        router.push({
                                            pathname: '/teoria/egzamin',
                                            params: { licenseCategory: code },
                                        })
                                    }
                                    last
                                />
                            </Group>

                            <Group title="Ćwiczenia">
                                <EntryRow
                                    icon={Zap}
                                    label="Szybka powtórka"
                                    description="5 losowych pytań, ~2 min"
                                    locked={!hasAccess}
                                    lockedHint={SUBSCRIPTION_HINT}
                                    onPress={() =>
                                        router.push({
                                            pathname: '/teoria/powtorka',
                                            params: { licenseCategory: code },
                                        })
                                    }
                                />
                                <EntryRow
                                    icon={RotateCcw}
                                    label="Twoje błędy"
                                    description="Pytania z błędną odpowiedzią"
                                    trailing={
                                        mistakesCount > 0 ? (
                                            <Figure>{`${mistakesCount} ${plural(mistakesCount, 'pytanie', 'pytania', 'pytań')}`}</Figure>
                                        ) : undefined
                                    }
                                    locked={!hasAccess || mistakesCount === 0}
                                    lockedHint={
                                        hasAccess
                                            ? 'Brak błędów do powtórki'
                                            : SUBSCRIPTION_HINT
                                    }
                                    onPress={() =>
                                        router.push({
                                            pathname: '/teoria/bledy',
                                            params: { licenseCategory: code },
                                        })
                                    }
                                />
                                <EntryRow
                                    icon={CloudDownload}
                                    label="Nauka bez internetu"
                                    description="Pobierz bazę pytań na telefon"
                                    locked={!hasAccess}
                                    lockedHint={SUBSCRIPTION_HINT}
                                    onPress={() =>
                                        router.push({
                                            pathname: '/teoria/offline',
                                            params: { licenseCategory: code },
                                        })
                                    }
                                />
                                <EntryRow
                                    icon={LayoutGrid}
                                    label="Nauka z kategorii"
                                    description="Pytania podzielone na tematy"
                                    locked={!hasAccess}
                                    lockedHint={SUBSCRIPTION_HINT}
                                    onPress={() =>
                                        router.push({
                                            pathname: '/teoria/kategorie',
                                            params: { licenseCategory: code },
                                        })
                                    }
                                    last
                                />
                            </Group>

                            <Group title="Ostatnie egzaminy">
                                {attempts.length === 0 ? (
                                    <View className="px-5 py-3">
                                        <Text className="text-dense text-muted-foreground">
                                            Nie masz jeszcze żadnych egzaminów
                                            próbnych.
                                        </Text>
                                    </View>
                                ) : (
                                    <>
                                        {preview.map((attempt) => (
                                            <AttemptRow
                                                key={attempt.sessionId}
                                                attempt={attempt}
                                            />
                                        ))}
                                        {/* From the first attempt, not from the
                                            fourth: the preview row carries the
                                            score and the date, while the pass
                                            threshold, the time taken and the
                                            correct-answer count live only on
                                            the history screen. Gating this on a
                                            full preview left a learner with one
                                            or two exams no way to reach them at
                                            all. */}
                                        <NavRow
                                            icon={History}
                                            label="Historia egzaminów"
                                            description="Próg, czas i poprawne odpowiedzi"
                                            trailing={
                                                <Figure>{`${attempts.length} ${plural(attempts.length, 'podejście', 'podejścia', 'podejść')}`}</Figure>
                                            }
                                            onPress={() =>
                                                router.push({
                                                    pathname:
                                                        '/teoria/historia',
                                                    params: {
                                                        licenseCategory: code,
                                                    },
                                                })
                                            }
                                            last
                                        />
                                    </>
                                )}
                            </Group>

                            {/* Only with an answer in hand: an access call that
                                has not landed yet must not be reported as "no
                                subscription", which is L26-MOB-B04 read the
                                other way round. */}
                            {access && (
                                <Group title="Dostęp">
                                    <Row
                                        label="Nauka teorii"
                                        value={
                                            hasAccess
                                                ? 'Pełny dostęp'
                                                : 'Wymaga subskrypcji'
                                        }
                                        last={hasAccess}
                                    />
                                    {!hasAccess && (
                                        <>
                                            <Row
                                                label="Darmowe egzaminy dzisiaj"
                                                value={`${freeRemaining} z ${freePerDay}`}
                                                hint={
                                                    freeRemaining === 0
                                                        ? 'limit wyczerpany'
                                                        : undefined
                                                }
                                                danger={freeRemaining === 0}
                                            />
                                            {/* ponytail: the web CTA links to
                                                /platnosci/cennik to buy; mobile
                                                has no checkout screen and no
                                                configured web origin to deep
                                                link to, so the upsell stays
                                                informational until mobile
                                                payments land. */}
                                            <View className="px-5 py-3">
                                                <Text className="text-dense text-muted-foreground">
                                                    Nielimitowana nauka teorii
                                                    (powtórki, kategorie, tryb
                                                    błędów) wymaga aktywnej
                                                    subskrypcji. Subskrypcję
                                                    aktywujesz w panelu webowym{' '}
                                                    {BRAND_NAME}.
                                                </Text>
                                            </View>
                                        </>
                                    )}
                                </Group>
                            )}
                        </View>
                    </QueryState>
                </View>
            )}
        </Screen>
    );
}

/**
 * How much of the question bank is behind the learner.
 *
 * On the plate rather than under it, because it belongs to the category the
 * plate names. Drawn here instead of with `ProgressBar`, whose track and fill
 * are theme colours that vanish on the blue; the learner's feed carries the
 * same bar for the same reason.
 */
function QuestionBankProgress({ summary }: { summary: TheorySummary }) {
    const { answeredQuestions, totalQuestions } = summary;
    const percent =
        totalQuestions > 0
            ? Math.min(
                  100,
                  Math.round((answeredQuestions / totalQuestions) * 100),
              )
            : 0;

    return (
        <View className="gap-2 border-t border-primary-foreground/25 pt-4">
            {/* Both sides give way: "1120 z 1120 · 100%" next to the label is
                the width this line is worst at, and on a 320 px phone one of
                them has to wrap rather than run off the edge. */}
            <View className="flex-row items-end justify-between gap-3">
                <Label className="shrink text-primary-foreground opacity-70">
                    Przerobione pytania
                </Label>
                <Text
                    weight="bold"
                    className="shrink text-right text-dense text-primary-foreground"
                    style={TABULAR}
                >
                    {totalQuestions > 0
                        ? `${answeredQuestions} z ${totalQuestions} · ${percent}%`
                        : 'Brak pytań w tej kategorii'}
                </Text>
            </View>
            {totalQuestions > 0 && (
                <View
                    className="h-1.5 overflow-hidden rounded-sm bg-primary-foreground/25"
                    accessibilityRole="progressbar"
                    accessibilityLabel={`Przerobione pytania: ${answeredQuestions} z ${totalQuestions}`}
                >
                    <View
                        className="h-full bg-primary-foreground"
                        style={{ width: `${percent}%` }}
                    />
                </View>
            )}
        </View>
    );
}

/**
 * One way into practice.
 *
 * Unlocked it is the same `NavRow` every other screen uses to go somewhere.
 * Locked it keeps the row's shape and swaps the chevron for a padlock, so what
 * stops it is a glyph and a sentence rather than a lighter grey: colour never
 * carries a state on its own (DESIGN.md §5).
 *
 * The locked shape lives here rather than in `NavRow`, because nothing else in
 * the app navigates to a place the learner may be refused.
 */
function EntryRow({
    icon: Icon,
    label,
    description,
    trailing,
    locked,
    lockedHint,
    onPress,
    last = false,
}: {
    icon: LucideIcon;
    label: string;
    description: string;
    /** Sits before the chevron or the padlock: a count, a short value. */
    trailing?: ReactNode;
    locked: boolean;
    /** Replaces the description and says why the row does not open. */
    lockedHint: string;
    onPress: () => void;
    /** Same contract as `NavRow`: the hairline is the row's, not a spacer's. */
    last?: boolean;
}) {
    const colors = useThemeColors();

    if (!locked) {
        return (
            <NavRow
                icon={Icon}
                label={label}
                description={description}
                trailing={trailing}
                onPress={onPress}
                last={last}
            />
        );
    }

    return (
        <View
            accessible
            accessibilityRole="button"
            accessibilityState={{ disabled: true }}
            accessibilityLabel={`${label}. ${lockedHint}`}
            // NavRow's own metrics, so a locked entry keeps its place in the
            // list instead of collapsing into a shorter row.
            className={cn(
                'min-h-[56px] flex-row items-start gap-3 px-5 py-3 opacity-60',
                !last && 'border-b border-border',
            )}
        >
            <View className="mt-0.5">
                <Icon size={20} color={colors['muted-foreground']} />
            </View>
            <View className="flex-1 gap-0.5">
                <Text weight="bold">{label}</Text>
                <Text className="text-dense text-muted-foreground">
                    {lockedHint}
                </Text>
            </View>
            {trailing}
            <Lock size={20} color={colors['muted-foreground']} />
        </View>
    );
}

/**
 * One mock exam in the preview.
 *
 * The three most recent used to be three cards, which gave a finished attempt
 * the same weight as the screen's own subject. As rows they read as what they
 * are: the score, the verdict, and when it was taken. "czas minął" replaces the
 * verdict when the clock ran out, because that is a different answer to "why is
 * the score this low".
 *
 * Laid out here rather than with `Row`, which lines up the figures in one slot
 * and this row has two columns to line up: three stacked dates only read as a
 * column when their digits are the same width, and so do the scores beside
 * them. `Row`'s metrics and hairline are kept, so the group reads as one list.
 */
function AttemptRow({ attempt }: { attempt: ExamAttempt }) {
    const verdict =
        attempt.status === 'expired'
            ? 'czas minął'
            : attempt.passed
              ? 'zdany'
              : 'niezdany';

    return (
        <View className="min-h-[44px] flex-row items-center justify-between gap-3 border-b border-border px-5 py-3">
            <View className="shrink gap-0.5">
                <Text className="text-dense" style={TABULAR}>
                    {`${attempt.score}/${attempt.maxScore} pkt`}
                </Text>
                {/* The word carries the outcome; the colour only repeats it. */}
                <Text
                    className={cn(
                        'text-caption',
                        attempt.passed
                            ? 'text-muted-foreground'
                            : 'text-destructive',
                    )}
                >
                    {verdict}
                </Text>
            </View>
            <Text
                className="shrink text-right text-dense text-muted-foreground"
                style={TABULAR}
            >
                {formatDateTime(attempt.startedAt)}
            </Text>
        </View>
    );
}

/** A short figure before a row's chevron, in digits that line up. */
function Figure({ children }: { children: string }) {
    return (
        <Text className="text-dense text-muted-foreground" style={TABULAR}>
            {children}
        </Text>
    );
}
