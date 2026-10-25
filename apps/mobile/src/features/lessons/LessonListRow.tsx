import { View, type TextStyle } from 'react-native';
import { router } from 'expo-router';

import { NavRow, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/date';
import { schoolRoutes } from '@/lib/routes';

import { formatLessonTime } from './format';
import { type SchoolLessonRow } from './listApi';
import { getLessonStatusBadge } from './status';

// The status is a word first and a colour second, so it survives a bad screen
// and a colour-blind reader (DESIGN.md §5).
const STATUS_TEXT: Record<string, string> = {
    success: 'text-success',
    warning: 'text-warning',
    destructive: 'text-destructive',
};

const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

// The date is always shown, unlike on the home screen where the group header says
// today: this list spans weeks. The status is a quiet line rather than a chip,
// because a filtered list is filtered by that very status.
export function LessonListRow({
    lesson,
    last = false,
}: {
    lesson: SchoolLessonRow;
    last?: boolean;
}) {
    const badge = getLessonStatusBadge(lesson.status);

    return (
        <NavRow
            label={lesson.studentName}
            description={`kat. ${lesson.category} · ${lesson.topicLabel}`}
            accessibilityLabel={`Jazda ${formatDate(lesson.date)}, ${
                lesson.studentName
            }. ${badge.label}`}
            onPress={() =>
                router.push(schoolRoutes.lesson.format({ uuid: lesson.uuid }))
            }
            last={last}
            leading={
                // Dates and times are scanned down a column rather than read
                // (DESIGN.md §5), and fontVariant is a text style: on the View
                // it would apply to nothing.
                <View className="items-end self-center">
                    <Text
                        className="text-caption text-muted-foreground"
                        style={TABULAR}
                    >
                        {formatDate(lesson.date)}
                    </Text>
                    <Text weight="bold" className="text-dense" style={TABULAR}>
                        {formatLessonTime(lesson.startTime)}
                    </Text>
                    <Text
                        className="text-caption text-muted-foreground"
                        style={TABULAR}
                    >
                        {formatLessonTime(lesson.endTime)}
                    </Text>
                </View>
            }
        >
            <Text
                className={cn(
                    'text-caption',
                    STATUS_TEXT[badge.variant] ?? 'text-muted-foreground',
                )}
            >
                {badge.label}
            </Text>
        </NavRow>
    );
}
