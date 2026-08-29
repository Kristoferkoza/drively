import { View } from 'react-native';

import { Badge, Card, Text } from '@/components/ui';
import { formatDateTime, formatDuration } from '@/lib/date';

import { type ExamAttempt } from './api';

// One exam-history entry (shown on the hub preview and the full history list).
export function ExamAttemptCard({ attempt }: { attempt: ExamAttempt }) {
    const meta = [
        `Próg: ${attempt.passScore} pkt`,
        attempt.durationSeconds != null
            ? `Czas: ${formatDuration(attempt.durationSeconds)}`
            : null,
        attempt.status === 'expired' ? 'Czas minął' : null,
    ]
        .filter(Boolean)
        .join(' · ');

    return (
        <Card className="gap-2">
            <View className="flex-row items-center justify-between">
                <Text weight="bold" className="text-dense">
                    {formatDateTime(attempt.startedAt)}
                </Text>
                <Badge variant={attempt.passed ? 'success' : 'destructive'}>
                    {attempt.passed ? 'Zdany' : 'Niezdany'}
                </Badge>
            </View>

            <View className="flex-row items-center justify-between">
                <Text className="text-dense text-muted-foreground">Wynik</Text>
                <Text className="text-dense">
                    {attempt.score}/{attempt.maxScore} pkt
                </Text>
            </View>

            <View className="flex-row items-center justify-between">
                <Text className="text-dense text-muted-foreground">
                    Poprawne odpowiedzi
                </Text>
                <Text className="text-dense">
                    {attempt.correctAnswers}/{attempt.totalAnswers}
                </Text>
            </View>

            <Text className="text-caption text-muted-foreground">{meta}</Text>
        </Card>
    );
}
