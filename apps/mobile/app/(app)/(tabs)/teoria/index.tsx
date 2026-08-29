import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
    ChevronRight,
    CloudDownload,
    GraduationCap,
    LayoutGrid,
    RotateCcw,
    Zap,
} from 'lucide-react-native';

import { Heading, QueryState, Screen, Text } from '@/components/ui';
import { ExamAttemptCard } from '@/features/theory/ExamAttemptCard';
import { LicenseCategoryPicker } from '@/features/theory/LicenseCategoryPicker';
import { TheoryAccessCard } from '@/features/theory/TheoryAccessCard';
import { TheoryEntryCard } from '@/features/theory/TheoryEntryCard';
import { TheoryProgressCard } from '@/features/theory/TheoryProgressCard';
import {
    DEFAULT_LICENSE_CATEGORY,
    fetchExamAttempts,
    fetchLicenseCategories,
    fetchTheoryAccess,
    fetchTheorySummary,
    resolveLicenseCategory,
} from '@/features/theory/api';
import { OfflineHub } from '@/features/theory/offline/OfflineHub';
import { fetchCatalogManifest } from '@/features/theory/offline/api';
import { flushOutbox } from '@/features/theory/offline/outbox';
import { applyManifest } from '@/features/theory/offline/sync';
import { useOfflineStudy } from '@/features/theory/offline/useOfflineStudy';
import { NetworkError } from '@/lib/api/client';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

const HISTORY_PREVIEW = 3;

export default function TheoryHubScreen() {
    const router = useRouter();
    const colors = useThemeColors();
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

    const attempts = attemptsQuery.data ?? [];
    // Defaulting to false was the bug: an access call that failed looked exactly
    // like an account that had not paid, so a dead session was rendered as a
    // paywall and the learner had no reason to sign in again (L26-MOB-B04).
    const accessFailed = !!accessQuery.error;
    const hasAccess = accessQuery.data?.hasTheoryAccess ?? false;
    const mistakesCount = summaryQuery.data?.mistakesCount ?? 0;

    return (
        <Screen scroll edges={['top']} className="gap-6 p-6">
            <Heading>Teoria</Heading>

            <LicenseCategoryPicker
                categories={categories}
                value={code}
                onChange={setSelected}
            />

            {disconnected && study.state ? (
                <OfflineHub
                    licenseCategory={code}
                    study={study}
                    onRetry={() => {
                        categoriesQuery.refetch();
                        accessQuery.refetch();
                        summaryQuery.refetch();
                    }}
                />
            ) : (
                <QueryState
                    isLoading={categoriesQuery.isLoading}
                    isError={!!categoriesQuery.error || accessFailed}
                    onRetry={() => {
                        categoriesQuery.refetch();
                        accessQuery.refetch();
                        summaryQuery.refetch();
                    }}
                    errorText="Nie udało się wczytać teorii. Sprawdź połączenie i spróbuj ponownie."
                >
                    <>
                        {summaryQuery.data && (
                            <TheoryProgressCard summary={summaryQuery.data} />
                        )}

                        {accessQuery.data && (
                            <TheoryAccessCard access={accessQuery.data} />
                        )}

                        <View className="gap-3">
                            <Text weight="bold">Egzamin</Text>
                            <TheoryEntryCard
                                icon={GraduationCap}
                                title="Egzamin próbny"
                                subtitle="32 pytania · 25 min"
                                onPress={() =>
                                    router.push({
                                        pathname: '/teoria/egzamin',
                                        params: { licenseCategory: code },
                                    })
                                }
                            />
                        </View>

                        <View className="gap-3">
                            <Text weight="bold">Ćwiczenia</Text>
                            <TheoryEntryCard
                                icon={Zap}
                                title="Szybka powtórka"
                                subtitle="5 losowych pytań, ~2 min"
                                disabled={!hasAccess}
                                disabledHint="Dostępne po aktywacji subskrypcji"
                                onPress={() =>
                                    router.push({
                                        pathname: '/teoria/powtorka',
                                        params: { licenseCategory: code },
                                    })
                                }
                            />
                            <TheoryEntryCard
                                icon={RotateCcw}
                                title="Twoje błędy"
                                subtitle={`${mistakesCount} ${plural(mistakesCount, 'pytanie', 'pytania', 'pytań')} do poprawy`}
                                disabled={!hasAccess || mistakesCount === 0}
                                disabledHint={
                                    hasAccess
                                        ? 'Brak błędów do powtórki'
                                        : 'Dostępne po aktywacji subskrypcji'
                                }
                                onPress={() =>
                                    router.push({
                                        pathname: '/teoria/bledy',
                                        params: { licenseCategory: code },
                                    })
                                }
                            />
                            <TheoryEntryCard
                                icon={CloudDownload}
                                title="Nauka bez internetu"
                                subtitle="Pobierz bazę pytań na telefon"
                                disabled={!hasAccess}
                                disabledHint="Dostępne po aktywacji subskrypcji"
                                onPress={() =>
                                    router.push({
                                        pathname: '/teoria/offline',
                                        params: { licenseCategory: code },
                                    })
                                }
                            />
                            <TheoryEntryCard
                                icon={LayoutGrid}
                                title="Nauka z kategorii"
                                subtitle="Pytania podzielone na tematy"
                                disabled={!hasAccess}
                                disabledHint="Dostępne po aktywacji subskrypcji"
                                onPress={() =>
                                    router.push({
                                        pathname: '/teoria/kategorie',
                                        params: { licenseCategory: code },
                                    })
                                }
                            />
                        </View>

                        <View className="gap-3">
                            <View className="flex-row items-center justify-between">
                                <Text weight="bold">Historia egzaminów</Text>
                                {attempts.length > HISTORY_PREVIEW && (
                                    <Pressable
                                        accessibilityRole="button"
                                        className="flex-row items-center"
                                        onPress={() =>
                                            router.push({
                                                pathname: '/teoria/historia',
                                                params: {
                                                    licenseCategory: code,
                                                },
                                            })
                                        }
                                    >
                                        <Text className="text-dense text-primary">
                                            Zobacz wszystkie
                                        </Text>
                                        <ChevronRight
                                            size={16}
                                            color={colors.primary}
                                        />
                                    </Pressable>
                                )}
                            </View>

                            {attempts.length === 0 ? (
                                <Text className="text-dense text-muted-foreground">
                                    Nie masz jeszcze żadnych egzaminów próbnych.
                                </Text>
                            ) : (
                                attempts
                                    .slice(0, HISTORY_PREVIEW)
                                    .map((attempt) => (
                                        <ExamAttemptCard
                                            key={attempt.sessionId}
                                            attempt={attempt}
                                        />
                                    ))
                            )}
                        </View>
                    </>
                </QueryState>
            )}
        </Screen>
    );
}
