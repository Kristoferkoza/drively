import { useState } from 'react';
import { View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { QueryState, Screen, ScreenHeader } from '@/components/ui';
import {
    CorrectionRequest,
    CorrectionsGroup,
} from '@/features/documentation/LessonDocumentationCorrections';
import {
    AuditGroup,
    EntryGroup,
    NextStepCard,
    SignatureGroup,
} from '@/features/documentation/LessonDocumentationGroups';
import {
    confirmStudentPaperSignature,
    fetchAmendments,
    fetchAuditLog,
    fetchLessonDocumentation,
    lockOfficialEntry,
    signAsInstructor,
    type LessonDocumentation,
    type LessonOfficialEntry,
} from '@/features/documentation/api';
import { getDocumentationStep } from '@/features/documentation/entrySteps';
import { formatLessonTime } from '@/features/lessons/status';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { formatDate } from '@/lib/date';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// The instructor closes the lesson at the kerb, signs, then hands the phone over.
// The regulation accepts an identifier and password as the signature, so nothing
// is drawn. One card holds the only button, because two people stand by a car.
export default function LessonDocumentationScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const access = useSchoolAccess('action:view_lesson_documentation');
    const schoolUuid = access.schoolUuid;
    const queryClient = useQueryClient();
    const [error, setError] = useState<string | null>(null);

    const documentation = useQuery({
        queryKey: keys.documentation.lesson(schoolUuid, uuid),
        queryFn: () => fetchLessonDocumentation(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid,
    });
    useAuthErrorSignOut(documentation.error);

    // Corrections and the trail only mean anything once the entry is locked;
    // before that the instructor edits it directly, so fetching them early
    // would be two requests for two empty lists.
    const isLocked = Boolean(documentation.data?.officialEntry?.lockedAt);

    const amendments = useQuery({
        queryKey: keys.documentation.amendments(schoolUuid, uuid),
        queryFn: () => fetchAmendments(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid && isLocked,
    });

    const audit = useQuery({
        queryKey: keys.documentation.audit(schoolUuid, uuid),
        queryFn: () => fetchAuditLog(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid && isLocked,
    });

    const apply = (updated: LessonDocumentation | unknown) => {
        setError(null);
        if (updated && typeof updated === 'object' && 'lesson' in updated) {
            queryClient.setQueryData(
                keys.documentation.lesson(schoolUuid, uuid),
                updated,
            );
        } else {
            void documentation.refetch();
        }
        // Lists that count outstanding paperwork just changed. The queue of
        // lessons still waiting for a signature is one of those lists and was
        // missing here: signing a card left it in "Do uzupełnienia".
        void queryClient.invalidateQueries({
            queryKey: keys.school.dashboardAll,
        });
        void queryClient.invalidateQueries({
            queryKey: keys.lessons.all,
        });
        void queryClient.invalidateQueries({
            queryKey: keys.documentation.outstandingAll,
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
        mutationFn: () =>
            confirmStudentPaperSignature(schoolUuid as string, uuid),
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

    // The gesture people try when a signature fails. It has to reach every list
    // on the screen and not only the card: once the entry is locked, the trail
    // and the corrections are the parts that keep changing.
    const refresh = () =>
        Promise.all([
            documentation.refetch(),
            ...(isLocked ? [amendments.refetch(), audit.refetch()] : []),
        ]);

    const data = documentation.data;
    const entry = data?.officialEntry ?? null;
    const step = data ? getDocumentationStep(data) : null;

    return (
        <Screen scroll edges={['bottom']} className="pb-6" onRefresh={refresh}>
            <Stack.Screen options={{ title: 'Karta zajęć' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do dokumentacji jazd."
            >
                <QueryState
                    skeleton="detail"
                    loadingLabel="Wczytuję kartę zajęć"
                    isLoading={documentation.isLoading}
                    isError={!!documentation.error}
                    onRetry={documentation.refetch}
                    errorText="Nie udało się wczytać karty zajęć."
                >
                    {data && step && (
                        <View>
                            <ScreenHeader
                                // The one short sanctioned fact this object
                                // carries: the licence category the lesson was
                                // driven in, whole, never a person's initial.
                                plate={data.lesson.category || undefined}
                                eyebrow={lessonWhen(data.lesson)}
                                title={data.lesson.studentName}
                                stats={headerStats(entry)}
                            />

                            <NextStepCard
                                documentation={data}
                                step={step}
                                busy={busy}
                                error={error}
                                onSignInstructor={() => signInstructor.mutate()}
                                onSignStudent={() => signStudent.mutate()}
                                onLock={() => lock.mutate()}
                            />

                            {entry && (
                                <>
                                    <SignatureGroup entry={entry} />
                                    <EntryGroup entry={entry} step={step} />
                                </>
                            )}

                            {isLocked && (
                                <>
                                    <CorrectionsGroup
                                        amendments={
                                            amendments.data?.items ?? []
                                        }
                                    />
                                    {data.permissions
                                        .canCorrectOfficialEntry && (
                                        <CorrectionRequest
                                            schoolUuid={schoolUuid as string}
                                            lessonUuid={uuid}
                                            fields={
                                                amendments.data?.fields ?? {}
                                            }
                                            amendments={
                                                amendments.data?.items ?? []
                                            }
                                        />
                                    )}
                                    <AuditGroup
                                        entries={audit.data?.items ?? []}
                                        totalCount={audit.data?.totalCount ?? 0}
                                    />
                                </>
                            )}
                        </View>
                    )}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}

// The backend sends HH:MM:SS and no lesson is scheduled to the second, so the
// seconds are dropped by the shared helper.
function lessonWhen(lesson: LessonDocumentation['lesson']): string {
    const hours = `${formatLessonTime(lesson.startTime)}-${formatLessonTime(
        lesson.endTime,
    )}`;
    return `${formatDate(lesson.date)}, ${hours}`;
}

// Nothing to count until the backend has created the entry, so an unfinished
// lesson gets no counters rather than a row of zeroes.
function headerStats(entry: LessonOfficialEntry | null) {
    if (!entry) return [];

    const signed = [entry.instructorSignedAt, entry.studentSignedAt].filter(
        Boolean,
    ).length;

    return [
        { label: 'Podpisy', value: `${signed} / 2` },
        {
            label: 'Czas trwania',
            value:
                entry.durationMinutes === null
                    ? 'Brak'
                    : `${entry.durationMinutes} min`,
        },
    ];
}
