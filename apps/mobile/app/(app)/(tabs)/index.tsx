import { useEffect } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import {
    BookOpen,
    Car,
    ChevronRight,
    ClipboardList,
    Target,
    type LucideIcon,
} from 'lucide-react-native';

import {
    Button,
    Card,
    Heading,
    MetricTile,
    Screen,
    Text,
} from '@/components/ui';
import { fetchMe, type User } from '@/features/account/api';
import { fetchMyCourses, type MyCourse } from '@/features/courses/api';
import {
    fetchLicenseCategories,
    fetchTheorySummary,
    resolveLicenseCategory,
    type TheorySummary,
} from '@/features/theory/api';
import { AuthError } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';
import tokens from '@/theme/tokens.json';

export default function HomeScreen() {
    const { signOut } = useSession();

    const meQuery = useQuery({ queryKey: ['me'], queryFn: fetchMe });
    const coursesQuery = useQuery({
        queryKey: ['my-courses'],
        queryFn: fetchMyCourses,
    });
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

    const error =
        categoriesQuery.error ?? summaryQuery.error ?? coursesQuery.error;

    // Unrecoverable auth (refresh expired/blacklisted) -> back to the login screen.
    useEffect(() => {
        if (error instanceof AuthError) void signOut();
    }, [error, signOut]);

    const summary = summaryQuery.data;
    const primary = coursesQuery.data ? primaryCourse(coursesQuery.data) : null;
    const isLoading =
        categoriesQuery.isLoading ||
        coursesQuery.isLoading ||
        (Boolean(code) && summaryQuery.isLoading);
    const ready = Boolean(summary) && !coursesQuery.isLoading;

    return (
        <Screen scroll className="gap-6 p-6">
            <View className="gap-1">
                <Heading>Cześć, {welcomeName(meQuery.data)}</Heading>
                <Text className="text-muted-foreground">
                    {summary ? progressLine(summary) : 'Twoje postępy nauki.'}
                </Text>
            </View>

            {isLoading ? (
                <View className="items-center py-10">
                    <ActivityIndicator />
                </View>
            ) : error ? (
                <View className="gap-3">
                    <Text className="text-destructive">
                        Nie udało się wczytać postępów.
                    </Text>
                    <Button
                        variant="outline"
                        size="sm"
                        onPress={() => {
                            void categoriesQuery.refetch();
                            void summaryQuery.refetch();
                            void coursesQuery.refetch();
                        }}
                    >
                        Spróbuj ponownie
                    </Button>
                </View>
            ) : ready && summary ? (
                <View className="flex-row flex-wrap gap-4">
                    <MetricTile
                        className="min-w-[45%] flex-1"
                        icon={BookOpen}
                        label="Rozwiązane pytania"
                        value={`${summary.answeredQuestions}/${summary.totalQuestions}`}
                        helper={`${percent(summary.answeredQuestions, summary.totalQuestions)}% ukończone`}
                    />
                    <MetricTile
                        className="min-w-[45%] flex-1"
                        icon={Target}
                        label="Skuteczność"
                        value={`${summary.accuracy}%`}
                        helper={`${summary.mistakesCount} błędów do powtórki`}
                    />
                    <MetricTile
                        className="min-w-[45%] flex-1"
                        icon={Car}
                        label="Godziny jazd"
                        value={
                            primary
                                ? `${primary.progress.practice.done}/${primary.progress.practice.required}`
                                : '-'
                        }
                        helper={primary ? primary.school.name : 'Brak kursu'}
                    />
                    <MetricTile
                        className="min-w-[45%] flex-1"
                        icon={ClipboardList}
                        label="Egzaminy próbne"
                        value={`${summary.examAttemptsCount}`}
                        helper={
                            summary.bestExamScore !== null
                                ? `Najlepszy wynik: ${summary.bestExamScore}%`
                                : 'Brak podejść'
                        }
                    />
                </View>
            ) : null}

            <View className="gap-3">
                <Heading className="text-lg">Szybkie akcje</Heading>
                <QuickAction
                    icon={BookOpen}
                    label="Ucz się teorii"
                    description="Ćwicz pytania egzaminacyjne."
                    onPress={() => router.push('/teoria')}
                />
                <QuickAction
                    icon={ClipboardList}
                    label="Moje kursy"
                    description="Sprawdź postępy i jazdy."
                    onPress={() => router.push('/kursy')}
                />
            </View>
        </Screen>
    );
}

function QuickAction({
    icon: Icon,
    label,
    description,
    onPress,
}: {
    icon: LucideIcon;
    label: string;
    description: string;
    onPress: () => void;
}) {
    return (
        <Pressable
            accessibilityRole="button"
            onPress={onPress}
            className="active:opacity-80"
        >
            <Card className="flex-row items-center gap-3">
                <View className="h-10 w-10 items-center justify-center rounded-full bg-muted">
                    <Icon size={20} color={tokens.colors.primary} />
                </View>
                <View className="flex-1 gap-0.5">
                    <Text weight="bold">{label}</Text>
                    <Text className="text-sm text-muted-foreground">
                        {description}
                    </Text>
                </View>
                <ChevronRight
                    size={20}
                    color={tokens.colors['muted-foreground']}
                />
            </Card>
        </Pressable>
    );
}

// Pick the course to feature: the active course with the nearest upcoming
// lesson, else the first active course, else the first course (mirrors web
// findPrimaryCourse for the list-only subset).
function primaryCourse(courses: MyCourse[]): MyCourse | null {
    const active = courses.filter((course) => course.status === 'ACTIVE');
    const soonest = active
        .filter((course) => course.nextLessonAt)
        .sort(
            (a, b) =>
                new Date(a.nextLessonAt as string).getTime() -
                new Date(b.nextLessonAt as string).getTime(),
        );

    return soonest[0] ?? active[0] ?? courses[0] ?? null;
}

function welcomeName(user: User | undefined): string {
    if (!user) return 'Kursancie';
    const first = user.firstName?.trim();
    if (first) return first;
    return user.email.split('@')[0] || 'Kursancie';
}

function progressLine(summary: TheorySummary): string {
    if (summary.answeredQuestions > 0) {
        return `Masz ${summary.answeredQuestions} rozwiązanych pytań teorii.`;
    }
    return 'Zacznij od pierwszej sesji teorii.';
}

function percent(done: number, total: number): number {
    if (total <= 0) return 0;
    return Math.round((done / total) * 100);
}
