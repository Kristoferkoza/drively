import { View } from 'react-native';

import { Card, Text } from '@/components/ui';

import { type TheorySummary } from './api';

// WORD exam max score; a best/last score is out of this.
const MAX_EXAM_SCORE = 74;

// Progress card on the theory hub: overall answered/total bar, accuracy, and a
// row of the headline counters (mirrors the web ProgressCard).
export function TheoryProgressCard({ summary }: { summary: TheorySummary }) {
    const pct =
        summary.totalQuestions > 0
            ? Math.min(
                  100,
                  Math.round(
                      (summary.answeredQuestions / summary.totalQuestions) *
                          100,
                  ),
              )
            : 0;
    return (
        <Card className="gap-4">
            <View className="flex-row items-center justify-between">
                <Text weight="bold">Twój postęp</Text>
                <Text className="text-sm text-muted-foreground">
                    {summary.accuracy}% skuteczności
                </Text>
            </View>

            <View className="gap-1.5">
                <View className="flex-row items-center justify-between">
                    <Text className="text-sm">Przerobione pytania</Text>
                    <Text className="text-sm text-muted-foreground">
                        {summary.answeredQuestions}/{summary.totalQuestions}
                    </Text>
                </View>
                <View className="h-2 overflow-hidden rounded-full bg-muted">
                    <View
                        className="h-full rounded-full bg-primary"
                        style={{ width: `${pct}%` }}
                    />
                </View>
            </View>

            <View className="flex-row gap-3">
                <Stat
                    label="Błędy do poprawy"
                    value={String(summary.mistakesCount)}
                />
                <Stat
                    label="Egzaminy"
                    value={String(summary.examAttemptsCount)}
                />
                <Stat
                    label="Najlepszy"
                    value={
                        summary.bestExamScore != null
                            ? `${summary.bestExamScore}/${MAX_EXAM_SCORE}`
                            : '—'
                    }
                />
            </View>
        </Card>
    );
}

function Stat({ label, value }: { label: string; value: string }) {
    return (
        <View className="flex-1 gap-1">
            <Text weight="bold" className="text-lg">
                {value}
            </Text>
            <Text className="text-xs text-muted-foreground">{label}</Text>
        </View>
    );
}
