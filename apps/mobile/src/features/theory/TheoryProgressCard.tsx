import { View } from 'react-native';

import { Card, ProgressBar, Text } from '@/components/ui';

import { type TheorySummary } from './api';

// WORD exam max score; a best/last score is out of this.
const MAX_EXAM_SCORE = 74;

// Progress card on the theory hub: overall answered/total bar, accuracy, and a
// row of the headline counters (mirrors the web ProgressCard).
export function TheoryProgressCard({ summary }: { summary: TheorySummary }) {
    return (
        <Card className="gap-4">
            <View className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1">
                <Text weight="bold">Twój postęp</Text>
                <Text className="text-dense text-muted-foreground">
                    {summary.accuracy}% skuteczności
                </Text>
            </View>

            <View className="gap-1.5">
                <View className="flex-row flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <Text className="text-dense">Przerobione pytania</Text>
                    <Text className="text-dense text-muted-foreground">
                        {summary.answeredQuestions}/{summary.totalQuestions}
                    </Text>
                </View>
                <ProgressBar
                    done={summary.answeredQuestions}
                    total={summary.totalQuestions}
                />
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
            <Text weight="bold" className="text-section">
                {value}
            </Text>
            <Text className="text-caption text-muted-foreground">{label}</Text>
        </View>
    );
}
