'use client';

import { useActionState } from 'react';
import { useRouter } from 'next/navigation';

import { CircleAlert, ClipboardList, Plus } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import type { FormState } from '@/types/formState';

import { createOfficeTask, toggleOfficeTask } from './actions';
import type { OfficeTaskList } from './office-task-schemas';

const INITIAL_STATE: FormState = { success: false };

/**
 * Manual office work (L26-OPS-04).
 *
 * Separate from the inbox on purpose: the inbox reports what the product can
 * see, this holds what somebody agreed to do. A row here is closed by a person,
 * never by a change of state elsewhere.
 */
export const OfficeTasksBoard = ({
    tasks,
    schoolSlug,
}: {
    tasks: OfficeTaskList;
    schoolSlug: string;
}) => {
    const router = useRouter();
    const [createState, createAction, creating] = useActionState(
        createOfficeTask,
        INITIAL_STATE,
    );
    const [toggleState, toggleAction, toggling] = useActionState(
        toggleOfficeTask,
        INITIAL_STATE,
    );

    useFormStateToast(createState, { onSuccess: () => router.refresh() });
    useFormStateToast(toggleState, { onSuccess: () => router.refresh() });

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                    <h2 className="text-lg font-bold">Zadania biura</h2>
                    <p className="text-muted-foreground text-sm">
                        Sprawy, których skrzynka nie policzy sama — bo istnieją
                        tylko dlatego, że ktoś się na nie umówił.
                    </p>
                </div>
                {tasks.overdueCount > 0 && (
                    <Badge variant="destructive">
                        Po terminie: {tasks.overdueCount}
                    </Badge>
                )}
            </div>

            <form
                action={createAction}
                className="bg-card grid gap-3 rounded-sm border p-4 sm:grid-cols-[2fr_1fr_auto] sm:items-end"
            >
                <input type="hidden" name="schoolSlug" value={schoolSlug} />
                <div className="space-y-1">
                    <Label htmlFor="task-title" className="text-xs">
                        Co trzeba zrobić
                    </Label>
                    <Input
                        id="task-title"
                        name="title"
                        placeholder="Np. Zamówić papier na zaświadczenia"
                        required
                    />
                </div>
                <div className="space-y-1">
                    <Label htmlFor="task-note" className="text-xs">
                        Notatka (opcjonalnie)
                    </Label>
                    <Input id="task-note" name="note" placeholder="Szczegóły" />
                </div>
                <Button type="submit" size="sm" disabled={creating}>
                    {creating ? (
                        <Spinner />
                    ) : (
                        <Plus className="size-4" aria-hidden="true" />
                    )}
                    Dodaj zadanie
                </Button>
            </form>

            {tasks.tasks.length === 0 ? (
                <EmptyState
                    icon={ClipboardList}
                    title="Brak zadań biura"
                    description="Dodaj sprawę, o której trzeba pamiętać, a której nie widać w skrzynce."
                    variant="inline"
                />
            ) : (
                <ul className="space-y-2">
                    {tasks.tasks.map((task) => (
                        <li
                            key={task.uuid}
                            className="bg-card flex flex-wrap items-center justify-between gap-3 rounded-sm border p-3 text-sm"
                        >
                            <div className="min-w-0 space-y-1">
                                <p className="font-bold">{task.title}</p>
                                {task.note && (
                                    <p className="text-muted-foreground text-xs">
                                        {task.note}
                                    </p>
                                )}
                                <p className="text-muted-foreground text-xs">
                                    {task.dueOn ? (
                                        <>
                                            Termin:{' '}
                                            <DateTime
                                                date={task.dueOn}
                                                format="date"
                                            />
                                        </>
                                    ) : (
                                        'Bez terminu'
                                    )}
                                    {task.studentName
                                        ? ` · kursant: ${task.studentName}`
                                        : ''}
                                    {task.assigneeName
                                        ? ` · odpowiedzialny: ${task.assigneeName}`
                                        : ''}
                                </p>
                            </div>
                            <div className="flex items-center gap-2">
                                {task.isOverdue && (
                                    <Badge variant="destructive">
                                        <CircleAlert
                                            className="size-3"
                                            aria-hidden="true"
                                        />
                                        Po terminie
                                    </Badge>
                                )}
                                <form action={toggleAction}>
                                    <input
                                        type="hidden"
                                        name="schoolSlug"
                                        value={schoolSlug}
                                    />
                                    <input
                                        type="hidden"
                                        name="taskUuid"
                                        value={task.uuid}
                                    />
                                    <input
                                        type="hidden"
                                        name="done"
                                        value={
                                            task.status === 'DONE' ? '0' : '1'
                                        }
                                    />
                                    <Button
                                        type="submit"
                                        size="sm"
                                        variant="outline"
                                        disabled={toggling}
                                    >
                                        {task.status === 'DONE'
                                            ? 'Przywróć'
                                            : 'Zrobione'}
                                    </Button>
                                </form>
                            </div>
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};
