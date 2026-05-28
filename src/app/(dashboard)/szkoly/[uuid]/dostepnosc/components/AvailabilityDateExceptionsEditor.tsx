'use client';

import { useActionState, useEffect, useMemo, useState } from 'react';

import { Plus, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { DatePicker } from '@/components/date-picker';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import type { AvailabilityDateException } from '@/lib/availability';
import type { FormState } from '@/types/formState';
import { formatIsoDate } from '@/utils/date';

const INITIAL_STATE: FormState = { success: false };

interface EditableAvailabilityDateException {
    uuid?: string;
    date: string;
    from: string;
    to: string;
    isAvailable: boolean;
    note: string;
}

const normalizeDateException = (
    exception: AvailabilityDateException,
): EditableAvailabilityDateException => ({
    ...exception,
    date: formatIsoDate(exception.date),
});

const createEmptyException = (): EditableAvailabilityDateException => ({
    uuid: `new-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    date: '',
    from: '08:00',
    to: '16:00',
    isAvailable: false,
    note: '',
});

type AvailabilityAction = (
    state: FormState,
    formData: FormData,
) => Promise<FormState>;

interface AvailabilityDateExceptionsEditorProps {
    schoolUuid: string;
    title: string;
    description: string;
    emptyMessage: string;
    exceptions: AvailabilityDateException[];
    action: AvailabilityAction;
}

export const AvailabilityDateExceptionsEditor = ({
    schoolUuid,
    title,
    description,
    emptyMessage,
    exceptions,
    action,
}: AvailabilityDateExceptionsEditorProps) => {
    const [state, formAction, pending] = useActionState(action, INITIAL_STATE);
    const [rows, setRows] = useState<EditableAvailabilityDateException[]>(() =>
        exceptions.map(normalizeDateException),
    );

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
        } else {
            toast.error(state.message);
        }
    }, [state.message, state.success]);

    const sortedRows = useMemo(
        () =>
            [...rows].sort((first, second) => {
                if (first.date === second.date)
                    return first.from.localeCompare(second.from);
                return first.date.localeCompare(second.date);
            }),
        [rows],
    );

    const updateRow = (
        rowKey: string,
        updater: (
            row: EditableAvailabilityDateException,
        ) => EditableAvailabilityDateException,
    ) => {
        setRows((currentRows) =>
            currentRows.map((row) =>
                (row.uuid ?? row.date) === rowKey ? updater(row) : row,
            ),
        );
    };

    const removeRow = (rowKey: string) => {
        setRows((currentRows) =>
            currentRows.filter((row) => (row.uuid ?? row.date) !== rowKey),
        );
    };

    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
                <p className="text-muted-foreground text-sm">{description}</p>
            </CardHeader>
            <CardContent>
                <form action={formAction} className="space-y-4">
                    <input type="hidden" name="schoolUuid" value={schoolUuid} />
                    <input
                        type="hidden"
                        name="exceptionsCount"
                        value={sortedRows.length}
                    />

                    <div className="space-y-3">
                        {sortedRows.length === 0 ? (
                            <div className="text-muted-foreground rounded-xl border border-dashed p-4 text-sm">
                                {emptyMessage}
                            </div>
                        ) : null}

                        {sortedRows.map((row, index) => {
                            const rowKey = row.uuid ?? `${row.date}-${index}`;

                            return (
                                <div
                                    key={rowKey}
                                    className="space-y-3 rounded-xl border p-3"
                                >
                                    <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_9rem_9rem_10rem_auto] md:items-end">
                                        <div className="space-y-1.5">
                                            <Label
                                                htmlFor={`exception.${index}.date`}
                                            >
                                                Data
                                            </Label>
                                            <DatePicker
                                                id={`exception.${index}.date`}
                                                name={`exception.${index}.date`}
                                                value={row.date}
                                                onValueChange={(value) =>
                                                    updateRow(
                                                        rowKey,
                                                        (currentRow) => ({
                                                            ...currentRow,
                                                            date: value,
                                                        }),
                                                    )
                                                }
                                                placeholder="Wybierz datę"
                                                required
                                            />
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label
                                                htmlFor={`exception.${index}.from`}
                                            >
                                                Od
                                            </Label>
                                            <Input
                                                id={`exception.${index}.from`}
                                                name={`exception.${index}.from`}
                                                type="time"
                                                value={row.from}
                                                onChange={(event) =>
                                                    updateRow(
                                                        rowKey,
                                                        (currentRow) => ({
                                                            ...currentRow,
                                                            from: event.target
                                                                .value,
                                                        }),
                                                    )
                                                }
                                                required
                                            />
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label
                                                htmlFor={`exception.${index}.to`}
                                            >
                                                Do
                                            </Label>
                                            <Input
                                                id={`exception.${index}.to`}
                                                name={`exception.${index}.to`}
                                                type="time"
                                                value={row.to}
                                                onChange={(event) =>
                                                    updateRow(
                                                        rowKey,
                                                        (currentRow) => ({
                                                            ...currentRow,
                                                            to: event.target
                                                                .value,
                                                        }),
                                                    )
                                                }
                                                required
                                            />
                                        </div>

                                        <div className="space-y-1.5">
                                            <Label
                                                htmlFor={`exception.${index}.isAvailable`}
                                            >
                                                Typ
                                            </Label>
                                            <select
                                                id={`exception.${index}.isAvailable`}
                                                name={`exception.${index}.isAvailable`}
                                                value={
                                                    row.isAvailable
                                                        ? 'true'
                                                        : 'false'
                                                }
                                                onChange={(event) =>
                                                    updateRow(
                                                        rowKey,
                                                        (currentRow) => ({
                                                            ...currentRow,
                                                            isAvailable:
                                                                event.target
                                                                    .value ===
                                                                'true',
                                                        }),
                                                    )
                                                }
                                                className="border-input bg-background ring-offset-background focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                <option value="false">
                                                    Niedostępność
                                                </option>
                                                <option value="true">
                                                    Dodatkowa dostępność
                                                </option>
                                            </select>
                                        </div>

                                        <Button
                                            type="button"
                                            variant="outline"
                                            size="circle"
                                            className="md:mb-0"
                                            onClick={() => removeRow(rowKey)}
                                            aria-label="Usuń wyjątek dostępności"
                                        >
                                            <Trash2
                                                className="size-4"
                                                aria-hidden="true"
                                            />
                                        </Button>
                                    </div>

                                    <div className="space-y-1.5">
                                        <Label
                                            htmlFor={`exception.${index}.note`}
                                        >
                                            Notatka
                                        </Label>
                                        <Textarea
                                            id={`exception.${index}.note`}
                                            name={`exception.${index}.note`}
                                            value={row.note}
                                            onChange={(event) =>
                                                updateRow(
                                                    rowKey,
                                                    (currentRow) => ({
                                                        ...currentRow,
                                                        note: event.target
                                                            .value,
                                                    }),
                                                )
                                            }
                                            placeholder="Np. urlop instruktora, zamknięcie szkoły, dodatkowy dyżur"
                                        />
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() =>
                                setRows((currentRows) => [
                                    ...currentRows,
                                    createEmptyException(),
                                ])
                            }
                        >
                            <Plus className="size-4" aria-hidden="true" />
                            Dodaj wyjątek
                        </Button>

                        <Button type="submit" disabled={pending}>
                            {pending ? (
                                <Spinner className="size-4" />
                            ) : (
                                <Save className="size-4" aria-hidden="true" />
                            )}
                            Zapisz wyjątki
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    );
};
