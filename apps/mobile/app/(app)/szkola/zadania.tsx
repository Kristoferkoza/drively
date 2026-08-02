import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Stack } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ClipboardList } from 'lucide-react-native';

import {
    Badge,
    Card,
    EmptyState,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import {
    fetchOfficeTasks,
    setOfficeTaskDone,
    type OfficeTask,
} from '@/features/operations/officeTasks';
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
        <Screen edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen
                options={{ headerShown: true, title: 'Zadania biura' }}
            />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do zadań biura."
            >
                <View className="flex-row items-center justify-between gap-3">
                    <Text className="text-sm text-muted-foreground">
                        {`Otwarte: ${tasks.data?.openCount ?? 0} · Po terminie: ${
                            tasks.data?.overdueCount ?? 0
                        }`}
                    </Text>

                    <Pressable
                        onPress={() => setIncludeDone((value) => !value)}
                        accessibilityRole="button"
                        accessibilityState={{ selected: includeDone }}
                        accessibilityLabel="Pokaż zrobione"
                        className={
                            includeDone
                                ? 'min-h-11 justify-center rounded-full border border-primary bg-primary px-4'
                                : 'min-h-11 justify-center rounded-full border border-border px-4'
                        }
                    >
                        <Text
                            className={
                                includeDone
                                    ? 'text-sm text-primary-foreground'
                                    : 'text-sm'
                            }
                            weight={includeDone ? 'bold' : 'regular'}
                        >
                            Zrobione
                        </Text>
                    </Pressable>
                </View>

                {error ? (
                    <Text
                        className="text-sm text-destructive"
                        accessibilityRole="alert"
                    >
                        {error}
                    </Text>
                ) : null}

                <QueryState
                    isLoading={tasks.isLoading}
                    isError={!!tasks.error}
                    onRetry={tasks.refetch}
                    errorText="Nie udało się wczytać zadań."
                >
                    <FlatList
                        className="flex-1"
                        data={tasks.data?.tasks ?? []}
                        keyExtractor={(item) => item.uuid}
                        renderItem={({ item }) => (
                            <OfficeTaskRow
                                task={item}
                                busy={toggle.isPending}
                                onToggle={(done) =>
                                    toggle.mutate({ task: item, done })
                                }
                            />
                        )}
                        ItemSeparatorComponent={() => <View className="h-3" />}
                        showsVerticalScrollIndicator={false}
                        onRefresh={tasks.refetch}
                        refreshing={tasks.isRefetching}
                        ListEmptyComponent={
                            <EmptyState
                                icon={ClipboardList}
                                title="Brak zadań"
                                description={
                                    includeDone
                                        ? 'Biuro nie zapisało jeszcze żadnego zadania.'
                                        : 'Nic nie czeka. Zrobione zadania pokażesz przełącznikiem powyżej.'
                                }
                            />
                        }
                    />
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}

function OfficeTaskRow({
    task,
    busy,
    onToggle,
}: {
    task: OfficeTask;
    busy: boolean;
    onToggle: (done: boolean) => void;
}) {
    const done = !!task.completedAt;
    const meta = [task.studentName, task.assigneeName]
        .filter(Boolean)
        .join(' · ');

    return (
        <Card className="flex-row items-start gap-3">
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
                className="min-h-11 min-w-11 items-center justify-center"
            >
                <View
                    className={
                        done
                            ? 'size-6 items-center justify-center rounded-md border-2 border-primary bg-primary'
                            : 'size-6 items-center justify-center rounded-md border-2 border-border'
                    }
                >
                    {done ? (
                        <Check size={16} color="white" strokeWidth={3} />
                    ) : null}
                </View>
            </Pressable>

            <View className="flex-1 gap-1">
                <Text
                    weight="bold"
                    className={done ? 'text-muted-foreground' : ''}
                >
                    {task.title}
                </Text>

                {task.note ? (
                    <Text className="text-sm text-muted-foreground">
                        {task.note}
                    </Text>
                ) : null}

                {meta ? (
                    <Text className="text-xs text-muted-foreground">
                        {meta}
                    </Text>
                ) : null}

                {/* The date only earns a line when there is one; a task with no
                    deadline is not late and must not look like it. */}
                {task.dueOn ? (
                    task.isOverdue ? (
                        <Badge variant="destructive">
                            {`Termin minął: ${formatDate(task.dueOn)}`}
                        </Badge>
                    ) : (
                        <Text className="text-xs text-muted-foreground">
                            {`Termin: ${formatDate(task.dueOn)}`}
                        </Text>
                    )
                ) : null}
            </View>
        </Card>
    );
}
