import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
    CloudDownload,
    GraduationCap,
    LayoutGrid,
    RotateCcw,
    Zap,
} from 'lucide-react-native';

import {
    Group,
    NavRow,
    QueryState,
    Screen,
    ScreenHeader,
    Tabs,
} from '@/components/ui';
import { QuestionSourceNote } from '@/features/theory/QuestionSourceNote';
import {
    EntryRow,
    Figure,
    QuestionBankProgress,
    RecentExamsGroup,
    TheoryAccessGroup,
} from '@/features/theory/TheoryHubGroups';
import {
    DEFAULT_LICENSE_CATEGORY,
    fetchExamAttempts,
    fetchLicenseCategories,
    fetchTheoryAccess,
    fetchTheorySummary,
    resolveLicenseCategory,
} from '@/features/theory/api';
import { examResumeHref, examResumeLabel } from '@/features/theory/examResume';
import { OfflineHub } from '@/features/theory/offline/OfflineHub';
import { fetchCatalogManifest } from '@/features/theory/offline/api';
import { flushOutbox } from '@/features/theory/offline/outbox';
import { applyManifest } from '@/features/theory/offline/sync';
import { useOfflineStudy } from '@/features/theory/offline/useOfflineStudy';
import { NetworkError } from '@/lib/api/client';
import { plural } from '@/lib/plural';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { theoryRoutes } from '@/lib/routes';

// WORD exam maximum; a best score is only readable against it.
const MAX_EXAM_SCORE = 74;

// Four locked entries, one reason: the paywall says the same thing wherever it
// bites, so it is written once.
const SUBSCRIPTION_HINT = 'Dostępne po aktywacji subskrypcji';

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
    // Defaulting to false was the bug: an access call that failed looked exactly
    // like an account that had not paid, so a dead session was rendered as a
    // paywall and the learner had no reason to sign in again.
    const accessFailed = !!accessQuery.error;
    const access = accessQuery.data;
    const hasAccess = access?.hasTheoryAccess ?? false;
    const mistakesCount = summary?.mistakesCount ?? 0;
    const inProgressExam = summary?.inProgressExam ?? null;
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

            {/* Tabs, not chips: a category swaps every number and list under it, which is navigation,
                and a single category asks nothing. */}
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
                                    description={
                                        inProgressExam
                                            ? examResumeLabel(inProgressExam)
                                            : '32 pytania · 25 min'
                                    }
                                    // The daily free limit decides whether the exam
                                    // starts, so it sits on the row that starts it. A
                                    // paid account has no limit; a resume uses none.
                                    trailing={
                                        access &&
                                        !hasAccess &&
                                        !inProgressExam ? (
                                            <Figure>{`${freeRemaining}/${freePerDay} dziś`}</Figure>
                                        ) : undefined
                                    }
                                    onPress={() =>
                                        router.push(
                                            inProgressExam
                                                ? examResumeHref(
                                                      code,
                                                      inProgressExam,
                                                  )
                                                : {
                                                      pathname:
                                                          theoryRoutes.exam.format(),
                                                      params: {
                                                          licenseCategory: code,
                                                      },
                                                  },
                                        )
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

                            <RecentExamsGroup attempts={attempts} code={code} />

                            {/* Only with an answer in hand, so a pending
                                access call never reads as "no subscription". */}
                            {access && (
                                <TheoryAccessGroup
                                    hasAccess={hasAccess}
                                    freeRemaining={freeRemaining}
                                    freePerDay={freePerDay}
                                />
                            )}
                        </View>
                    </QueryState>
                </View>
            )}

            <QuestionSourceNote />
        </Screen>
    );
}
