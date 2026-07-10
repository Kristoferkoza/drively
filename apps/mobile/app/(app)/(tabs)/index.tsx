import { useEffect } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { useQuery } from '@tanstack/react-query';
import { BookOpen, ClipboardList, Target } from 'lucide-react-native';

import { Button, Heading, MetricTile, Screen, Text } from '@/components/ui';
import { fetchMe, type User } from '@/features/account/api';
import {
    fetchLicenseCategories,
    fetchTheorySummary,
    resolveLicenseCategory,
    type TheorySummary,
} from '@/features/theory/api';
import { AuthError } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';

export default function HomeScreen() {
    const { signOut } = useSession();

    const meQuery = useQuery({ queryKey: ['me'], queryFn: fetchMe });
    const categoriesQuery = useQuery({
        queryKey: ['theory', 'categories'],
        queryFn: fetchLicenseCategories,
    });
    const code = categoriesQuery.data
        ? resolveLicenseCategory(categoriesQuery.data)
        : undefined;
    const summaryQuery = useQuery({
        queryKey: ['theory', 'summary', code],
        queryFn: () => fetchTheorySummary(code as string),
        enabled: Boolean(code),
    });

    const error = categoriesQuery.error ?? summaryQuery.error;

    // Unrecoverable auth (refresh expired/blacklisted) -> back to the login screen.
    useEffect(() => {
        if (error instanceof AuthError) void signOut();
    }, [error, signOut]);

    const summary = summaryQuery.data;
    const isLoading =
        categoriesQuery.isLoading || (Boolean(code) && summaryQuery.isLoading);

    return (
        <Screen scroll className="gap-6 p-6">
            <View className="gap-1">
                <Heading>Czesc, {welcomeName(meQuery.data)}</Heading>
                <Text className="text-muted-foreground">
                    {summary ? progressLine(summary) : 'Twoje postepy nauki.'}
                </Text>
            </View>

            {isLoading ? (
                <View className="items-center py-10">
                    <ActivityIndicator />
                </View>
            ) : error ? (
                <View className="gap-3">
                    <Text className="text-destructive">
                        Nie udalo sie wczytac postepow.
                    </Text>
                    <Button
                        variant="outline"
                        size="sm"
                        onPress={() => {
                            void categoriesQuery.refetch();
                            void summaryQuery.refetch();
                        }}
                    >
                        Sprobuj ponownie
                    </Button>
                </View>
            ) : summary ? (
                <View className="flex-row flex-wrap gap-4">
                    <MetricTile
                        className="min-w-[45%] flex-1"
                        icon={BookOpen}
                        label="Rozwiazane pytania"
                        value={`${summary.answeredQuestions}/${summary.totalQuestions}`}
                        helper={`${percent(summary.answeredQuestions, summary.totalQuestions)}% ukonczone`}
                    />
                    <MetricTile
                        className="min-w-[45%] flex-1"
                        icon={Target}
                        label="Skutecznosc"
                        value={`${summary.accuracy}%`}
                        helper={`${summary.mistakesCount} bledow do powtorki`}
                    />
                    <MetricTile
                        className="min-w-[45%] flex-1"
                        icon={ClipboardList}
                        label="Egzaminy probne"
                        value={`${summary.examAttemptsCount}`}
                        helper={
                            summary.bestExamScore !== null
                                ? `Najlepszy wynik: ${summary.bestExamScore}%`
                                : 'Brak podejsc'
                        }
                    />
                </View>
            ) : null}
        </Screen>
    );
}

function welcomeName(user: User | undefined): string {
    if (!user) return 'Kursancie';
    const first = user.firstName?.trim();
    if (first) return first;
    return user.email.split('@')[0] || 'Kursancie';
}

function progressLine(summary: TheorySummary): string {
    if (summary.answeredQuestions > 0) {
        return `Masz ${summary.answeredQuestions} rozwiazanych pytan teorii.`;
    }
    return 'Zacznij od pierwszej sesji teorii.';
}

function percent(done: number, total: number): number {
    if (total <= 0) return 0;
    return Math.round((done / total) * 100);
}
