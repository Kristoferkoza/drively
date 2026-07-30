import { useState } from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Card, QueryState, Screen, Text } from '@/components/ui';
import {
    AmendmentForm,
    AmendmentList,
} from '@/features/documentation/AmendmentForm';
import { AuditTrail } from '@/features/documentation/AuditTrail';
import { OfficialEntryCard } from '@/features/documentation/OfficialEntryCard';
import { SignaturePanel } from '@/features/documentation/SignaturePanel';
import {
    confirmStudentSignature,
    fetchAmendments,
    fetchAuditLog,
    fetchLessonDocumentation,
    lockOfficialEntry,
    signAsInstructor,
    type LessonDocumentation,
} from '@/features/documentation/api';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * The lesson card, filled in and signed where the lesson happened.
 *
 * This is the scenario the module exists for: the instructor closes the lesson
 * at the kerb, signs, hands the phone to the learner, who signs the same card.
 * The regulation asks for both signatures after every lesson (§ 8 ust. 1) and
 * accepts an identifier and password issued by this system as the signature
 * (§ 6 ust. 7) - so there is nothing to draw here, only somebody logged in
 * confirming.
 *
 * Scope is the backend's: a member who only teaches reaches their own lessons.
 */
export default function LessonDocumentationScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const access = useSchoolAccess('action:view_lesson_documentation');
    const schoolUuid = access.schoolUuid;
    const queryClient = useQueryClient();
    const [error, setError] = useState<string | null>(null);

    const documentation = useQuery({
        queryKey: ['lesson-documentation', schoolUuid, uuid],
        queryFn: () => fetchLessonDocumentation(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid,
    });
    useAuthErrorSignOut(documentation.error);

    // Corrections and the trail only mean anything once the entry is locked;
    // before that the instructor edits it directly, so fetching them early
    // would be two requests for two empty lists.
    const isLocked = Boolean(documentation.data?.officialEntry?.lockedAt);

    const amendments = useQuery({
        queryKey: ['lesson-amendments', schoolUuid, uuid],
        queryFn: () => fetchAmendments(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid && isLocked,
    });

    const audit = useQuery({
        queryKey: ['lesson-audit', schoolUuid, uuid],
        queryFn: () => fetchAuditLog(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid && isLocked,
    });

    const apply = (updated: LessonDocumentation | unknown) => {
        setError(null);
        if (updated && typeof updated === 'object' && 'lesson' in updated) {
            queryClient.setQueryData(
                ['lesson-documentation', schoolUuid, uuid],
                updated,
            );
        } else {
            void documentation.refetch();
        }
        // Lists that count outstanding paperwork just changed.
        void queryClient.invalidateQueries({ queryKey: ['school-dashboard'] });
        void queryClient.invalidateQueries({
            queryKey: ['school-lesson-list'],
        });
    };

    const signInstructor = useMutation({
        mutationFn: () => signAsInstructor(schoolUuid as string, uuid),
        onSuccess: apply,
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się złożyć podpisu instruktora. Spróbuj ponownie.',
                }),
            ),
    });
    const signStudent = useMutation({
        mutationFn: () => confirmStudentSignature(schoolUuid as string, uuid),
        onSuccess: apply,
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się potwierdzić podpisu kursanta. Spróbuj ponownie.',
                }),
            ),
    });
    const lock = useMutation({
        mutationFn: () => lockOfficialEntry(schoolUuid as string, uuid),
        onSuccess: apply,
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się zamknąć karty zajęć. Spróbuj ponownie.',
                }),
            ),
    });

    const busy =
        signInstructor.isPending || signStudent.isPending || lock.isPending;

    return (
        <Screen scroll edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen
                options={{ headerShown: true, title: 'Karta zajęć' }}
            />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do dokumentacji jazd."
            >
                <QueryState
                    isLoading={documentation.isLoading}
                    isError={!!documentation.error}
                    onRetry={documentation.refetch}
                    errorText="Nie udało się wczytać karty zajęć."
                >
                    {documentation.data ? (
                        <View className="gap-4">
                            <Card className="gap-1">
                                <Text weight="bold">
                                    {documentation.data.lesson.studentName}
                                </Text>
                                <Text className="text-sm text-muted-foreground">
                                    {`${documentation.data.lesson.date} · ${documentation.data.lesson.startTime}–${documentation.data.lesson.endTime}`}
                                </Text>
                            </Card>

                            {documentation.data.officialEntry ? (
                                <OfficialEntryCard
                                    entry={documentation.data.officialEntry}
                                />
                            ) : null}

                            {error ? (
                                <Text
                                    className="text-sm text-destructive"
                                    accessibilityRole="alert"
                                >
                                    {error}
                                </Text>
                            ) : null}

                            <SignaturePanel
                                documentation={documentation.data}
                                busy={busy}
                                onSignInstructor={() => signInstructor.mutate()}
                                onSignStudent={() => signStudent.mutate()}
                                onLock={() => lock.mutate()}
                            />

                            {isLocked ? (
                                <>
                                    <AmendmentList
                                        amendments={
                                            amendments.data?.items ?? []
                                        }
                                    />
                                    {documentation.data.permissions
                                        .canCorrectOfficialEntry ? (
                                        <AmendmentForm
                                            schoolUuid={schoolUuid as string}
                                            lessonUuid={uuid}
                                            fields={
                                                amendments.data?.fields ?? {}
                                            }
                                            amendments={
                                                amendments.data?.items ?? []
                                            }
                                        />
                                    ) : null}
                                    <AuditTrail
                                        entries={audit.data?.items ?? []}
                                        totalCount={audit.data?.totalCount ?? 0}
                                    />
                                </>
                            ) : null}
                        </View>
                    ) : null}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}
