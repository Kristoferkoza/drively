import { Pressable, View } from 'react-native';
import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { BookOpen, ChevronRight } from 'lucide-react-native';

import {
    Badge,
    EmptyState,
    Group,
    ProgressBar,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { fetchMyCourses, type MyCourse } from '@/features/courses/api';
import { COURSE_STATUS } from '@/features/courses/status';
import { formatPracticeAmount } from '@/features/lessons/status';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/date';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

/**
 * Every course this learner is enrolled in.
 *
 * Usually there is exactly one, which is why a card per course was the wrong
 * shape: a single rounded rectangle floating under a heading spends a screenful
 * of padding to say what one row says. Rows also make a second course
 * comparable with the first, which is the only reason this screen exists rather
 * than opening the course directly.
 */
export default function CoursesScreen() {
    const {
        data: courses,
        isLoading,
        error,
        refetch,
    } = useQuery({ queryKey: ['my-courses'], queryFn: fetchMyCourses });

    useAuthErrorSignOut(error);

    const list = courses ?? [];
    const active = list.filter((course) => course.status === 'ACTIVE').length;

    return (
        // A tab screen owns the top inset: the bar hides the navigator header.
        <Screen scroll edges={['top']} className="pb-6" onRefresh={refetch}>
            <ScreenHeader
                title="Moje kursy"
                stats={
                    courses
                        ? [
                              {
                                  label: 'Wszystkie',
                                  value: String(list.length),
                              },
                              // Only worth a column when it says something the
                              // count above does not.
                              ...(active !== list.length
                                  ? [
                                        {
                                            label: 'Aktywne',
                                            value: String(active),
                                        },
                                    ]
                                  : []),
                          ]
                        : []
                }
            />

            <QueryState
                skeleton="list"
                loadingLabel="Wczytuję kursy"
                isLoading={isLoading}
                isError={!!error}
                onRetry={refetch}
                errorText="Nie udało się wczytać kursów."
            >
                {list.length > 0 ? (
                    <Group>
                        {list.map((course, index) => (
                            <CourseRow
                                key={course.uuid}
                                course={course}
                                last={index === list.length - 1}
                            />
                        ))}
                    </Group>
                ) : (
                    <View className="px-5 pt-6">
                        <EmptyState
                            icon={BookOpen}
                            title="Brak kursów"
                            description="Nie masz jeszcze zapisanych kursów."
                        />
                    </View>
                )}
            </QueryState>
        </Screen>
    );
}

/**
 * One course as a row: what it is, where, how far along, and what is next.
 *
 * The status badge appears only when the course is not simply running. A chip
 * on every row carries no information (DESIGN.md §5): "Aktywny" on all of them
 * is the rule, and the rule recedes. Unread messages are news and stay.
 */
function CourseRow({ course, last }: { course: MyCourse; last: boolean }) {
    const colors = useThemeColors();
    const title = course.courseLabel?.trim() || `Kategoria ${course.category}`;
    const { done, required } = course.progress.practice;
    const status = COURSE_STATUS[course.status];
    const unread = course.chatUnreadCount;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={
                unread > 0
                    ? `Otwórz kurs ${title}, nieprzeczytane wiadomości: ${unread}`
                    : `Otwórz kurs ${title}`
            }
            onPress={() => router.push(`/kurs/${course.uuid}`)}
            className={cn(
                'flex-row items-center gap-3 px-5 py-4 active:bg-muted',
                !last && 'border-b border-border',
            )}
        >
            <View className="flex-1 gap-1">
                <View className="flex-row items-center gap-2">
                    <Text weight="bold" className="shrink">
                        {title}
                    </Text>
                    {course.status !== 'ACTIVE' && (
                        <Badge variant={status.variant}>{status.label}</Badge>
                    )}
                    {unread > 0 && (
                        <Badge variant="warning">
                            {`${unread} ${plural(unread, 'nowa', 'nowe', 'nowych')}`}
                        </Badge>
                    )}
                </View>

                <Text className="text-caption text-muted-foreground">
                    {`${course.school.name}, ${course.school.city}`}
                </Text>

                <View className="gap-1 pt-1">
                    <Text
                        className="text-caption text-muted-foreground"
                        style={{ fontVariant: ['tabular-nums'] }}
                    >
                        {/* Half-hour steps are the norm, and a raw JS number
                            writes them with a decimal point in the middle of
                            Polish copy. */}
                        {`Jazdy: ${formatPracticeAmount(done)} z ${formatPracticeAmount(
                            required,
                        )} godzin`}
                    </Text>
                    <ProgressBar done={done} total={required} />
                </View>

                {course.nextLessonAt && (
                    <Text
                        className="text-caption text-muted-foreground"
                        style={{ fontVariant: ['tabular-nums'] }}
                    >
                        {`Najbliższa jazda: ${formatDateTime(course.nextLessonAt)}`}
                    </Text>
                )}
            </View>

            <ChevronRight size={20} color={colors['muted-foreground']} />
        </Pressable>
    );
}
