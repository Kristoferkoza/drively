import { Pressable, View } from 'react-native';
import { router } from 'expo-router';

import { CalendarClock } from 'lucide-react-native';

import { Badge, Card, Text } from '@/components/ui';
import { formatDateTime } from '@/lib/date';
import { useThemeColors } from '@/theme/useThemeColors';

import { type CourseStatus, type MyCourse } from './api';

// Parity with web lib/status/courses.ts (L26-DS-07): same labels, same tones.
export const COURSE_STATUS: Record<
    CourseStatus,
    { label: string; variant: 'success' | 'warning' | 'default' }
> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    SUSPENDED: { label: 'Zawieszony', variant: 'warning' },
    INACTIVE: { label: 'Zakończony', variant: 'default' },
};

export function CourseCard({ course }: { course: MyCourse }) {
    const colors = useThemeColors();
    const title = course.courseLabel?.trim() || `Kategoria ${course.category}`;
    const { done, required } = course.progress.practice;
    const pct =
        required > 0 ? Math.min(100, Math.round((done / required) * 100)) : 0;
    const status = COURSE_STATUS[course.status];

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={
                course.chatUnreadCount > 0
                    ? `Otwórz kurs ${title}, nieprzeczytane wiadomości: ${course.chatUnreadCount}`
                    : `Otwórz kurs ${title}`
            }
            onPress={() => router.push(`/kurs/${course.uuid}`)}
            className="active:opacity-80"
        >
            <Card className="gap-3">
                <View className="flex-row items-start justify-between gap-2">
                    <View className="flex-1 gap-0.5">
                        <Text weight="bold">{title}</Text>
                        <Text className="text-sm text-muted-foreground">
                            {course.school.name}, {course.school.city}
                        </Text>
                    </View>
                    <View className="items-end gap-1">
                        <Badge variant={status.variant}>{status.label}</Badge>
                        {/*
                         * A message from the school is news; the course status
                         * usually is not. It sits under the status rather than
                         * replacing it, because both are true at once
                         * (L26-MOB-C03).
                         */}
                        {course.chatUnreadCount > 0 ? (
                            <Badge variant="warning">
                                {`${course.chatUnreadCount} nowe`}
                            </Badge>
                        ) : null}
                    </View>
                </View>

                <View className="gap-1.5">
                    <Text className="text-sm text-muted-foreground">
                        Praktyka: {done}/{required} godz.
                    </Text>
                    <View className="h-2 overflow-hidden rounded-full bg-muted">
                        <View
                            className="h-full rounded-full bg-primary"
                            style={{ width: `${pct}%` }}
                        />
                    </View>
                </View>

                {course.nextLessonAt ? (
                    <View className="flex-row items-center gap-2 rounded-md bg-muted px-3 py-2">
                        <CalendarClock
                            size={16}
                            color={colors['muted-foreground']}
                        />
                        <Text className="text-sm">
                            Najbliższa jazda:{' '}
                            {formatDateTime(course.nextLessonAt)}
                        </Text>
                    </View>
                ) : null}
            </Card>
        </Pressable>
    );
}
