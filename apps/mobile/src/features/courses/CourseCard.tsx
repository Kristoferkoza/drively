import { View } from 'react-native';

import { CalendarClock } from 'lucide-react-native';

import { Badge, Card, Text } from '@/components/ui';
import { formatDateTime } from '@/lib/date';
import tokens from '@/theme/tokens.json';

import { type CourseStatus, type MyCourse } from './api';

const STATUS: Record<
    CourseStatus,
    { label: string; variant: 'success' | 'warning' | 'pending' }
> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    SUSPENDED: { label: 'Zawieszony', variant: 'warning' },
    INACTIVE: { label: 'Zakonczony', variant: 'pending' },
};

export function CourseCard({ course }: { course: MyCourse }) {
    const title = course.courseLabel?.trim() || `Kategoria ${course.category}`;
    const { done, required } = course.progress.practice;
    const pct =
        required > 0 ? Math.min(100, Math.round((done / required) * 100)) : 0;
    const status = STATUS[course.status];

    return (
        <Card className="gap-3">
            <View className="flex-row items-start justify-between gap-2">
                <View className="flex-1 gap-0.5">
                    <Text weight="bold">{title}</Text>
                    <Text className="text-sm text-muted-foreground">
                        {course.school.name}, {course.school.city}
                    </Text>
                </View>
                <Badge variant={status.variant}>{status.label}</Badge>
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
                        color={tokens.colors['muted-foreground']}
                    />
                    <Text className="text-sm">
                        Najblizsza jazda: {formatDateTime(course.nextLessonAt)}
                    </Text>
                </View>
            ) : null}
        </Card>
    );
}
