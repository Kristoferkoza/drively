import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Lock, type LucideIcon } from 'lucide-react-native';

import { Button, EmptyState, Screen, Text } from '@/components/ui';

import { PracticeQuiz } from './PracticeQuiz';
import {
    DEFAULT_LICENSE_CATEGORY,
    fetchTheoryAccess,
    type AnswerKey,
    type PracticeAnswerResult,
    type PracticeQuestion,
} from './api';

// Shared shell for the practice modes (Szybka powtórka, Twoje błędy, and the
// per-category quiz in PR 6C): resolve the paywall, fetch questions, run the
// shared PracticeQuiz. All three endpoints require an active subscription, so we
// gate on `hasTheoryAccess` before fetching rather than hitting a 403.
export function PracticeScreen({
    title,
    mode,
    shouldDrop,
    queryKeyPart,
    fetchQuestions,
    submitAnswer,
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

    // `attempt` is part of the key so "Jeszcze raz" refetches a fresh batch and
    // remounts the quiz.
    const questionsQuery = useQuery({
        queryKey: ['theory', queryKeyPart, code, attempt],
        queryFn: () => fetchQuestions(code),
        enabled: accessQuery.isSuccess && hasAccess,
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
        if (accessQuery.isLoading || (hasAccess && questionsQuery.isLoading)) {
            return (
                <View className="items-center py-10">
                    <ActivityIndicator />
                </View>
            );
        }

        if (!hasAccess) {
            return (
                <EmptyState
                    icon={Lock}
                    title="Funkcja subskrypcyjna"
                    description="Nielimitowana nauka teorii wymaga aktywnej subskrypcji. Aktywuj ją w panelu webowym Drivingo."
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
            <PracticeQuiz
                key={attempt}
                questions={questions}
                mode={mode}
                shouldDrop={shouldDrop}
                submit={(question, answer) =>
                    submitAnswer(question.sourceQuestionId, answer, code)
                }
                onRestart={() => setAttempt((value) => value + 1)}
            />
        );
    }
}
