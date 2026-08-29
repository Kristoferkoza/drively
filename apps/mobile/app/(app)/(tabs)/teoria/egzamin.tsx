import { useEffect, useMemo } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CloudOff } from 'lucide-react-native';

import {
    Button,
    Card,
    EmptyState,
    Heading,
    Screen,
    Text,
} from '@/components/ui';
import { ExamResultView } from '@/features/theory/ExamResultView';
import { ExamRunner } from '@/features/theory/ExamRunner';
import {
    DEFAULT_LICENSE_CATEGORY,
    fetchTheoryAccess,
} from '@/features/theory/api';
import { onlineExamEngine } from '@/features/theory/examEngine';
import {
    offlineExamEngine,
    salvageOfflineExam,
} from '@/features/theory/offline/examEngine';
import { useOfflineStudy } from '@/features/theory/offline/useOfflineStudy';
import { useExamSession } from '@/features/theory/useExamSession';
import { NetworkError } from '@/lib/api/client';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

export default function ExamScreen() {
    const params = useLocalSearchParams<{ licenseCategory?: string }>();
    const code = params.licenseCategory || DEFAULT_LICENSE_CATEGORY;
    const queryClient = useQueryClient();

    const accessQuery = useQuery({
        queryKey: ['theory', 'access'],
        queryFn: fetchTheoryAccess,
    });
    useAuthErrorSignOut(accessQuery.error);
    const remainingToday =
        accessQuery.data?.freeExamAttemptsRemainingToday ?? 0;
    const hasAccess = accessQuery.data?.hasTheoryAccess ?? false;

    // With no server to ask, the downloaded package runs the exam: it carries
    // the blueprint, the clocks and the questions. The daily free limit is a
    // server-side count, so it plays no part here.
    const disconnected = accessQuery.error instanceof NetworkError;
    const study = useOfflineStudy(code, disconnected);
    const offlineCatalog = study.catalog;
    const engine = useMemo(
        () =>
            offlineCatalog
                ? offlineExamEngine(offlineCatalog)
                : onlineExamEngine(code),
        [offlineCatalog, code],
    );
    const offline = offlineCatalog !== null;
    const canStart = offline
        ? true
        : (accessQuery.data?.canCreateExamSession ?? false);

    const exam = useExamSession(engine);

    // A package that exists but may not be used means the paid period ended, or
    // the clock was moved back, while an exam was still open. Answers already
    // given are sitting on this device with no screen able to reach them, so
    // they go to the queue and count as soon as access is back.
    useEffect(() => {
        if (disconnected && study.state && !study.catalog) {
            salvageOfflineExam(code);
        }
    }, [disconnected, study.state, study.catalog, code]);

    // Starting/finishing an exam shifts the free limit, progress, and history,
    // refresh the hub queries on leave.
    useEffect(
        () => () => {
            queryClient.invalidateQueries({ queryKey: ['theory', 'summary'] });
            queryClient.invalidateQueries({ queryKey: ['theory', 'attempts'] });
            queryClient.invalidateQueries({ queryKey: ['theory', 'access'] });
        },
        [queryClient],
    );

    return (
        <Screen scroll edges={[]} className="gap-4 p-6">
            <Stack.Screen options={{ title: 'Egzamin próbny' }} />
            {renderContent()}
        </Screen>
    );

    function renderContent() {
        if (exam.state === 'loading') {
            return (
                <View className="items-center py-10">
                    <ActivityIndicator />
                </View>
            );
        }

        if (exam.state === 'running' && exam.session) {
            return (
                <ExamRunner
                    session={exam.session}
                    phase={exam.phase}
                    questionRemaining={exam.questionRemaining}
                    globalRemaining={exam.globalRemaining}
                    submitting={exam.submitting}
                    onSubmit={exam.submitAnswer}
                    onFinish={exam.finish}
                />
            );
        }

        if (exam.state === 'done' && exam.session) {
            return (
                <>
                    {exam.error && (
                        <Text className="text-dense text-destructive">
                            {exam.error}
                        </Text>
                    )}
                    {offline && (
                        <Text className="text-dense text-muted-foreground">
                            Wynik policzony na telefonie. Do historii egzaminów
                            trafi przeliczenie serwera, gdy wróci połączenie.
                        </Text>
                    )}
                    <ExamResultView
                        session={exam.session}
                        canStart={canStart}
                        starting={exam.starting}
                        onRestart={exam.start}
                    />
                </>
            );
        }

        if (disconnected && !offline) {
            return (
                <EmptyState
                    icon={CloudOff}
                    title="Brak połączenia"
                    description={
                        study.state
                            ? 'Pobrana baza nie może być teraz użyta. Połącz się z internetem, żeby potwierdzić dostęp.'
                            : 'Egzamin próbny wymaga połączenia albo bazy pobranej w „Nauka bez internetu”.'
                    }
                />
            );
        }

        // idle, the start screen
        return (
            <View className="gap-4">
                <Card className="gap-2">
                    <Heading className="text-title">Egzamin próbny</Heading>
                    <Text className="text-dense text-muted-foreground">
                        32 pytania · 25 minut · próg zaliczenia 68/74 pkt.
                        Pytania mają limit czasu; brak odpowiedzi liczy się jako
                        błędna.
                    </Text>
                    {offline ? (
                        <Text className="text-dense text-muted-foreground">
                            Bez internetu: pytania z pobranej bazy, wynik
                            policzony na telefonie.
                        </Text>
                    ) : hasAccess ? (
                        <Text className="text-dense text-muted-foreground">
                            Masz nielimitowany dostęp do egzaminów.
                        </Text>
                    ) : (
                        <Text className="text-dense text-muted-foreground">
                            Darmowy limit na dziś: {Math.min(remainingToday, 1)}
                            /1.
                        </Text>
                    )}
                </Card>

                {exam.error && (
                    <Text className="text-dense text-destructive">
                        {exam.error}
                    </Text>
                )}

                <Button
                    onPress={exam.start}
                    loading={exam.starting || accessQuery.isLoading}
                    disabled={!canStart}
                >
                    {canStart
                        ? 'Rozpocznij egzamin'
                        : 'Limit na dziś wykorzystany'}
                </Button>
            </View>
        );
    }
}
