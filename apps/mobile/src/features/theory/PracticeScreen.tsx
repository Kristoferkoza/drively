import { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CloudOff, Lock, type LucideIcon } from 'lucide-react-native';

import { Button, EmptyState, Screen, Text } from '@/components/ui';
import { NetworkError } from '@/lib/api/client';

import { PracticeQuiz } from './PracticeQuiz';
import {
    DEFAULT_LICENSE_CATEGORY,
    fetchTheoryAccess,
    type AnswerKey,
    type PracticeAnswerResult,
    type PracticeQuestion,
} from './api';
import type { OfflineCatalog, OfflineQuestion } from './offline/catalog';
import { recordOfflineAnswer } from './offline/outbox';
import { useOfflineStudy } from './offline/useOfflineStudy';

/** Where this run's questions and grading come from: the server or the download. */
type PracticeSource = {
    offline: boolean;
    fetch: (licenseCategory: string) => Promise<PracticeQuestion[]>;
    submit: (
        question: PracticeQuestion,
        answer: AnswerKey,
        licenseCategory: string,
    ) => Promise<PracticeAnswerResult>;
};

const isFromDownload = (
    question: PracticeQuestion,
): question is OfflineQuestion => 'correctAnswer' in question;

// Shared shell for the practice modes (Szybka powtórka, Twoje błędy, and the
// per-category quiz): resolve the paywall, get questions, run the shared
// PracticeQuiz. All three endpoints require an active subscription, so we gate
// on `hasTheoryAccess` before fetching rather than hitting a 403.
//
// A mode that can be studied from the downloaded catalog passes `drawOffline`.
// When the server is unreachable that draw replaces the fetch and the answers
// are graded on the device, so the questions and the grading always come from
// the same place.
export function PracticeScreen({
    title,
    mode,
    shouldDrop,
    queryKeyPart,
    fetchQuestions,
    submitAnswer,
    drawOffline,
    emptyIcon,
    emptyTitle,
    emptyDescription,
}: {
    title: string;
    mode: 'summary' | 'feedback';
    shouldDrop?: (result: PracticeAnswerResult) => boolean;
    queryKeyPart: string;
    fetchQuestions: (licenseCategory: string) => Promise<PracticeQuestion[]>;
    submitAnswer: (
        sourceQuestionId: string,
        answer: AnswerKey,
        licenseCategory: string,
    ) => Promise<PracticeAnswerResult>;
    drawOffline?: (catalog: OfflineCatalog) => OfflineQuestion[];
    emptyIcon: LucideIcon;
    emptyTitle: string;
    emptyDescription: string;
}) {
    const params = useLocalSearchParams<{ licenseCategory?: string }>();
    const code = params.licenseCategory || DEFAULT_LICENSE_CATEGORY;
    const queryClient = useQueryClient();
    const [attempt, setAttempt] = useState(0);

    const accessQuery = useQuery({
        queryKey: ['theory', 'access'],
        queryFn: fetchTheoryAccess,
    });
    const hasAccess = accessQuery.data?.hasTheoryAccess ?? false;

    // An unreachable server is the one error this screen can answer itself.
    const disconnected = accessQuery.error instanceof NetworkError;
    const study = useOfflineStudy(code, disconnected);
    const offlineCatalog = study.catalog;

    // One pair of functions either way, so the query and the quiz below never
    // learn where the questions came from.
    const source = useMemo<PracticeSource>(() => {
        if (!offlineCatalog || !drawOffline) {
            return {
                offline: false,
                fetch: fetchQuestions,
                submit: (question, answer, licenseCategory) =>
                    submitAnswer(
                        question.sourceQuestionId,
                        answer,
                        licenseCategory,
                    ),
            };
        }
        return {
            offline: true,
            fetch: async () => drawOffline(offlineCatalog),
            // The question carries its own correct answer once it comes from the
            // download, so grading is the object in hand rather than a second
            // lookup through two thousand entries. Queueing happens in the same
            // step: a result shown but never recorded is the bug this replaces.
            submit: async (question, answer) => {
                if (!isFromDownload(question)) {
                    throw new Error(
                        `Question ${question.sourceQuestionId} did not come from the download.`,
                    );
                }
                return recordOfflineAnswer(
                    offlineCatalog.licenseCategory,
                    question,
                    answer,
                );
            },
        };
    }, [offlineCatalog, drawOffline, fetchQuestions, submitAnswer]);

    // `attempt` is part of the key so "Jeszcze raz" refetches a fresh batch and
    // remounts the quiz.
    const questionsQuery = useQuery({
        queryKey: ['theory', queryKeyPart, code, attempt, source.offline],
        queryFn: () => source.fetch(code),
        enabled: source.offline || (accessQuery.isSuccess && hasAccess),
    });

    // Answering shifts progress / mistake counts, so refresh the hub on leave.
    useEffect(
        () => () => {
            queryClient.invalidateQueries({ queryKey: ['theory', 'summary'] });
        },
        [queryClient],
    );

    // Rendered as a function call (not <Content/>) so the keyed PracticeQuiz
    // keeps its state across the parent's query-driven re-renders.
    return (
        <Screen scroll edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title }} />
            {renderContent()}
        </Screen>
    );

    function renderContent() {
        if (
            accessQuery.isLoading ||
            ((hasAccess || source.offline) && questionsQuery.isLoading)
        ) {
            return (
                <View className="items-center py-10">
                    <ActivityIndicator />
                </View>
            );
        }

        if (disconnected && !source.offline) {
            return (
                <EmptyState
                    icon={CloudOff}
                    title="Brak połączenia"
                    description={
                        study.state
                            ? 'Ta powtórka korzysta z Twoich wyników, więc wymaga połączenia z serwerem.'
                            : 'Pobierz bazę pytań w „Nauka bez internetu”, żeby uczyć się bez zasięgu.'
                    }
                />
            );
        }

        if (!source.offline && !hasAccess) {
            return (
                <EmptyState
                    icon={Lock}
                    title="Funkcja subskrypcyjna"
                    description="Nielimitowana nauka teorii wymaga aktywnej subskrypcji. Aktywuj ją w panelu webowym Drively."
                />
            );
        }

        if (questionsQuery.error) {
            return (
                <View className="items-center gap-3 py-10">
                    <Text className="text-destructive">
                        Nie udało się wczytać pytań.
                    </Text>
                    <Button
                        variant="outline"
                        size="sm"
                        onPress={() => questionsQuery.refetch()}
                    >
                        Spróbuj ponownie
                    </Button>
                </View>
            );
        }

        const questions = questionsQuery.data ?? [];
        if (questions.length === 0) {
            return (
                <EmptyState
                    icon={emptyIcon}
                    title={emptyTitle}
                    description={emptyDescription}
                />
            );
        }

        return (
            <>
                {source.offline && (
                    <Text className="text-dense text-muted-foreground">
                        Uczysz się z bazy pobranej na telefon. Odpowiedzi
                        czekają na telefonie i trafią do postępu, gdy wróci
                        połączenie.
                    </Text>
                )}
                <PracticeQuiz
                    key={attempt}
                    questions={questions}
                    mode={mode}
                    shouldDrop={shouldDrop}
                    submit={(question, answer) =>
                        source.submit(question, answer, code)
                    }
                    onRestart={() => setAttempt((value) => value + 1)}
                />
            </>
        );
    }
}
