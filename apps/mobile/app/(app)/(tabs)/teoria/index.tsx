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
import { QuestionSourceNote } from '@/features/theory/QuestionSourceNote';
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
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { theoryRoutes } from '@/lib/routes';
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

// Every number is scoped to the licence category, which is why it sits on the
// plate. The category is also spoken in the eyebrow, because the plate is hidden
// from screen readers and the API name repeats for eleven of the twelve rows.
export default function TheoryHubScreen() {
    const router = useRouter();
    const [selected, setSelected] = useState<string | null>(null);
    const queryClient = useQueryClient();

    const categoriesQuery = useQuery({
        queryKey: keys.theory.categories,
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
        queryKey: keys.theory.summary(code),
        queryFn: () => fetchTheorySummary(code),
        enabled: categoriesQuery.isSuccess,
    });
    const accessQuery = useQuery({
        queryKey: keys.theory.access,
        queryFn: fetchTheoryAccess,
    });
    const attemptsQuery = useQuery({
        queryKey: keys.theory.attempts(code),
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
    // the way into theory, so emptying the queue here carries an answer given with
    // no network into progress and history, with no button to find.
    useEffect(() => {
        if (!accessQuery.isSuccess) return;
        void flushOutbox(code).then((result) => {
            if (result.sent > 0) {
                queryClient.invalidateQueries({ queryKey: keys.theory.all });
            }
        });
    }, [accessQuery.isSuccess, code, queryClient]);

    // The manifest says which questions still exist and until when the package may
    // be used, and this is where a learner comes back. Asking only on the download
    // screen meant a withdrawal never reached a phone. An ETag makes it 304.
    const manifestQuery = useQuery({
        queryKey: keys.theory.catalogManifest(code),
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
    // paywall and the learner had no reason to sign in again.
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
                                    // exam starts, so it belongs on the row that
                                    // starts it. A paid account has no limit.
                                    trailing={
                                        access && !hasAccess ? (
                                            <Figure>{`${freeRemaining}/${freePerDay} dziś`}</Figure>
                                        ) : undefined
                                    }
                                    onPress={() =>
                                        router.push({
                                            pathname:
                                                theoryRoutes.exam.format(),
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
                                            pathname:
                                                theoryRoutes.review.format(),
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
                                            pathname:
                                                theoryRoutes.mistakes.format(),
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
                                            pathname:
                                                theoryRoutes.offline.format(),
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
                                            pathname:
                                                theoryRoutes.categories.format(),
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
                                                        theoryRoutes.history.format(),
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
                                subscription", which is the access gate read the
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

            <QuestionSourceNote />
        </Screen>
    );
}

// Drawn here rather than with `ProgressBar`, whose track and fill are theme
// colours that vanish against the plate's blue.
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

// Locked, the row keeps its shape and swaps the chevron for a padlock, so what
// stops it is a glyph and a sentence rather than a lighter grey. Local, because
// nothing else in the app navigates somewhere the learner may be refused.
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

// The elapsed clock replaces the verdict, because that answers a different
// question. Laid out here rather than with `Row`, which aligns one figure slot
// while this row has two columns of digits; its metrics and hairline are kept.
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
