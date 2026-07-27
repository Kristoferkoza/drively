import { View } from 'react-native';

import { Badge, Card, Text } from '@/components/ui';
import { formatDateTime } from '@/lib/date';

import { type Student } from './api';

// Parity with web lib/status/students.ts (L26-DS-07): a student in SUSPENDED
// state is "Wstrzymany" (unlike a course, which is "Zawieszony").
const STATUS: Record<
    Student['status'],
    { label: string; variant: 'success' | 'warning' | 'default' }
> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    SUSPENDED: { label: 'Wstrzymany', variant: 'warning' },
    INACTIVE: { label: 'Zakończony', variant: 'default' },
};

export function StudentCard({ student }: { student: Student }) {
    const status = STATUS[student.status];
    const { done, required } = student.progress.practice;

    return (
        <Card className="gap-2">
            <View className="flex-row items-start gap-2">
                <Text weight="bold" className="flex-1">
                    {student.fullName}
                </Text>
                <Badge variant={status.variant}>{status.label}</Badge>
            </View>

            <Text className="text-sm text-muted-foreground">
                {`kat. ${student.category}`}
                {student.courseLabel ? ` · ${student.courseLabel}` : ''}
            </Text>

            <Text className="text-xs text-muted-foreground">
                {`Jazdy: ${done}/${required}`}
                {student.nextLessonAt
                    ? ` · Następna: ${formatDateTime(student.nextLessonAt)}`
                    : ''}
            </Text>
        </Card>
    );
}
