import { FlatList, View, type TextStyle } from 'react-native';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { GraduationCap } from 'lucide-react-native';

import {
    Button,
    EmptyState,
    Label,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import {
    DEFAULT_LICENSE_CATEGORY,
    fetchExamAttempts,
    type ExamAttempt,
} from '@/features/theory/api';
import { cn } from '@/lib/cn';
import { formatDateTime, formatDuration } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// Scores, thresholds and dates are scanned down a column rather than read
// (DESIGN.md section 5 point 4). `Row` gives this to its value on its own;
// every figure a screen lays out itself has to ask for it.
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

/**
 * Every mock exam taken in one licence category, as the record it is.
 *
 * The hub previews the three most recent with the score and the date, and its
 * link promises the threshold, the time and the correct answers from the first
 * attempt, not from the fourth. Those three facts exist nowhere else in the
 * app, so they ride on the row itself: a learner with one exam behind them
 * opens this screen and has to find the pass mark here or nowhere.
 *
 * Cards became rows (DESIGN.md section 5): finished attempts are compared with
 * one another down a column, and the badge every card carried ranked nothing.
 */
export default function ExamHistoryScreen() {
    const router = useRouter();
    const params = useLocalSearchParams<{ licenseCategory?: string }>();
    // The code is a cache key here, and the backend upper-cases it before it
    // looks the category up, so a link written "b" would otherwise fetch the
    // same history a second time under a key the tab never reads.
    const code =
        params.licenseCategory?.trim().toUpperCase() ||
        DEFAULT_LICENSE_CATEGORY;

    const { data, isLoading, error, refetch, isRefetching } = useQuery({
        queryKey: ['theory', 'attempts', code],
        queryFn: () => fetchExamAttempts(code),
    });
    useAuthErrorSignOut(error);

    const attempts = data ?? [];
    // The endpoint answers with every session of this category that is not in
    // progress, so this counts the rows below rather than a sample of them,
    // and `passed` is the backend's own verdict, never re-derived here.
    const passedCount = attempts.filter((attempt) => attempt.passed).length;
    // The category the server confirmed by answering with these attempts. The
    // route param is rendered on this screen and not only sent, and an unknown
    // code comes back as an empty history (the endpoint answers 404), so a
    // deep link carrying junk paints no plate rather than a junk one.
    const category = attempts[0]?.licenseCategory;

    return (
        // Neither edge needs guarding: the native stack header owns the top
        // inset, and this route is still nested inside the Teoria tab, so the
        // bottom tab bar is on screen and already owns the bottom one.
        <Screen edges={[]}>
            <Stack.Screen
                // The Teoria stack hides its header for the hub, which draws
                // one of its own. A pushed screen has to ask for it back, or it
                // opens with no title, no back arrow and its first line under
                // the status bar.
                options={{ title: 'Historia egzaminów', headerShown: true }}
            />

            <ScreenHeader
                // A licence category is a letter that means something, which is
                // the only thing the plate is for.
                plate={category}
                eyebrow={category ? `Kategoria ${category}` : undefined}
                title="Egzaminy próbne"
                stats={
                    attempts.length > 0
                        ? [
                              {
                                  // Every row is a completed attempt and the
                                  // list is the whole history, so the figure
                                  // states the rows below and nothing more.
                                  label: 'Zdane',
                                  value: `${passedCount} z ${attempts.length}`,
                              },
                          ]
                        : []
                }
            />

            {/* The rows run edge to edge, so this Screen carries no page inset
                and every block inside pays for its own. QueryState pads neither
                its skeleton nor its error, so the inset is given back in
                exactly the two states that need it. */}
            <View className={cn('flex-1', (isLoading || !!error) && 'px-5')}>
                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję historię egzaminów"
                    isLoading={isLoading}
                    isError={!!error}
                    onRetry={refetch}
                    errorText="Nie udało się wczytać historii."
                >
                    <FlatList
                        className="flex-1"
                        data={attempts}
                        keyExtractor={(attempt) => attempt.sessionId}
                        renderItem={({ item, index }) => (
                            <AttemptRow attempt={item} first={index === 0} />
                        )}
                        showsVerticalScrollIndicator={false}
                        // FlatList builds the RefreshControl itself from these
                        // two props, so the Android cloning trap that empties a
                        // whole screen never gets a wrapper to clone.
                        onRefresh={refetch}
                        refreshing={isRefetching}
                        contentContainerStyle={{ paddingBottom: 24 }}
                        ListHeaderComponent={
                            attempts.length > 0 ? (
                                <Label className="px-5 pb-2 pt-6">
                                    Podejścia
                                </Label>
                            ) : null
                        }
                        ListEmptyComponent={
                            <EmptyState
                                icon={GraduationCap}
                                title="Brak egzaminów"
                                description="Twoje ukończone egzaminy próbne pojawią się tutaj."
                                action={
                                    <Button
                                        onPress={() =>
                                            router.push({
                                                pathname: '/teoria/egzamin',
                                                params: {
                                                    licenseCategory: code,
                                                },
                                            })
                                        }
                                    >
                                        Rozpocznij egzamin próbny
                                    </Button>
                                }
                            />
                        }
                    />
                </QueryState>
            </View>
        </Screen>
    );
}

/**
 * One attempt, as a row rather than a card.
 *
 * The threshold belongs to the attempt and not to the category, so it is
 * printed on every row. A category is not one exam blueprint: an offline
 * attempt salvaged after a question was withdrawn is scored out of the
 * questions it actually recorded (`record_offline_exam_session` applies the
 * ministry's 68/74 ratio to that smaller maximum), so 66 of 71 and 68 of 74
 * sit in the same list and one shared threshold would misjudge one of them.
 *
 * The verdict and the clock are two different answers and the row gives both.
 * The backend sets `passed` by comparing the score with that session's own
 * threshold, while `expired` only says the global clock ran out first, so an
 * attempt can be expired and passed. Reporting the clock alone dropped the
 * verdict and left the header counting a pass the list never mentioned.
 */
function AttemptRow({
    attempt,
    first,
}: {
    attempt: ExamAttempt;
    /** The first row closes the group with a top hairline. */
    first: boolean;
}) {
    const verdict = [
        attempt.passed ? 'zdany' : 'niezdany',
        attempt.status === 'expired' ? 'czas minął' : '',
    ].filter(Boolean);

    const facts = [
        `Próg: ${attempt.passScore} pkt`,
        `Poprawne: ${attempt.correctAnswers}/${attempt.totalAnswers}`,
        attempt.durationSeconds != null
            ? `Czas: ${formatDuration(attempt.durationSeconds)}`
            : '',
    ].filter(Boolean);

    const startedAt = formatDateTime(attempt.startedAt);

    return (
        <View
            accessible
            // One target for the screen reader instead of five fragments. An
            // explicit label replaces the child Text rather than accumulating
            // it, so every line rendered below is named here too.
            accessibilityLabel={[
                startedAt,
                `${attempt.score} z ${attempt.maxScore} punktów`,
                ...verdict,
                ...facts,
            ].join('. ')}
            className={cn(
                'min-h-[44px] gap-1 border-b border-border bg-card px-5 py-3',
                first && 'border-t',
            )}
        >
            <View className="flex-row items-baseline justify-between gap-3">
                <Text weight="bold" className="text-dense" style={TABULAR}>
                    {`${attempt.score}/${attempt.maxScore} pkt`}
                </Text>
                <Text
                    className="shrink text-right text-dense text-muted-foreground"
                    style={TABULAR}
                >
                    {startedAt}
                </Text>
            </View>

            {/* The word carries the outcome; the colour only repeats it. */}
            <Text
                className={cn(
                    'text-dense',
                    attempt.passed
                        ? 'text-muted-foreground'
                        : 'text-destructive',
                )}
            >
                {verdict.join(' · ')}
            </Text>

            <Text
                className="text-caption text-muted-foreground"
                style={TABULAR}
            >
                {facts.join(' · ')}
            </Text>
        </View>
    );
}
