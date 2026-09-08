import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Stack } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ClipboardList } from 'lucide-react-native';

import {
    Badge,
    EmptyState,
    QueryState,
    Screen,
    ScreenHeader,
    SegmentedControl,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { fetchSchoolMembershipDetail } from '@/features/memberships/api';
import { OfficeTaskForm } from '@/features/operations/OfficeTaskForm';
import {
    fetchOfficeTasks,
    setOfficeTaskDone,
    type OfficeTask,
} from '@/features/operations/officeTasks';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * The office's own to-do list on the phone (L26-MOB-C02 slice 1/3).
 *
 * Every other queue in the school is generated: a lesson needs settling, a
 * document is missing, somebody is waiting. This one is the opposite. Each row
 * exists because a person wrote it down, which is exactly why it cannot be
 * reconstructed from anywhere else and why leaving it on the desktop meant an
 * overdue task stayed overdue until somebody sat down.
 *
 * Ticking a row sends the whole list back from the server rather than crossing
 * it out locally: two people clearing the same queue on two phones then see one
 * truth instead of two optimistic ones.
 */
export default function SchoolOfficeTasksScreen() {
    const access = useSchoolAccess('students:manage');
    const schoolUuid = access.schoolUuid;
    const queryClient = useQueryClient();
    const [includeDone, setIncludeDone] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // QA-44: an office assigned to several branches has to say which one a new
    // task belongs to, and only the membership detail carries that list.
    // Failure is silent on purpose: the form then behaves as it did before,
    // and the backend still refuses a task that needs a branch and has none.
    const membership = useQuery({
        queryKey: ['school-membership-detail', schoolUuid],
        queryFn: () => fetchSchoolMembershipDetail(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    const queryKey = ['office-tasks', schoolUuid, includeDone];
    const tasks = useQuery({
        queryKey,
        queryFn: () => fetchOfficeTasks(schoolUuid as string, includeDone),
        enabled: !!schoolUuid,
        placeholderData: (previous) => previous,
    });
    useAuthErrorSignOut(tasks.error);

    const toggle = useMutation({
        mutationFn: ({ task, done }: { task: OfficeTask; done: boolean }) =>
            setOfficeTaskDone(schoolUuid as string, task.uuid, done),
        onSuccess: (list) => {
            setError(null);
            queryClient.setQueryData(queryKey, list);
        },
        onError: () =>
            setError('Nie udało się zapisać zmiany. Spróbuj ponownie.'),
    });

    return (
        <Screen
            edges={['bottom']}
            className={cn(
                (access.status !== 'ready' || !access.allowed) && 'px-5 pt-4',
            )}
        >
            <Stack.Screen options={{ title: 'Zadania biura' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do zadań biura."
            >
                <ScreenHeader
                    eyebrow={access.activeSchool?.schoolName}
                    title="Zadania biura"
                    stats={
                        tasks.data
                            ? [
                                  {
                                      label: 'Otwarte',
                                      value: String(tasks.data.openCount),
                                  },
                                  // Only when something actually slipped: a
                                  // zero here marks the rule, not the exception.
                                  ...(tasks.data.overdueCount > 0
                                      ? [
                                            {
                                                label: 'Po terminie',
                                                value: String(
                                                    tasks.data.overdueCount,
                                                ),
                                            },
                                        ]
                                      : []),
                              ]
                            : []
                    }
                />

                {/* One choice out of two, so a switch rather than a lone chip
                    that reads as a filter nobody applied. */}
                <View className="px-5 pt-4">
                    <SegmentedControl
                        value={includeDone ? 'all' : 'open'}
                        onChange={(value) => setIncludeDone(value === 'all')}
                        options={[
                            { value: 'open', label: 'Do zrobienia' },
                            { value: 'all', label: 'Wszystkie' },
                        ]}
                    />
                </View>

                {error && (
                    <Text
                        className="px-5 pt-4 text-dense text-destructive"
                        accessibilityRole="alert"
                    >
                        {error}
                    </Text>
                )}

                {schoolUuid && (
                    <View className="px-5 pt-4">
                        <OfficeTaskForm
                            schoolUuid={schoolUuid}
                            branchChoices={membership.data?.branchChoices}
                        />
                    </View>
                )}

                {/* QueryState brings no padding of its own and the rows are
                    full bleed, so the gutter goes to its two states. */}
                <View
                    className={cn(
                        'flex-1',
                        (tasks.isLoading || !!tasks.error) && 'px-5 pt-4',
                    )}
                >
                    <QueryState
                        skeleton="list"
                        loadingLabel="Wczytuję zadania"
                        isLoading={tasks.isLoading}
                        isError={!!tasks.error}
                        onRetry={tasks.refetch}
                        errorText="Nie udało się wczytać zadań."
                    >
                        {/* A list, not a mapped Group: nothing caps this one.
                            The client sends no page size and the backend
                            serialises every task the school ever wrote, so a
                            desk that has used the queue for a year mounts the
                            whole history in a single commit. */}
                        <FlatList
                            className="flex-1"
                            data={tasks.data?.tasks ?? []}
                            keyExtractor={(item) => item.uuid}
                            renderItem={({ item, index }) => (
                                <OfficeTaskRow
                                    task={item}
                                    busy={toggle.isPending}
                                    first={index === 0}
                                    last={
                                        index ===
                                        (tasks.data?.tasks.length ?? 0) - 1
                                    }
                                    onToggle={(done) =>
                                        toggle.mutate({ task: item, done })
                                    }
                                />
                            )}
                            showsVerticalScrollIndicator={false}
                            contentContainerStyle={{ paddingBottom: 24 }}
                            onRefresh={tasks.refetch}
                            refreshing={tasks.isRefetching}
                            ListEmptyComponent={
                                <View className="px-5 pt-6">
                                    <EmptyState
                                        icon={ClipboardList}
                                        title="Brak zadań"
                                        description={
                                            includeDone
                                                ? 'Biuro nie zapisało jeszcze żadnego zadania.'
                                                : 'Nic nie czeka. Zrobione zadania pokażesz przełącznikiem powyżej.'
                                        }
                                    />
                                </View>
                            }
                        />
                    </QueryState>
                </View>
            </SchoolGate>
        </Screen>
    );
}

function OfficeTaskRow({
    task,
    busy,
    onToggle,
    first = false,
    last = false,
}: {
    task: OfficeTask;
    busy: boolean;
    onToggle: (done: boolean) => void;
    first?: boolean;
    last?: boolean;
}) {
    const done = !!task.completedAt;
    const meta = [task.studentName, task.assigneeName]
        .filter(Boolean)
        .join(' · ');

    return (
        <View
            className={cn(
                'flex-row items-start gap-3 border-b border-border bg-card px-5 py-3',
                // The Group that used to paint the surface and the outer rules
                // is gone with the virtualized list; each row carries its own,
                // the way StudentRow does on the roster.
                first && 'border-t',
                last && 'border-b-0',
            )}
        >
            <Pressable
                onPress={() => onToggle(!done)}
                disabled={busy}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: done, disabled: busy }}
                accessibilityLabel={
                    done
                        ? `Otwórz ponownie: ${task.title}`
                        : `Zrobione: ${task.title}`
                }
                className="min-h-[44px] min-w-[44px] items-center justify-center"
            >
                <View
                    className={
                        done
                            ? 'size-6 items-center justify-center rounded-md border-2 border-primary bg-primary'
                            : 'size-6 items-center justify-center rounded-md border-2 border-border'
                    }
                >
                    {done && <Check size={16} color="white" strokeWidth={3} />}
                </View>
            </Pressable>

            <View className="flex-1 gap-1">
                <Text
                    weight="bold"
                    className={done ? 'text-muted-foreground' : ''}
                >
                    {task.title}
                </Text>

                {task.note && (
                    <Text className="text-dense text-muted-foreground">
                        {task.note}
                    </Text>
                )}

                {meta && (
                    <Text className="text-caption text-muted-foreground">
                        {meta}
                    </Text>
                )}

                {/* The date only earns a line when there is one; a task with no
                    deadline is not late and must not look like it. */}
                {task.dueOn ? (
                    task.isOverdue ? (
                        <Badge variant="destructive">
                            {`Termin minął: ${formatDate(task.dueOn)}`}
                        </Badge>
                    ) : (
                        <Text className="text-caption text-muted-foreground">
                            {`Termin: ${formatDate(task.dueOn)}`}
                        </Text>
                    )
                ) : null}
            </View>
        </View>
    );
}
