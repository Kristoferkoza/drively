import { View } from 'react-native';

import { Badge, Card, Text } from '@/components/ui';
import { formatDateTime } from '@/lib/date';

import { type CourseExam, type CourseExamStatus } from './api';

const STATUS: Record<
    CourseExamStatus,
    { label: string; variant: 'success' | 'destructive' | 'pending' }
> = {
    SCHEDULED: { label: 'Zaplanowany', variant: 'pending' },
    PASSED: { label: 'Zdany', variant: 'success' },
    FAILED: { label: 'Niezdany', variant: 'destructive' },
    CANCELLED: { label: 'Anulowany', variant: 'pending' },
};

const KIND = { INTERNAL: 'Wewnętrzny', STATE: 'Państwowy' } as const;
const TYPE = { THEORY: 'Teoria', PRACTICAL: 'Praktyka' } as const;

export function CourseExamCard({ exam }: { exam: CourseExam }) {
    const status = STATUS[exam.status];
    const result = resultLine(exam);

    return (
        <Card className="gap-2">
            <View className="flex-row items-start justify-between gap-2">
                <Text weight="bold" className="flex-1">
                    {exam.label}
                </Text>
                <Badge variant={status.variant}>{status.label}</Badge>
            </View>

            <Text className="text-sm text-muted-foreground">
                {KIND[exam.examKind]} · {TYPE[exam.examType]}
            </Text>

            <Text className="text-sm">
                {exam.scheduledAt
                    ? `Termin: ${formatDateTime(exam.scheduledAt)}`
                    : 'Termin nieustalony'}
            </Text>

            {result ? (
                <Text weight="bold" className="text-sm">
                    {result}
                </Text>
            ) : null}

            {exam.resultNote.trim() ? (
                <Text className="text-sm text-muted-foreground">
                    {exam.resultNote}
                </Text>
            ) : null}
        </Card>
    );
}

// Theory carries a 0-74 point score; practical carries a pass/fail flag. Show
// whichever the backend filled in for this exam.
function resultLine(exam: CourseExam): string | null {
    if (exam.examType === 'THEORY' && exam.theoryPoints !== null) {
        return `Wynik: ${exam.theoryPoints}/74`;
    }
    if (exam.examType === 'PRACTICAL' && exam.practicePassed !== null) {
        return exam.practicePassed ? 'Zaliczony' : 'Niezaliczony';
    }
    return null;
}
