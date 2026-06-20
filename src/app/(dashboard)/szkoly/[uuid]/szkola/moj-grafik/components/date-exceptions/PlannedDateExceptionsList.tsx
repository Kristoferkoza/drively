'use client';

import { useActionState } from 'react';

import { useRouter } from 'next/navigation';

import { CalendarDays, Clock3, Trash2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { formatDate } from '@/lib/formatters/date';
import type { FormState } from '@/types/formState';

import type { PlannedDateExceptionSummary } from './dateExceptionPlanning';

interface PlannedDateExceptionsListProps {
    title: string;
    emptyMessage: string;
    exceptions: PlannedDateExceptionSummary[];
    badgeLabel: string;
    schoolUuid?: string;
    deleteAction?: (state: FormState, formData: FormData) => Promise<FormState>;
}

const initialState: FormState = {
    success: false,
};

export const PlannedDateExceptionsList = ({
    title,
    emptyMessage,
    exceptions,
    badgeLabel,
    schoolUuid,
    deleteAction,
}: PlannedDateExceptionsListProps) => {
    const router = useRouter();
    const [state, formAction, pending] = useActionState(
        deleteAction ?? (async () => initialState),
        initialState,
    );
    const canDelete = Boolean(deleteAction && schoolUuid);

    useFormStateToast(state, {
        onSuccess: () => router.refresh(),
    });

    return (
        <Card>
            <CardHeader>
                <CardTitle>{title}</CardTitle>
            </CardHeader>
            <CardContent>
                {exceptions.length === 0 ? (
                    <div className="text-muted-foreground rounded-xl border border-dashed p-4 text-sm">
                        {emptyMessage}
                    </div>
                ) : (
                    <div className="grid gap-3 lg:grid-cols-2">
                        {exceptions.map((exception, index) => (
                            <div
                                key={
                                    exception.uuid ??
                                    `${exception.date}-${exception.from}-${exception.to}-${index}`
                                }
                                className="space-y-3 rounded-xl border p-4"
                            >
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="space-y-1">
                                        <p className="flex items-center gap-2 font-bold">
                                            <CalendarDays
                                                className="size-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                            {formatDate(exception.date, {
                                                long: true,
                                            })}
                                        </p>
                                        <p className="text-muted-foreground flex items-center gap-2 text-sm">
                                            <Clock3
                                                className="size-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                            {exception.from} - {exception.to}
                                        </p>
                                    </div>
                                    <Badge className="w-fit shrink-0">
                                        {badgeLabel}
                                    </Badge>
                                </div>

                                {exception.note && (
                                    <p className="text-muted-foreground text-sm">
                                        {exception.note}
                                    </p>
                                )}

                                {canDelete && exception.uuid && (
                                    <form action={formAction}>
                                        <input
                                            type="hidden"
                                            name="schoolUuid"
                                            value={schoolUuid}
                                        />
                                        <input
                                            type="hidden"
                                            name="exceptionUuid"
                                            value={exception.uuid}
                                        />
                                        <Button
                                            type="submit"
                                            variant="outline"
                                            size="sm"
                                            className="w-full sm:w-auto"
                                            disabled={pending}
                                        >
                                            {pending ? (
                                                <Spinner />
                                            ) : (
                                                <Trash2
                                                    className="size-4 shrink-0"
                                                    aria-hidden="true"
                                                />
                                            )}
                                            Usuń wpis
                                        </Button>
                                    </form>
                                )}
                            </div>
                        ))}
                    </div>
                )}
            </CardContent>
        </Card>
    );
};
