'use client';

import { useActionState, useMemo } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { CircleAlert, ClipboardList, Plus } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import {
    DatePickerFormField,
    InputFormField,
    SingleSelectFormField,
} from '@/components/form-fields';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { cn } from '@/lib/cn';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import type { SchoolDetails } from '../../lib/schemas';
import { createOfficeTask, toggleOfficeTask } from './actions';
import {
    officeTaskFormSchema,
    type OfficeTaskList,
} from './office-task-schemas';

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
    showDone,
    branchChoices,
}: {
    tasks: OfficeTaskList;
    schoolSlug: string;
    showDone: boolean;
    // QA-44: the branches this office has to choose between; empty means the
    // backend files the task where the office works, without asking.
    branchChoices: SchoolDetails['branchChoices'];
}) => {
    const router = useRouter();
    const schema = useMemo(
        () =>
            branchChoices.length > 0
                ? officeTaskFormSchema.refine(
                      (value) => Boolean(value.branchUuid),
                      {
                          path: ['branchUuid'],
                          message: 'Wybierz oddział, do którego trafi zadanie.',
                      },
                  )
                : officeTaskFormSchema,
        [branchChoices.length],
    );
    const defaultFormValues = useMemo(
        () => ({
            schoolSlug,
            title: '',
            note: '',
            dueOn: '',
            branchUuid: '',
        }),
        [schoolSlug],
    );
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: createOfficeTask,
            schema,
            defaultFormValues,
        });
    const [toggleState, toggleAction, toggling] = useActionState(
        toggleOfficeTask,
        INITIAL_STATE,
    );

    useFormStateToast(state, {
        onSuccess: () => {
            form.reset(defaultFormValues);
            router.refresh();
        },
    });
    useFormStateToast(toggleState, { onSuccess: () => router.refresh() });

    const basePath = schoolRoutes.operationsTab.format({
        schoolSlug,
        tab: 'zadania',
    });

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                    <h2 className="font-heading text-lg font-bold">
                        Zadania biura
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Sprawy, których skrzynka nie policzy sama, bo istnieją
                        tylko dlatego, że ktoś się na nie umówił.
                    </p>
                </div>
                {tasks.overdueCount > 0 && (
                    <Badge variant="destructive">
                        Po terminie: {tasks.overdueCount}
                    </Badge>
                )}
            </div>

            {/* Closed tasks are reachable, not gone: the board offers
                "Przywróć" and without this switch there was no way to see the
                rows it applies to. */}
            <nav aria-label="Widok zadań" className="flex flex-wrap gap-2">
                <Button
                    asChild
                    size="sm"
                    variant={showDone ? 'outline' : 'default'}
                >
                    <Link
                        href={basePath}
                        aria-current={showDone ? undefined : 'page'}
                    >
                        Do zrobienia ({tasks.openCount})
                    </Link>
                </Button>
                <Button
                    asChild
                    size="sm"
                    variant={showDone ? 'default' : 'outline'}
                >
                    <Link
                        href={`${basePath}?zrobione=1`}
                        aria-current={showDone ? 'page' : undefined}
                    >
                        Razem z zakończonymi
                    </Link>
                </Button>
            </nav>

            <Form {...form}>
                <form
                    method="post"
                    ref={formRef}
                    onSubmit={handleSubmit}
                    noValidate
                    className={cn(
                        'bg-card grid gap-3 rounded-lg border p-4 sm:items-end',
                        // QA-44: the branch select is a fifth cell and only a
                        // multi-branch office sees it, so the track widens with
                        // it rather than pushing the submit button onto a
                        // second row for those offices alone.
                        branchChoices.length > 0
                            ? 'sm:grid-cols-[2fr_1fr_10rem_10rem_auto]'
                            : 'sm:grid-cols-[2fr_1fr_10rem_auto]',
                    )}
                >
                    <input type="hidden" name="schoolSlug" value={schoolSlug} />
                    <InputFormField
                        control={form.control}
                        name="title"
                        label="Co trzeba zrobić"
                        placeholder="Np. Zamówić papier na zaświadczenia"
                    />
                    <InputFormField
                        control={form.control}
                        name="note"
                        label="Notatka (opcjonalnie)"
                        placeholder="Szczegóły"
                    />
                    <DatePickerFormField
                        control={form.control}
                        name="dueOn"
                        label="Termin (opcjonalnie)"
                        placeholder="Bez terminu"
                    />
                    {branchChoices.length > 0 && (
                        <SingleSelectFormField
                            control={form.control}
                            name="branchUuid"
                            label="Oddział"
                            description="Pracujesz w kilku oddziałach, więc wskaż, do którego trafi zadanie."
                            options={branchChoices.map((branch) => ({
                                value: branch.uuid,
                                label: branch.name,
                            }))}
                            placeholder="Wybierz oddział"
                            showClearOption={false}
                        />
                    )}
                    <Button
                        type="submit"
                        size="sm"
                        icon={Plus}
                        loading={pending}
                    >
                        Dodaj zadanie
                    </Button>
                </form>
            </Form>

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
                            className="bg-card flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3 text-sm"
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
                                {task.status === 'DONE' && (
                                    <Badge variant="secondary">
                                        Zakończone
                                    </Badge>
                                )}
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
