import { useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { Stack } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Check, ClipboardList } from 'lucide-react-native';

import {
    Badge,
    Card,
    Chip,
    EmptyState,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { OfficeTaskForm } from '@/features/operations/OfficeTaskForm';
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
            <Stack.Screen options={{ title: 'Zadania biura' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do zadań biura."
            >
                <View className="flex-row items-center justify-between gap-3">
                    <Text className="text-dense text-muted-foreground">
                        {`Otwarte: ${tasks.data?.openCount ?? 0} · Po terminie: ${
                            tasks.data?.overdueCount ?? 0
                        }`}
                    </Text>

                    <Chip
                        label="Zrobione"
                        accessibilityLabel="Pokaż zrobione"
                        selected={includeDone}
                        onPress={() => setIncludeDone((value) => !value)}
                    />
                </View>

                {error && (
                    <Text
                        className="text-dense text-destructive"
                        accessibilityRole="alert"
                    >
                        {error}
                    </Text>
                )}

                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję zadania"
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
                        ListHeaderComponent={
                            schoolUuid ? (
                                <View className="mb-3">
                                    <OfficeTaskForm schoolUuid={schoolUuid} />
                                </View>
                            ) : null
                        }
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
        </Card>
    );
}
