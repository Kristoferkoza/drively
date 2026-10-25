import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { CloudOff, Lock, type LucideIcon } from 'lucide-react-native';

import {
    Button,
    EmptyState,
    QueryState,
    Screen,
    ScreenHeader,
} from '@/components/ui';
import { NetworkError } from '@/lib/api/client';
import { asPromise } from '@/lib/asPromise';
import { BRAND_NAME } from '@/lib/brand';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { theoryRoutes } from '@/lib/routes';

import { Drill } from './PracticeDrill';
import {
    DEFAULT_LICENSE_CATEGORY,
    fetchLicenseCategories,
    fetchTheoryAccess,
    fetchTheorySummary,
    type AnswerKey,
    type PracticeAnswerResult,
    type PracticeQuestion,
    type TheorySummary,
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

export type PracticeMode = 'summary' | 'feedback';

/** Resolved once and handed down, so the header does not change shape between states. */
export type HeaderIdentity = {
    plate?: string;
    eyebrow?: string;
    title: string;
};

const isFromDownload = (
    question: PracticeQuestion,
): question is OfflineQuestion => 'correctAnswer' in question;

// All three endpoints require an active subscription, so the gate is checked before
// fetching rather than by taking a 403. A mode studied from the download passes
// `drawOffline`, so questions and grading then come from the same place.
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
    offerMistakes = false,
    queueTotal,
}: {
    title: string;
    mode: PracticeMode;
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
    /** A wrong answer in the result leads on to "Twoje błędy". */
    offerMistakes?: boolean;
    /** The full count when the server trims the queue it sends. */
    queueTotal?: (summary: TheorySummary) => number;
}) {
    const params = useLocalSearchParams<{ licenseCategory?: string }>();
    // The code is a cache key and what the request carries, and the backend
    // upper-cases it before looking the category up, so a lowercase link would
    // fetch the same batch under a key nothing else reads.
    const code =
        params.licenseCategory?.trim().toUpperCase() ||
        DEFAULT_LICENSE_CATEGORY;
    const queryClient = useQueryClient();
    const [attempt, setAttempt] = useState(0);

    const accessQuery = useQuery({
        queryKey: keys.theory.access,
        queryFn: fetchTheoryAccess,
    });
    const hasAccess = accessQuery.data?.hasTheoryAccess ?? false;

    // The plate carries a licence category or nothing: a sign standing for nothing
    // asks the reader to work out what it means. The route param is a string
    // anybody can type, so it reaches the sign only once the server names it.
    const categoriesQuery = useQuery({
        queryKey: keys.theory.categories,
        queryFn: fetchLicenseCategories,
    });
    const category = categoriesQuery.data?.find((item) => item.code === code);
    const header: HeaderIdentity = {
        plate: category?.code,
        eyebrow: category?.name,
        title,
    };

    // An unreachable server is the one error this screen can answer itself.
    const disconnected = accessQuery.error instanceof NetworkError;
    const study = useOfflineStudy(code, disconnected);
    const offlineCatalog = study.catalog;

    // One pair of functions either way, so the query and the drill below never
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
            fetch: () => asPromise(() => drawOffline(offlineCatalog)),
            // A downloaded question carries its own answer: grade and queue it in one step.
            submit: (question, answer) =>
                asPromise(() => {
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
                }),
        };
    }, [offlineCatalog, drawOffline, fetchQuestions, submitAnswer]);

    // `attempt` is part of the key so "Jeszcze raz" refetches a fresh batch and
    // remounts the drill.
    const questionsEnabled =
        source.offline || (accessQuery.isSuccess && hasAccess);
    const questionsQuery = useQuery({
        queryKey: keys.theory.practice(
            queryKeyPart,
            code,
            attempt,
            source.offline,
        ),
        queryFn: () => source.fetch(code),
        enabled: questionsEnabled,
    });

    const totalQuery = useQuery({
        queryKey: keys.theory.summary(code),
        queryFn: () => fetchTheorySummary(code),
        enabled: !!queueTotal && questionsEnabled,
    });
    const beyond =
        queueTotal && totalQuery.data && questionsQuery.data
            ? Math.max(
                  0,
                  queueTotal(totalQuery.data) - questionsQuery.data.length,
              )
            : 0;

    // The app-wide session rule. A 401 is re-thrown by `fetchTheoryAccess`, so
    // without this an expired session landed in the no-access branch and was sold
    // to the learner as a missing subscription.
    useAuthErrorSignOut(accessQuery.error ?? questionsQuery.error);

    // Answering shifts progress / mistake counts, so refresh the hub on leave.
    useEffect(
        () => () => {
            queryClient.invalidateQueries({ queryKey: keys.theory.summaries });
        },
        [queryClient],
    );

    const questions = questionsQuery.data ?? [];
    const drilling = questions.length > 0;

    // A refetch flips `isFetching`, never `isLoading`, so gating the wait on the
    // latter left both retry buttons with nothing to show. The drill is excluded: a
    // background refetch must not take a half-answered question off the screen.
    const waiting =
        !drilling &&
        (accessQuery.isFetching ||
            (questionsEnabled && questionsQuery.isFetching));

    // The pull gesture asks for exactly what the retry buttons ask for: the
    // gate, plus the batch behind it once the gate has let us through. Asking
    // a disabled query to refetch fires the request the paywall just refused.
    const reload = () =>
        Promise.all([
            accessQuery.refetch(),
            questionsEnabled ? questionsQuery.refetch() : undefined,
        ]);

    // Rendered as function calls (not <Content/>) so no nested component type
    // is created on every render, which would drop the keyed drill's state.
    return (
        <Screen
            scroll
            // Neither edge needs guarding: the native header claims the top inset
            // and the tab bar reserves the bottom one. Guarding here added the
            // bottom inset a second time and pinched the button against it.
            edges={[]}
            className="pb-8"
            // Off while a drill is on screen: pulling would either interrupt an
            // answer in progress or replace a finished run behind the reader,
            // and "Jeszcze raz" is how a fresh batch is asked for.
            onRefresh={drilling ? undefined : reload}
        >
            {/* `teoria/_layout.tsx` hides every header,
                so this screen asks for its own, as `teoria/offline.tsx` does. */}
            <Stack.Screen options={{ headerShown: true, title }} />
            {renderBody()}
        </Screen>
    );

    function withHeader(children: ReactNode) {
        return (
            <>
                {/* No stats: nothing here has a number the server has given
                    yet, and the most authoritative place on the screen is the
                    worst place to guess one. */}
                <ScreenHeader {...header} />
                <View className="px-5 pt-5">{children}</View>
            </>
        );
    }

    function renderBody() {
        if (!waiting) {
            const stop = renderStop();
            if (stop) return withHeader(stop);
        }

        if (waiting || questionsQuery.error || !drilling) {
            return withHeader(
                <QueryState
                    isLoading={waiting}
                    isError={!!questionsQuery.error}
                    onRetry={() => void questionsQuery.refetch()}
                    errorText="Nie udało się wczytać pytań."
                    skeleton="detail"
                    loadingLabel="Wczytuję pytania"
                >
                    <EmptyState
                        icon={emptyIcon}
                        title={emptyTitle}
                        description={emptyDescription}
                    />
                </QueryState>,
            );
        }

        return (
            <Drill
                key={attempt}
                header={header}
                questions={questions}
                mode={mode}
                shouldDrop={shouldDrop}
                offline={source.offline}
                submit={(question, answer) =>
                    source.submit(question, answer, code)
                }
                onRestart={() => {
                    setAttempt((value) => value + 1);
                    // The total fetched on the way in still counts what this run cleared.
                    void queryClient.invalidateQueries({
                        queryKey: keys.theory.summary(code),
                    });
                }}
                beyond={beyond}
                // Offline answers are still in the outbox, so the list would not hold them yet.
                onFixMistakes={
                    offerMistakes && !source.offline
                        ? () =>
                              router.push({
                                  pathname: theoryRoutes.mistakes.format(),
                                  params: { licenseCategory: code },
                              })
                        : undefined
                }
            />
        );
    }

    /** The two answers that end the screen before any question is drawn. */
    function renderStop() {
        if (disconnected && !source.offline) {
            return (
                <EmptyState
                    icon={CloudOff}
                    title="Brak połączenia"
                    description={
                        study.state
                            ? 'Ta powtórka korzysta z Twoich wyników, więc wymaga połączenia z internetem.'
                            : 'Pobierz bazę pytań w „Nauka bez internetu”, żeby uczyć się bez zasięgu.'
                    }
                    // The sentence names the download screen and deliberately does
                    // not link to it: that screen asks the server for the manifest
                    // first, and this branch exists because the server is unreachable.
                    action={
                        <Button
                            variant="outline"
                            size="sm"
                            onPress={() => void accessQuery.refetch()}
                        >
                            Spróbuj ponownie
                        </Button>
                    }
                />
            );
        }

        if (!source.offline && !hasAccess) {
            return (
                <EmptyState
                    icon={Lock}
                    title="Funkcja subskrypcyjna"
                    description={`Nielimitowana nauka teorii wymaga aktywnej subskrypcji. Aktywuj ją w panelu webowym ${BRAND_NAME}.`}
                    action={
                        <Button
                            variant="outline"
                            size="sm"
                            onPress={() => void accessQuery.refetch()}
                        >
                            Sprawdź ponownie
                        </Button>
                    }
                />
            );
        }

        return null;
    }
}
