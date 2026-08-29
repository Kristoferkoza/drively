import { Pressable, View } from 'react-native';

import { Badge, Card, Text } from '@/components/ui';
import { formatDateTime } from '@/lib/date';

import { type Student } from './api';

// Parity with web lib/status/students.ts (L26-DS-07): a student in SUSPENDED
// state is "Wstrzymany" (unlike a course, which is "Zawieszony").
export const STUDENT_STATUS: Record<
    Student['status'],
    { label: string; variant: 'success' | 'warning' | 'default' }
> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    SUSPENDED: { label: 'Wstrzymany', variant: 'warning' },
    INACTIVE: { label: 'Zakończony', variant: 'default' },
};

export function StudentCard({
    student,
    onPress,
}: {
    student: Student;
    onPress?: () => void;
}) {
    const status = STUDENT_STATUS[student.status];
    const { done, required } = student.progress.practice;

    const card = (
        <Card className="gap-2">
            <View className="flex-row items-start gap-2">
                <Text weight="bold" className="flex-1">
                    {student.fullName}
                </Text>
                <Badge variant={status.variant}>{status.label}</Badge>
            </View>

            <Text className="text-dense text-muted-foreground">
                {`kat. ${student.category}`}
                {student.courseLabel ? ` · ${student.courseLabel}` : ''}
            </Text>

            <Text className="text-caption text-muted-foreground">
                {`Jazdy: ${done}/${required}`}
                {student.nextLessonAt
                    ? ` · Następna: ${formatDateTime(student.nextLessonAt)}`
                    : ''}
            </Text>
        </Card>
    );

    // Without a handler the card stays a card - the roster is not the only
    // place this renders, and a row that looks tappable and is not is worse
    // than a plain one.
    if (!onPress) return card;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Kursant ${student.fullName}`}
            onPress={onPress}
            className="active:opacity-70"
        >
            {card}
        </Pressable>
    );
}
